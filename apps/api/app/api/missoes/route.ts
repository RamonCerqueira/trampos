import { bloqueado } from '@/middlewares/contato';
import { NextRequest, NextResponse } from 'next/server';
import { StatusMissao as StatusMissaoPrisma } from '@prisma/client';
import { aplicarRateLimit, ErroRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { configurarEventos } from '@/eventos/configurarEventos';
import { criarMissaoUseCase } from '@/modulos/missoes/interface/instancias';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { distanciaKm } from '@/utilitarios/geolocalizacao';

export async function GET(req: NextRequest) {
  try {
    configurarEventos();
    aplicarRateLimit(req);
    const url = new URL(req.url);

    const categoriaId = url.searchParams.get('categoriaId') ?? undefined;
    const latitude = url.searchParams.get('latitude');
    const longitude = url.searchParams.get('longitude');
    const raioKm = url.searchParams.get('raioKm');
    const valorMin = url.searchParams.get('valorMin');
    const valorMax = url.searchParams.get('valorMax');
    const urgenteParam = url.searchParams.get('urgente');
    const verificadoParam = url.searchParams.get('verificado');
    const busca = url.searchParams.get('busca')?.trim() || undefined;

    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') ?? 20) || 20));

    const statusParam = url.searchParams.getAll('status');
    const status = statusParam.length ? (statusParam as StatusMissaoPrisma[]) : undefined;

    const latNum = latitude ? Number(latitude) : undefined;
    const lngNum = longitude ? Number(longitude) : undefined;
    const raioNum = raioKm ? Number(raioKm) : undefined;
    const usarGeo =
      typeof latNum === 'number' &&
      Number.isFinite(latNum) &&
      typeof lngNum === 'number' &&
      Number.isFinite(lngNum) &&
      typeof raioNum === 'number' &&
      Number.isFinite(raioNum);

    // Pré-filtro bounding box no banco quando há geolocalização
    const deltaLat = usarGeo ? raioNum! / 111 : 0;
    const deltaLng = usarGeo ? raioNum! / (111 * Math.max(0.1, Math.cos((latNum! * Math.PI) / 180))) : 0;

    const where: any = {exclusivaParaId:null,
      categoriaId,
      status: status ? { in: status } : undefined,
      urgente: urgenteParam === 'true' ? true : urgenteParam === 'false' ? false : undefined,
      cliente: verificadoParam === 'true' ? { verificado: true } : undefined,
      valor:
        valorMin || valorMax
          ? {
              gte: valorMin ? Number(valorMin) : undefined,
              lte: valorMax ? Number(valorMax) : undefined,
            }
          : undefined,
      ...(busca
        ? {
            OR: [
              { titulo: { contains: busca, mode: 'insensitive' } },
              { descricao: { contains: busca, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(usarGeo
        ? {
            latitude: { gte: latNum! - deltaLat, lte: latNum! + deltaLat },
            longitude: { gte: lngNum! - deltaLng, lte: lngNum! + deltaLng },
          }
        : {}),
    };

    const include = {
      categoria: { select: { id: true, nome: true, icone: true } },
      cliente: { select: { id: true, nome: true, verificado: true, reputacao: true } },
    };

    let itens: any[] = [];
    let total = 0;

    if (usarGeo) {
      const candidatas = await clientePrisma.missao.findMany({
        where,
        include,
        orderBy: [{ urgente: 'desc' }, { criadoEm: 'desc' }],
      });

      const origem = { latitude: latNum!, longitude: lngNum! };
      const filtradas = candidatas.filter((m) => {
        if (typeof m.latitude !== 'number' || typeof m.longitude !== 'number') return false;
        return distanciaKm(origem, { latitude: m.latitude, longitude: m.longitude }) <= raioNum!;
      });

      total = filtradas.length;
      const inicio = (page - 1) * limit;
      itens = filtradas.slice(inicio, inicio + limit);
    } else {
      const [contagem, pagina] = await Promise.all([
        clientePrisma.missao.count({ where }),
        clientePrisma.missao.findMany({
          where,
          include,
          orderBy: [{ urgente: 'desc' }, { criadoEm: 'desc' }],
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);
      total = contagem;
      itens = pagina;
    }

    const totalPages = Math.max(1, Math.ceil(total / limit));

    const hasOrigin =
      typeof latNum === 'number' &&
      Number.isFinite(latNum) &&
      typeof lngNum === 'number' &&
      Number.isFinite(lngNum);

    // Deslocamento determinístico ~350m para privacidade de missões ABERTAS no mapa público
    const desfocarCoordenada = (id: string, lat: number, lng: number) => {
      let hash = 0;
      for (let i = 0; i < id.length; i++) {
        hash = (hash * 31 + id.charCodeAt(i)) % 10000;
      }
      const angulo = (hash / 10000) * Math.PI * 2;
      const raioGraus = 0.0028; // ~310m
      return {
        latitude: Number((lat + Math.sin(angulo) * raioGraus).toFixed(5)),
        longitude: Number((lng + Math.cos(angulo) * raioGraus).toFixed(5)),
      };
    };

    const payload = itens.map((m) => {
      const dist =
        hasOrigin && typeof m.latitude === 'number' && typeof m.longitude === 'number'
          ? distanciaKm({ latitude: latNum!, longitude: lngNum! }, { latitude: m.latitude, longitude: m.longitude })
          : null;

      const coordsPublicas =
        m.status === 'ABERTA' && typeof m.latitude === 'number' && typeof m.longitude === 'number'
          ? desfocarCoordenada(m.id, m.latitude, m.longitude)
          : { latitude: m.latitude, longitude: m.longitude };

      return {
        id: m.id,
        titulo: m.titulo,
        descricao: m.descricao,
        valor: m.valor,
        status: m.status,
        urgente: m.urgente,
        prazo: m.prazo,
        categoriaId: m.categoriaId,
        categoria: m.categoria,
        clienteId: m.clienteId,
        cliente: m.cliente,
        executorId: m.executorId,
        latitude: coordsPublicas.latitude,
        longitude: coordsPublicas.longitude,
        origemLatitude: m.origemLatitude ?? null,
        origemLongitude: m.origemLongitude ?? null,
        origemEndereco: m.origemEndereco ?? null,
        distanciaEstimadaKm: m.distanciaEstimadaKm ?? null,
        tipoOperacao: m.tipoOperacao ?? 'LOCAL',
        valorEstimadoItens: m.valorEstimadoItens ?? null,
        distanciaKm: dist,
        localizacaoAproximada: m.status === 'ABERTA',
        endereco: m.endereco,
        criadoEm: m.criadoEm,
      };
    });

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        'X-Total-Count': String(total),
        'X-Page': String(page),
        'X-Limit': String(limit),
        'X-Total-Pages': String(totalPages),
      },
    });
  } catch (err: any) {
    if (err instanceof ErroRateLimit) {
      return NextResponse.json({ mensagem: err.message }, { status: 429, headers: { 'Retry-After': '60' } });
    }
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    configurarEventos();
    aplicarRateLimit(req, { maximo: 30, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['CLIENTE', 'ADMIN']);
    const body = await req.json();
    const agente=body.convidadoId;
    if(body.exclusiva===true&&!agente)return NextResponse.json({mensagem:"Selecione um agente"},{status:400});if(agente){
      if(typeof agente!=='string'||agente===usuario.sub||await bloqueado(usuario.sub,agente)||
         !await clientePrisma.usuario.findFirst({where:{id:agente,tipo:'EXECUTOR',ativo:true},select:{id:true}})||
         await clientePrisma.preferenciaPublica.findFirst({where:{usuarioId:agente,OR:[{visivel:false},{disponivel:false}]}}))
        return NextResponse.json({mensagem:'Convite indisponível. Remova o convite ou escolha outro agente.'},{status:400});
    }
    const resultado = await criarMissaoUseCase.executar({ ...body, exclusivaParaId:body.exclusiva===true?agente:undefined,clienteId: usuario.sub });
    if(agente&&body.exclusiva!==true)await clientePrisma.notificacao.create({data:{usuarioId:agente,tipo:'CONVITE',titulo:'Convite para uma missão',mensagem:'Confira a missão aberta '+resultado.id}}).catch(()=>console.error('Falha ao notificar convite',resultado.id));
    return NextResponse.json(resultado, { status: 201 });
  } catch (err: any) {
    if (err instanceof ErroRateLimit) {
      return NextResponse.json({ mensagem: err.message }, { status: 429, headers: { 'Retry-After': '60' } });
    }
    return NextResponse.json({ mensagem: err?.message ?? 'Erro inesperado.' }, { status: 400 });
  }
}
