import { clientePrisma as db } from './infraestrutura/bancoDeDados/clientePrisma';
import { reservar, enviar } from './infraestrutura/pagamentos/connect';

async function executar() {
  if (process.env.PAYMENT_PROVIDER !== 'stripe') return;
  const lotes = await db.repasseConnect.findMany({
    where: { estado: 'RESERVADO' },
    orderBy: { criadoEm: 'asc' },
    take: 100,
  });
  for (const p of lotes) console.log(p.id, await enviar(p.id));
  if (process.argv.includes('--automaticos')) {
    const contas = await db.contaConnect.findMany({
      where: { automatico: true },
    });
    for (const conta of contas) {
      try {
        const carteira = await db.carteiraUsuario.findUnique({
          where: { usuarioId: conta.usuarioId },
        });
        if (!carteira || Math.round(carteira.saldo * 100) < conta.minimo)
          continue;
        const repasse = await reservar(conta.usuarioId);
        if (repasse) console.log(repasse.id, await enviar(repasse.id));
      } catch (e) {
        console.error(
          'Repasse não iniciado',
          conta.usuarioId,
          e instanceof Error ? e.name : 'erro',
        );
      }
    }
  }
}
executar()
  .catch(() => {
    console.error('Erro no lote de repasses');
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
