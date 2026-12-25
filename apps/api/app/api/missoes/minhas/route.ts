import { responderErroConsulta } from '@/middlewares/responderErroConsulta';
import { NextRequest, NextResponse } from 'next/server';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { repositorioMissoes } from '@/modulos/missoes/interface/instancias';

export async function GET(req: NextRequest) {
  try {
    aplicarRateLimit(req);
    const usuario = obterUsuarioAutenticado(req);
    
    // Se for CLIENTE, busca as que ele criou. Se for EXECUTOR, as que ele aceitou.
    const filtros: any = {};
    if (usuario.tipo === 'CLIENTE') {
      filtros.clienteId = usuario.sub;
    } else {
      filtros.executorId = usuario.sub;
    }

    const missoes = await repositorioMissoes.listar(filtros);

    return NextResponse.json(
      missoes.map((m) => ({
        id: m.id,
        titulo: m.props.titulo,exclusivaParaId:m.props.exclusivaParaId,
        descricao: m.props.descricao,
        valor: m.props.valor,
        status: m.props.status,
        prazo: m.props.prazo,
        categoriaId: m.props.categoriaId,
        clienteId: m.props.clienteId,
        executorId: m.props.executorId,
        endereco: m.props.endereco,
        urgente: m.props.urgente,
        criadoEm: m.props.criadoEm,
      })),
      { status: 200 },
    );
  } catch (err) {
    return responderErroConsulta(err);
  }
}
