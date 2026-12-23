import { NextResponse } from 'next/server';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterPagamentoGateway } from '@/infraestrutura/pagamentos/fabricaPagamentoGateway';

export async function GET() {
  const iniciadoEm = Date.now();
  let bancoStatus: 'conectado' | 'indisponivel' = 'conectado';

  try {
    await clientePrisma.$queryRaw`SELECT 1`;
  } catch {
    bancoStatus = 'indisponivel';
  }

  const gateway = obterPagamentoGateway();
  const saudavel = bancoStatus === 'conectado';

  return NextResponse.json(
    {
      status: saudavel ? 'ok' : 'degraded',
      servico: 'api',
      banco: bancoStatus,
      provedorPagamento: gateway.nome,
      uptimeSegundos: Math.floor(process.uptime()),
      latenciaMs: Date.now() - iniciadoEm,
      timestamp: new Date().toISOString(),
    },
    { status: saudavel ? 200 : 503 }
  );
}
