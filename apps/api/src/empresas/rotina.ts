import { calcularDistancia } from '../utilitarios/geolocalizacao';
import { clientePrisma as db } from '../infraestrutura/bancoDeDados/clientePrisma';
import { sincronizar } from './assinaturas';
async function executar() {
  const agora = Date.now();
  const lista = await db.inscricao.findMany({
    where: {
      status: 'CONFIRMADA',
      turno: {
        status: 'ABERTO',
        inicio: { gte: new Date(agora), lte: new Date(agora + 86400000) },
      },
    },
    include: { turno: true },
  });
  for (const c of lista) {
    const chave = +c.turno.inicio - agora <= 7200000 ? '2h' : '24h';
    const id = 'lembrete-' + c.id + '-' + chave;
    await db.notificacao.upsert({
      where: { id },
      create: {
        id,
        tipo: 'EMPRESAS',
        usuarioId: c.agente,
        titulo: 'Turno confirmado',
        mensagem:
          c.turno.funcao +
          ' · ' +
          c.turno.inicio.toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
          }) +
          ' (Brasília). Consulte Minha agenda.',
      },
      update: {},
    });
  }
  const agendas = await db.agendaAgente.findMany();
  const vagas = await db.turno.findMany({
    where: {
      inicio: { gt: new Date(agora), lte: new Date(agora + 604800000) },
      status: 'ABERTO',
      empresa: { status: 'APROVADA' },
    },
    include: {
      empresa: true,
      candidatos: { select: { agente: true, status: true } },
    },
    orderBy: { inicio: 'asc' },
  });
  const normal = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  for (const { usuarioId, dados } of agendas) {
    const p: any = dados;
    if ((!p.centro && !p.cidadeAvisos) || !p.horarios?.length) continue;
    const dia = new Date(agora - 10800000).toISOString().slice(0, 10);
    const id = 'diarias-' + usuarioId + '-' + dia;
    if (await db.notificacao.findUnique({ where: { id } })) continue;
    const t = vagas.find((x) => {
      const d: any = x.detalhes,
        ini = new Date(+x.inicio - 10800000),
        h = ini.getUTCHours();
      return (
        (p.centro
          ? calcularDistancia(p.centro.lat,p.centro.lng,d.local.lat,d.local.lng) <= p.raio
          : normal(d.local.cidade) === normal(p.cidadeAvisos)) &&
        x.centavos >= p.minimo * 100 &&
        p.horarios.includes(
          ini.getUTCDay() * 3 + (h < 6 || h >= 18 ? 2 : h < 12 ? 0 : 1),
        ) &&
        !x.candidatos.some((c) => c.agente === usuarioId) &&
        x.candidatos.filter((c) =>
          ['SELECIONADA', 'CONFIRMADA', 'TRABALHANDO', 'PAUSA'].includes(
            c.status,
          ),
        ).length < x.vagas
      );
    });
    if (
      !t ||
      !(await db.usuario.findFirst({
        where: { id: usuarioId, tipo: 'EXECUTOR', ativo: true },
      })) ||
      (await db.bloqueio.findFirst({
        where: {
          OR: [
            { autorId: usuarioId, alvoId: t.empresa.dono },
            { autorId: t.empresa.dono, alvoId: usuarioId },
          ],
        },
      }))
    )
      continue;
    await db.notificacao.upsert({
      where: { id },
      create: {
        id,
        tipo: 'EMPRESAS',
        usuarioId,
        titulo: p.centro ? 'Diárias perto de você' : 'Diárias na sua cidade',
        mensagem:
          t.funcao +
          ' · ' +
          t.empresa.nome +
          '. Confira as vagas e os horários.',
      },
      update: {},
    });
  }
  if (process.env.EMPRESAS_ASSINATURAS === '1') {
    for (const e of await db.empresa.findMany({
      where: { checkout: { not: null } },
    })) {
      try {
        await sincronizar(e);
      } catch {
        console.error('Falha na sincronização de plano', e.id);
        process.exitCode = 1;
      }
    }
  }
}
executar().finally(() => db.$disconnect());
