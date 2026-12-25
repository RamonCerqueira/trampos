import { StatusMissao as StatusMissaoPrisma } from '@prisma/client';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { distanciaKm } from '@/utilitarios/geolocalizacao';
import { Missao, StatusMissao } from '../dominio/Missao';
import { FiltrosBuscaMissoes, IRepositorioMissoes } from './IRepositorioMissoes';

function mapear(missao: any) {
  return Missao.criar(
    {
      titulo: missao.titulo,
      descricao: missao.descricao,
      valor: missao.valor,exclusivaParaId:missao.exclusivaParaId,valorTotalCobrado:missao.valorTotalCobrado??undefined,
      status: missao.status as unknown as StatusMissao,
      prazo: missao.prazo,
      categoriaId: missao.categoriaId,
      clienteId: missao.clienteId,
      executorId: missao.executorId,
      latitude: missao.latitude,
      longitude: missao.longitude,
      endereco: missao.endereco,
      numero: missao.numero,
      complemento: missao.complemento,
      referencia: missao.referencia,
      contatoNome: missao.contatoNome,
      contatoTel: missao.contatoTel,
      horarioInicio: missao.horarioInicio,
      horarioFim: missao.horarioFim,
      urgente: missao.urgente,
      criadoEm: missao.criadoEm,
    },
    missao.id,
  );
}

function paraStatusPrisma(status: StatusMissao) {
  return status as unknown as StatusMissaoPrisma;
}

export class RepositorioMissoesPrisma implements IRepositorioMissoes {
  public async criar(missao: Missao): Promise<void> {
    await clientePrisma.missao.create({
      data: {
        id: missao.id,
        titulo: missao.props.titulo,
        descricao: missao.props.descricao,
        valor: missao.props.valor,
        status: paraStatusPrisma(missao.props.status),
        prazo: missao.props.prazo ?? null,
        categoriaId: missao.props.categoriaId,
        clienteId: missao.props.clienteId,
        executorId: missao.props.executorId ?? null,
        latitude: missao.props.latitude ?? null,
        longitude: missao.props.longitude ?? null,
        endereco: missao.props.endereco ?? null,
        numero: missao.props.numero ?? null,
        complemento: missao.props.complemento ?? null,
        referencia: missao.props.referencia ?? null,
        contatoNome: missao.props.contatoNome ?? null,
        contatoTel: missao.props.contatoTel ?? null,
        horarioInicio: missao.props.horarioInicio ?? null,
        horarioFim: missao.props.horarioFim ?? null,
        urgente: missao.props.urgente,
        historico: {
          create: {
            statusNovo: paraStatusPrisma(missao.props.status),
            observacao: 'Missão criada.',
          },
        },
      },
    });
  }

  public async buscarPorId(id: string): Promise<any | null> {
    const missao = await clientePrisma.missao.findUnique({ 
      where: { id },
      include: {
        provas: true,
        cliente: {
          select: {
            id: true,
            nome: true,
            reputacao: true,
          }
        },
        executor: {
          select: {
            id: true,
            nome: true,
            reputacao: true,
          }
        }
      }
    });
    
    if (!missao) return null;
    
    // Retornamos um objeto plano com as props + relações para facilitar no API Route
    return {
      ...mapear(missao),
      id: missao.id,
      provas: missao.provas,
      cliente: missao.cliente,
      executor: missao.executor,
    };
  }

  public async listar(filtros?: FiltrosBuscaMissoes): Promise<Missao[]> {
    const missoes = await clientePrisma.missao.findMany({
      where: {
        categoriaId: filtros?.categoriaId,
        clienteId: filtros?.clienteId,
        OR:filtros?.executorId?[{executorId:filtros.executorId},{exclusivaParaId:filtros.executorId,status:'ABERTA'}]:undefined,
        status: filtros?.status ? { in: filtros.status.map((s) => paraStatusPrisma(s)) } : undefined,
        valor: {
          gte: filtros?.valorMin,
          lte: filtros?.valorMax,
        },
      },
      orderBy: { criadoEm: 'desc' },
    });

    let lista = missoes;
    if (
      typeof filtros?.latitude === 'number' &&
      typeof filtros?.longitude === 'number' &&
      typeof filtros?.raioKm === 'number'
    ) {
      const origem = { latitude: filtros.latitude, longitude: filtros.longitude };
      lista = lista.filter((m) => {
        if (typeof m.latitude !== 'number' || typeof m.longitude !== 'number') return false;
        const km = distanciaKm(origem, { latitude: m.latitude, longitude: m.longitude });
        return km <= filtros.raioKm!;
      });
    }

    return lista.map(mapear);
  }

  public async atribuirExecutor(missaoId: string, executorId: string): Promise<void> {
    await clientePrisma.missao.update({
      where:{id:missaoId,status:'ABERTA',executorId:null,OR:[{exclusivaParaId:null},{exclusivaParaId:executorId}]},data:{executorId,status:'ACEITA',historico:{create:{statusAnterior:'ABERTA',statusNovo:'ACEITA',observacao:'Missão aceita.'}}},
    });
  }

  public async atualizarStatus(
    missaoId: string,
    statusNovo: StatusMissao,
    observacao?: string,
  ): Promise<void> {
    const missao = await clientePrisma.missao.findUnique({ where: { id: missaoId } });
    const statusAnterior = missao?.status ?? null;

    await clientePrisma.missao.update({
      where: { id: missaoId,status:statusNovo==="EM_EXECUCAO"?"ACEITA":statusAnterior??undefined },
      data: {
        status: paraStatusPrisma(statusNovo),
        historico: {
          create: {
            statusAnterior: statusAnterior ?? undefined,
            statusNovo: paraStatusPrisma(statusNovo),
            observacao,
          },
        },
      },
    });
  }

  public async adicionarProva(dados: {
    missaoId: string;
    tipo: 'FOTO' | 'VIDEO' | 'DOCUMENTO' | 'RECIBO';
    url: string;
    comentario?: string;
  }): Promise<void> {
    await clientePrisma.provaMissao.create({
      data: {
        missaoId: dados.missaoId,
        tipo: dados.tipo,
        url: dados.url,
        comentario: dados.comentario,
      },
    });
  }
}
