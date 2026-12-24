import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { calcularDistancia } from '@/utilitarios/geolocalizacao';
import { enviarNotificacao, emitirParaMissao } from '@/infraestrutura/websocket/servidorSocket';

const schemaCheckin = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const GEOFENCE_RAIO_METROS = 150;

export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  try {
    aplicarRateLimit(req, { maximo: 20, janelaMs: 60_000 });
    const usuario = obterUsuarioAutenticado(req);
    const { id } = await paramsPromise;
    const body = await req.json();
    const { latitude, longitude } = schemaCheckin.parse(body);

    const missao = await clientePrisma.missao.findUnique({ where: { id } });
    if (!missao) {
      return NextResponse.json({ mensagem: 'Missão não encontrada.' }, { status: 404 });
    }

    if (missao.executorId !== usuario.sub) {
      return NextResponse.json({ mensagem: 'Apenas o executor designado pode fazer check-in.' }, { status: 403 });
    }

    if (!['ACEITA', 'EM_EXECUCAO'].includes(missao.status)) {
      return NextResponse.json({ mensagem: 'Check-in disponível apenas para missões aceitas ou em execução.' }, { status: 400 });
    }

    // Valida geofence se a missão tiver coordenadas cadastradas
    let distanciaMetros = 0;
    const alvoLat = missao.origemLatitude ?? missao.latitude;
    const alvoLng = missao.origemLongitude ?? missao.longitude;
    if (typeof alvoLat === 'number' && typeof alvoLng === 'number') {
      const distKm = calcularDistancia(latitude, longitude, alvoLat, alvoLng);
      distanciaMetros = Math.round(distKm * 1000);
      if (distanciaMetros > GEOFENCE_RAIO_METROS) {
        return NextResponse.json(
          {
            mensagem: `Você está a ${distanciaMetros}m do local. Aproxime-se a menos de ${GEOFENCE_RAIO_METROS}m para confirmar a chegada.`,
            distanciaMetros,
          },
          { status: 400 }
        );
      }
    }

    const agora = new Date();
    const atualizada = await clientePrisma.missao.update({
      where: { id },
      data: {
        chegadaExecutorEm: agora,
        status: 'EM_EXECUCAO',
        historico: {
          create: {
            statusAnterior: missao.status,
            statusNovo: 'EM_EXECUCAO',
            observacao: `Check-in GPS confirmado (${distanciaMetros}m do local).`,
          },
        },
      },
    });

    const notif = await clientePrisma.notificacao.create({
      data: {
        usuarioId: missao.clienteId,
        titulo: 'Executor chegou ao local! 📍',
        mensagem: `Check-in GPS confirmado na missão "${missao.titulo}".`,
        tipo: 'MISSAO',
      },
    });
    enviarNotificacao(missao.clienteId, notif);
    emitirParaMissao(id, 'checkin_executor', {
      missaoId: id,
      chegadaExecutorEm: agora.toISOString(),
      distanciaMetros,
    });

    return NextResponse.json({
      ok: true,
      chegadaExecutorEm: atualizada.chegadaExecutorEm,
      distanciaMetros,
    });
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao realizar check-in.' }, { status: 400 });
  }
}
