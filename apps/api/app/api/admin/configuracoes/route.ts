import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { obterUsuarioAutenticado, exigirTipo } from '@/middlewares/autenticacao';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterConfiguracaoSistema, registrarLogAdmin } from '@/infraestrutura/configuracoes/obterConfiguracaoSistema';

const schemaConfig = z.object({
  taxaBaseEntrega: z.number().min(0).max(200),
  valorPorKm: z.number().min(0).max(50),
  entregaMinima: z.number().min(0).max(200),
  distanciaMaximaKm: z.number().min(1).max(500),
  margemEntregaPercent: z.number().min(0).max(100),
  comissaoPadraoPercent: z.number().min(0).max(50),
  comissaoElitePercent: z.number().min(0).max(50),
  taxaDestaqueUrgente: z.number().min(0).max(100),
});

export async function GET(req: NextRequest) {
  try {
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['ADMIN']);
    const config = await obterConfiguracaoSistema();
    return NextResponse.json(config);
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Acesso negado.' }, { status: 403 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const usuario = obterUsuarioAutenticado(req);
    exigirTipo(usuario, ['ADMIN']);
    const body = await req.json();
    const dados = schemaConfig.parse(body);

    const salvo = await clientePrisma.configuracaoSistema.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...dados },
      update: dados,
    });

    await registrarLogAdmin(usuario.sub, 'ATUALIZOU_TARIFAS', 'ConfiguracaoSistema', 'default', dados);
    return NextResponse.json(salvo);
  } catch (err: any) {
    return NextResponse.json({ mensagem: err?.message ?? 'Erro ao salvar configurações.' }, { status: 400 });
  }
}
