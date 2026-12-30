import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { assinatura } from '@/empresas/assinaturas';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterUsuarioAutenticado } from '@/middlewares/autenticacao';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { bloqueado } from '@/middlewares/contato';
import { calcularDistancia, distanciaKm } from '@/utilitarios/geolocalizacao';
import { randomInt } from 'node:crypto';
const texto = z.string().trim().min(2).max(150),
  curto = z.string().trim().max(500).default('');
const unidade = z.object({
  nome: texto,
  endereco: texto,
  cidade: texto,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
const perfil = z.object({
  razao: texto,
  segmento: texto,
  responsavel: texto,
  descricao: curto,
  documento: texto,
  logo: z.string().uuid().optional(),
});
const agenda = z.object({
  horarios: z.array(z.number().int().min(0).max(20)).max(21),
  experiencia: curto,
  funcoes: curto,
  certificados: curto,
  minimo: z.number().min(0).max(100000),
  cidadeAvisos: curto,
  centro: z.object({
    lat: z.number().min(-90).max(90).transform(n=>+n.toFixed(2)),
    lng: z.number().min(-180).max(180).transform(n=>+n.toFixed(2)),
  }).nullable().optional(),
  compartilharDistancia: z.boolean().default(false),
  raio: z.number().min(1).max(500),
});
const vaga = z.object({
  modalidade: z.enum(['AVULSA', 'ESCALA']).default('ESCALA'),
  funcao: texto,
  inicio: z.string().datetime(),
  fim: z.string().datetime(),
  necessarios: z.number().int().min(1).max(200),
  equipe: z.number().int().min(0).max(199),
  centavos: z.number().int().min(1).max(10000000),
  unidade: z.number().int().nonnegative(),
  intervalo: z.number().int().min(0).max(300),
  regime: z.enum(['Intermitente', 'Temporário via agência', 'Autônomo', 'CLT']),
  beneficios: curto,
  requisitos: curto,
  descricao: curto,
});
const erro = (mensagem: string, status = 400) =>
  NextResponse.json({ mensagem }, { status });
const ok = (data: any) =>
  NextResponse.json(data, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
class Recusa extends Error {}
function exige(cond: any, msg = 'Sem permissão para esta ação.'): asserts cond {
  if (!cond) throw new Recusa(msg);
}
function cnpj(s: string) {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(s) || /^(.)\1+$/.test(s)) return false;
  for (const n of [12, 13]) {
    let v = 0;
    for (let i = 0; i < n; i++)
      v += (s.charCodeAt(i) - 48) * (((n - i - 1) % 8) + 2);
    if (((11 - (v % 11)) % 11) % 10 !== Number(s[n])) return false;
  }
  return true;
}
async function usuario(req: NextRequest) {
  aplicarRateLimit(req, { maximo: 90 });
  const id = obterUsuarioAutenticado(req).sub;
  const u = await db.usuario.findFirst({
    where: { id, ativo: true },
    select: { id: true, nome: true, tipo: true },
  });
  exige(u);
  return u;
}
const publico = (e: any) => ({
  id: e.id,
  nome: e.nome,
  segmento: e.perfil.segmento,
  descricao: e.perfil.descricao,
  cidade: e.unidades[0]?.cidade,
  logo: e.perfil.logo,
});
function falha(e: any) {
  if (e instanceof Recusa) return erro(e.message, 403);
  if (e instanceof z.ZodError)
    return erro('Confira os dados informados em ' + e.issues[0].path.join('.'));
  if (e.code === 'P2002' || e.code === 'P2034')
    return erro(
      'Registro duplicado ou atualizado por outra pessoa. Atualize e tente novamente.',
      409,
    );
  if (e.name === 'ErroRateLimit' || e.message?.includes('Muitas requisições'))
    return erro('Aguarde um minuto.', 429);
  if (e.message === 'Não autenticado.') return erro(e.message, 401);
  console.error('Empresas', e.code || e.name);
  return erro('Não foi possível realizar esta operação.', 500);
}
function reputacao(l: { registro: any }[]) {
  const notas = l.map((x) => x.registro.notaEmpresa).filter(Boolean);
  const respostas = l.map((x) => x.registro.recebimento).filter(Boolean);
  const contar = (k: string) => respostas.filter((x) => x === k).length;
  return {
    quantidade: notas.length,
    media: notas.length
      ? notas.reduce((a, b) => a + b, 0) / notas.length
      : null,
    respostas: respostas.length,
    integral: contar('INTEGRAL'),
    parcial: contar('PARCIAL'),
    pendente: contar('NAO_RECEBI'),
    regularizado: contar('REGULARIZADO'),
  };
}
export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('publico');
    if (id) {
      const e = await db.empresa.findFirst({
        where: { id, status: 'APROVADA' },
      });
      if (!e) return erro('Empresa indisponível', 404);
      if (req.nextUrl.searchParams.has('logo')) {
        const logo = (e.perfil as any).logo;
        if (!logo) return erro('Sem logo', 404);
        const f = await db.fotoTrabalho.findFirst({
          where: { autorId: e.dono, id: logo },
        });
        return f
          ? new NextResponse(new Uint8Array(f.imagem), {
              headers: { 'Content-Type': 'image/jpeg' },
            })
          : erro('Sem logo', 404);
      }
      const notas = await db.inscricao.findMany({
        where: {
          turno: { empresaId: id },
          OR: [
            { status: 'CONCLUIDA' },
            {
              status: 'DIVERGENCIA',
              registro: { path: ['concluidaAntes'], equals: true },
            },
          ],
        },
        select: { registro: true },
      });
      return ok({
        ...publico(e),
        concluidas: notas.length,
        reputacao: reputacao(notas),
        notas: notas.map((n: any) => n.registro.notaEmpresa).filter(Boolean),
      });
    }
    const u = await usuario(req),
      admin = u.tipo === 'ADMIN',
      ag = u.tipo === 'EXECUTOR';
    const empresas = ag
      ? []
      : await db.empresa.findMany({
          where: admin
            ? {}
            : { OR: [{ dono: u.id }, { gestores: { has: u.id } }] },
          orderBy: { criado: 'desc' },
        });
    const vetos = ag
      ? (
          await db.bloqueio.findMany({
            where: { OR: [{ autorId: u.id }, { alvoId: u.id }] },
          })
        ).map((b) => (b.autorId === u.id ? b.alvoId : b.autorId))
      : [];
    const lista = await db.turno.findMany({
      where: ag
        ? {
            OR: [
              {
                empresa: { status: 'APROVADA', dono: { notIn: vetos } },
                status: 'ABERTO',
                inicio: { gt: new Date() },
              },
              { candidatos: { some: { agente: u.id } } },
            ],
          }
        : admin
          ? {}
          : { empresaId: { in: empresas.map((e) => e.id) } },
      include: { empresa: true, candidatos: true },
      orderBy: { inicio: 'desc' },
    });
    const ids = [
      ...new Set(
        lista.flatMap((t) =>
          t.candidatos
            .filter((c) => !ag || c.agente === u.id)
            .map((c) => c.agente),
        ),
      ),
    ];
    const [nomes, agendas, historico] = await Promise.all([
      db.usuario.findMany({
        where: { id: { in: ids } },
        select: { id: true, nome: true, verificado: true },
      }),
      db.agendaAgente.findMany({ where: { usuarioId: { in: ids } } }),
      db.inscricao.findMany({
        where: { agente: { in: ids }, status: { in: ['CONCLUIDA', 'FALTA'] } },
        select: { agente: true, status: true, registro: true },
      }),
    ]);
    const avaliacoes = await db.inscricao.findMany({
      where: {
        OR: [
          { status: 'CONCLUIDA' },
          {
            status: 'DIVERGENCIA',
            registro: { path: ['concluidaAntes'], equals: true },
          },
        ],
        turno: {
          empresaId: { in: [...new Set(lista.map((t) => t.empresaId))] },
        },
      },
      select: { registro: true, turno: { select: { empresaId: true } } },
    });
    const resumo = new Map<string, ReturnType<typeof reputacao>>();
    for (const id of new Set(lista.map((t) => t.empresaId)))
      resumo.set(
        id,
        reputacao(avaliacoes.filter((x) => x.turno.empresaId === id)),
      );
    const turnos = lista.map(({ empresa, codigo, candidatos, ...t }) => {
      const d: any = t.detalhes;
      const inscritos = candidatos
        .filter((c) => !ag || c.agente === u.id)
        .map((c) => {
          const h = historico.filter((x) => x.agente === c.agente);
          const cv: any = agendas.find((a) => a.usuarioId === c.agente)?.dados;
          return {
            ...c,
            km: cv?.centro && cv.compartilharDistancia && c.status !== 'CONVITE'
              ? Math.round(calcularDistancia(cv.centro.lat, cv.centro.lng, d.local.lat, d.local.lng))
              : null,
            pessoa: nomes.find((n) => n.id === c.agente),
            cv:
              c.status === 'CONVITE' || !cv
                ? null
                : {
                    funcoes: cv.funcoes,
                    experiencia: cv.experiencia,
                    certificados: cv.certificados,
                  },
            realizadas: h.filter((x) => x.status === 'CONCLUIDA').length,
            faltas: h.filter((x) => x.status === 'FALTA').length,
            notas: h.map((x: any) => x.registro.notaAgente).filter(Boolean),
          };
        });
      const reservado = inscritos.some((c) =>
        [
          'CONFIRMADA',
          'TRABALHANDO',
          'PAUSA',
          'ENTREGUE',
          'CONCLUIDA',
          'DIVERGENCIA',
        ].includes(c.status),
      );
      if (ag && !reservado)
        d.local = {
          cidade: d.local.cidade,
          nome: d.local.nome,
          lat: +d.local.lat.toFixed(2),
          lng: +d.local.lng.toFixed(2),
        };
      return {
        ...t,
        empresa: { ...publico(empresa), reputacao: resumo.get(empresa.id) },
        codigo: ag ? undefined : codigo,
        livres:
          t.vagas - candidatos.filter((c) => ocupada.includes(c.status)).length,
        candidatos: inscritos,
      };
    });
    return ok({
      u,
      assinaturas: process.env.EMPRESAS_ASSINATURAS === '1',
      empresas: empresas.map((e) =>
        admin || e.dono === u.id
          ? e
          : {
              ...e,
              perfil: publico(e),
              gestores: [],
              clienteStripe: undefined,
              checkout: undefined,
              assinatura: undefined,
            },
      ),
      turnos,
      agenda: ag
        ? (await db.agendaAgente.findUnique({ where: { usuarioId: u.id } }))
            ?.dados
        : null,
      historico: admin
        ? await db.acaoEmpresa.findMany({
            take: 50,
            orderBy: { criado: 'desc' },
          })
        : [],
    });
  } catch (e) {
    return falha(e);
  }
}
const ocupada = [
  'SELECIONADA',
  'CONFIRMADA',
  'TRABALHANDO',
  'PAUSA',
  'ENTREGUE',
  'CONCLUIDA',
  'DIVERGENCIA',
  'FALTA',
];
export async function POST(req: NextRequest) {
  try {
    const u = await usuario(req),
      admin = u.tipo === 'ADMIN',
      ag = u.tipo === 'EXECUTOR',
      b = await req.json(),
      a = z.string().max(30).parse(b.acao);
    if (a === 'assinar' || a === 'portal') {
      try {
        return ok(
          await assinatura(
            u.id,
            z.string().uuid().parse(b.empresaId),
            a,
            String(b.plano),
          ),
        );
      } catch {
        return erro('Assinatura indisponível. Consulte o suporte.', 409);
      }
    }
    const result = await db.$transaction(
      async (tx) => {
        const aviso = (usuarioId: string, mensagem: string) =>
          tx.notificacao.create({
            data: {
              usuarioId,
              tipo: 'EMPRESAS',
              titulo: 'Trampos Empresas',
              mensagem,
            },
          });
        const log = async (alvo: string) => {
          await tx.acaoEmpresa.create({ data: { autor: u.id, acao: a, alvo } });
          return { ok: true, id: alvo };
        };
        if (a === 'agenda') {
          exige(ag);
          const dados = agenda.parse(b);
          await tx.agendaAgente.upsert({
            where: { usuarioId: u.id },
            create: { usuarioId: u.id, dados },
            update: { dados },
          });
          return log(u.id);
        }
        if (a === 'cadastrar') {
          exige(u.tipo === 'CLIENTE');
          const doc = String(b.cnpj)
            .toUpperCase()
            .replace(/[.\s/-]/g, '');
          exige(cnpj(doc), 'CNPJ inválido.');
          const p = perfil.parse(b);
          exige(
            p.documento.startsWith('/api/arquivos/' + u.id + '_') &&
              /^\/api\/arquivos\/[a-zA-Z0-9_-]+\.(pdf|png|jpg|webp)$/.test(
                p.documento,
              ),
            'Anexe o comprovante da empresa.',
          );
          const arquivo = await stat(
            join(
              process.env.STORAGE_DIR || join(process.cwd(), 'storage'),
              'uploads',
              p.documento.split('/').pop()!,
            ),
          ).catch(() => null);
          exige(arquivo?.isFile(), 'Comprovante não localizado.');
          if (p.logo)
            exige(
              await tx.fotoTrabalho.findFirst({
                where: { id: p.logo, autorId: u.id },
              }),
            );
          const dados = {
            cnpj: doc,
            nome: texto.parse(b.nome),
            perfil: p,
            unidades: [unidade.parse(b.local)],
            status: 'PENDENTE',
            parecer: '',
          };
          const antes = await tx.empresa.findUnique({ where: { dono: u.id } });
          exige(!antes || antes.status === 'RECUSADA');
          const e = await tx.empresa.upsert({
            where: { dono: u.id },
            create: { ...dados, dono: u.id },
            update: dados,
          });
          return log(e.id);
        }
        if (a === 'logo') {
          exige(u.tipo === 'CLIENTE');
          const img = z.string().max(700000).parse(b.imagem);
          const sharp = (await import('sharp')).default;
          const imagem = await sharp(Buffer.from(img, 'base64'), {
            limitInputPixels: 5000000,
          })
            .resize(400, 400, { fit: 'contain' })
            .jpeg()
            .toBuffer();
          exige(
            (await tx.fotoTrabalho.count({ where: { autorId: u.id } })) < 12,
            'Limite de imagens atingido.',
          );
          return log(
            (
              await tx.fotoTrabalho.create({
                data: { autorId: u.id, legenda: 'Logo', imagem },
              })
            ).id,
          );
        }
        const e = await tx.empresa.findUnique({
          where: { id: z.string().uuid().parse(b.empresaId) },
        });
        exige(e);
        const dono = u.id === e.dono,
          gestor = dono || e.gestores.includes(u.id);
        if (a === 'moderar') {
          exige(admin);
          const status = z
              .enum(['APROVADA', 'SUSPENSA', 'RECUSADA'])
              .parse(b.status),
            parecer = texto.parse(b.parecer);
          exige(status !== 'RECUSADA' || e.status === 'PENDENTE');
          await tx.empresa.update({
            where: { id: e.id },
            data: { status, parecer },
          });
          await aviso(e.dono, e.nome + ' · ' + status + ' · ' + parecer);
          return log(e.id);
        }
        if (a === 'plano') {
          exige((dono || admin) && !e.checkout);
          const plano = z
            .enum(['Básico', 'Profissional', 'Business', 'Rede'])
            .parse(b.plano);
          exige(!admin || plano === e.solicitado);
          await tx.empresa.update({
            where: { id: e.id },
            data: admin ? { plano, solicitado: null } : { solicitado: plano },
          });
          await aviso(
            e.dono,
            admin
              ? 'Plano registrado · ' + plano
              : 'Solicitação enviada · ' + plano,
          );
          return log(e.id);
        }
        if (a === 'gestor') {
          exige(dono);
          const g = await tx.usuario.findFirst({
            where: {
              email: z.string().email().parse(b.email).toLowerCase(),
              tipo: 'CLIENTE',
              ativo: true,
            },
          });
          exige(
            g && g.id !== u.id,
            'Use o e-mail de outra conta contratante ativa.',
          );
          const gestores = e.gestores.includes(g.id)
            ? e.gestores.filter((id) => id !== g.id)
            : [...e.gestores, g.id];
          await tx.empresa.update({ where: { id: e.id }, data: { gestores } });
          await aviso(
            g.id,
            e.nome +
              (gestores.includes(g.id)
                ? ' concedeu acesso à gestão.'
                : ' removeu seu acesso.'),
          );
          return log(e.id);
        }
        if (a === 'unidade') {
          exige(dono);
          await tx.empresa.update({
            where: { id: e.id },
            data: { unidades: [...(e.unidades as any[]), unidade.parse(b)] },
          });
          return log(e.id);
        }
        const agora = new Date(),
          ms = +agora;
        if (a === 'publicar') {
          exige(gestor && e.status === 'APROVADA');
          const lotes = z.array(vaga).min(1).max(60).parse(b.turnos);
          if (lotes.some((v) => v.modalidade === 'AVULSA')) {
            exige(lotes.length === 1 && lotes[0].equipe === 0);
          }
          for (const v of lotes) {
            const { inicio, fim, funcao, centavos, ...d } = v,
              local = (e.unidades as any[])[v.unidade],
              ini = new Date(inicio),
              end = new Date(fim),
              vagas = v.necessarios - v.equipe;
            exige(
              local &&
                vagas > 0 &&
                +ini > ms &&
                +end - +ini > d.intervalo * 60000 &&
                +end - +ini <= 86400000,
              'Confira unidade, datas, intervalo e quantidade de vagas.',
            );
            if (d.regime === 'Intermitente')
              exige(
                +ini - ms >= 72 * 3600000,
                'Planeje a convocação com pelo menos três dias de antecedência.',
              );
            exige(
              !(await tx.turno.findFirst({
                where: {
                  empresaId: e.id,
                  inicio: ini,
                  funcao,
                  status: 'ABERTO',
                  detalhes: { path: ['unidade'], equals: v.unidade },
                },
              })),
              'Este turno já foi publicado.',
            );
            const t = await tx.turno.create({
              data: {
                empresaId: e.id,
                inicio: ini,
                fim: end,
                funcao,
                centavos,
                vagas,
                detalhes: { ...d, local },
                codigo: String(randomInt(10000000, 100000000)),
              },
            });
            await log(t.id);
          }
          return { ok: true };
        }
        const t = await tx.turno.findFirst({
          where: { id: z.string().uuid().parse(b.turnoId), empresaId: e.id },
          include: { candidatos: true },
        });
        exige(t && t.status === 'ABERTO', 'Turno indisponível.');
        const d: any = t.detalhes;
        if (a === 'cancelar') {
          exige(
            (gestor || admin) &&
              +t.inicio > ms &&
              !t.candidatos.some((c) =>
                ['CONFIRMADA', 'TRABALHANDO', 'PAUSA'].includes(c.status),
              ),
            'Há compromissos confirmados. Procure o suporte.',
          );
          await tx.turno.update({
            where: { id: t.id },
            data: { status: 'CANCELADO' },
          });
          for (const c of t.candidatos)
            await aviso(c.agente, 'Turno cancelado · ' + t.funcao);
          return log(t.id);
        }
        const agente = ag ? u.id : z.string().uuid().parse(b.agente);
        exige(ag || gestor || admin);
        const c = t.candidatos.find((c) => c.agente === agente);
        const vagas =
          t.vagas -
          t.candidatos.filter((x) => ocupada.includes(x.status)).length;
        if (['candidatar', 'convidar', 'selecionar', 'confirmar'].includes(a)) {
          exige(
            e.status === 'APROVADA' &&
              ms < +t.inicio &&
              !(await bloqueado(e.dono, agente)),
            'Turno indisponível.',
          );
          exige(
            await tx.usuario.findFirst({
              where: { id: agente, tipo: 'EXECUTOR', ativo: true },
            }),
          );
          const conflito = await tx.inscricao.findFirst({
            where: {
              agente,
              turnoId: { not: t.id },
              status: { in: ocupada.slice(0, 4) },
              turno: {
                status: 'ABERTO',
                inicio: { lt: t.fim },
                fim: { gt: t.inicio },
              },
            },
          });
          exige(!conflito, 'Conflito com outro turno reservado.');
        }
        if (a === 'convidar') {
          exige(
            gestor &&
              !c &&
              vagas > 0 &&
              (await tx.agenteFavorito.findFirst({
                where: { clienteId: u.id, agenteId: agente },
              })),
          );
          exige(
            !(await tx.preferenciaPublica.findFirst({
              where: {
                usuarioId: agente,
                OR: [{ visivel: false }, { disponivel: false }],
              },
            })),
          );
          const x = await tx.inscricao.create({
            data: { turnoId: t.id, agente, status: 'CONVITE' },
          });
          await aviso(agente, 'Convite · ' + t.funcao + ' em ' + e.nome);
          return log(x.id);
        }
        if (a === 'candidatar') {
          exige(ag && (!c || c.status === 'CONVITE'));
          const status = vagas > 0 ? 'CANDIDATO' : 'RESERVA';
          const x = await tx.inscricao.upsert({
            where: { turnoId_agente: { turnoId: t.id, agente } },
            create: { turnoId: t.id, agente, status },
            update: { status },
          });
          await aviso(e.dono, 'Nova candidatura · ' + t.funcao);
          return log(x.id);
        }
        exige(c, 'Inscrição não encontrada.');
        let status = c.status;
        const r: any = c.registro;
        const antes = (...s: string[]) =>
          exige(
            s.includes(status),
            'Esta etapa já passou ou ainda não está disponível.',
          );
        switch (a) {
          case 'selecionar':
            antes('CANDIDATO', 'RESERVA');
            exige(gestor && vagas > 0, 'Todas as vagas estão reservadas.');
            if (d.regime === 'Intermitente')
              exige(
                +t.inicio - ms >= 72 * 3600000,
                'Prazo insuficiente para convocação.',
              );
            r.referencia = texto.parse(b.referencia);
            r.selecao = agora.toISOString();
            status = 'SELECIONADA';
            break;
          case 'confirmar':
            antes('SELECIONADA');
            exige(ag);
            status = 'CONFIRMADA';
            r.confirmacao = agora.toISOString();
            break;
          case 'reserva':
            antes('CANDIDATO');
            exige(gestor);
            status = 'RESERVA';
            break;
          case 'recusar':
            antes(
              'CANDIDATO',
              'CONVITE',
              'SELECIONADA',
              'RESERVA',
              'CONFIRMADA',
            );
            exige(ag || (gestor && status !== 'CONFIRMADA'));
            r.motivo = texto.parse(b.motivo);
            status = 'RECUSADA';
            for (const x of t.candidatos.filter(
              (x) => x.status === 'RESERVA' && x.agente !== agente,
            ))
              await aviso(
                x.agente,
                'Atualização na lista de reserva · ' + t.funcao,
              );
            break;
          case 'entrada': {
            antes('CONFIRMADA');
            exige(
              ag &&
                e.status === 'APROVADA' &&
                ms >= +t.inicio - 1800000 &&
                ms < +t.fim,
              'Entrada disponível a partir de 30 minutos antes do turno.',
            );
            exige(t.codigo === b.codigo, 'Código incorreto.');
            const pos = z
              .object({
                latitude: z.number().min(-90).max(90),
                longitude: z.number().min(-180).max(180),
                precisao: z.number().positive().max(150),
              })
              .parse(b);
            const km = distanciaKm(pos, {
              latitude: d.local.lat,
              longitude: d.local.lng,
            });
            exige(
              km <= 0.25,
              'Aproxime-se da unidade para registrar a entrada.',
            );
            r.entrada = agora.toISOString();
            r.atraso = Math.max(0, Math.floor((ms - +t.inicio) / 60000));
            status = 'TRABALHANDO';
            break;
          }
          case 'pausa':
            antes('TRABALHANDO');
            exige(ag);
            r.pausa = agora.toISOString();
            status = 'PAUSA';
            break;
          case 'retorno':
            antes('PAUSA');
            exige(ag);
            r.intervalos = [
              ...(r.intervalos || []),
              [r.pausa, agora.toISOString()],
            ];
            delete r.pausa;
            status = 'TRABALHANDO';
            break;
          case 'saida':
            antes('TRABALHANDO');
            exige(ag);
            r.saida = agora.toISOString();
            status = 'ENTREGUE';
            break;
          case 'aprovar':
            antes('ENTREGUE');
            exige(gestor);
            status = 'CONCLUIDA';
            break;
          case 'falta':
            antes('CONFIRMADA');
            exige(
              gestor && ms > +t.inicio + 900000,
              'Aguarde pelo menos 15 minutos.',
            );
            status = 'FALTA';
            break;
          case 'contestar':
            antes(
              'FALTA',
              'ENTREGUE',
              'CONCLUIDA',
              'CONFIRMADA',
              'TRABALHANDO',
              'PAUSA',
            );
            exige(ag || gestor);
            if (status === 'CONCLUIDA') r.concluidaAntes = true;
            r.contestacao = texto.parse(b.motivo);
            status = 'DIVERGENCIA';
            break;
          case 'resolver':
            antes('DIVERGENCIA');
            exige(admin);
            r.decisao = texto.parse(b.motivo);
            status = z
              .enum(['CONCLUIDA', 'FALTA', 'CANCELADA'])
              .parse(b.status);
            break;
          case 'avaliar': {
            antes('CONCLUIDA');
            exige(ag || gestor);
            const campo = ag ? 'notaEmpresa' : 'notaAgente';
            exige(!r[campo], 'Esta diária já foi avaliada.');
            r[campo] = z.number().int().min(1).max(5).parse(b.nota);
            if (ag) {
              r.recebimento = z
                .enum(['INTEGRAL', 'PARCIAL', 'NAO_RECEBI'])
                .parse(b.recebimento);
              r.respostaEm = agora.toISOString();
            }
            r[ag ? 'feedbackEmpresa' : 'feedbackAgente'] = curto.parse(
              b.comentario,
            );
            break;
          }
          case 'recebimento':
            antes('CONCLUIDA');
            exige(ag && r.notaEmpresa && !r.recebimento);
            r.recebimento = z
              .enum(['INTEGRAL', 'PARCIAL', 'NAO_RECEBI'])
              .parse(b.recebimento);
            r.respostaEm = agora.toISOString();
            break;
          case 'regularizar':
            antes('CONCLUIDA');
            exige(ag && ['NAO_RECEBI', 'PARCIAL'].includes(r.recebimento));
            r.respostaInicial = r.recebimento;
            r.recebimento = 'REGULARIZADO';
            r.regularizadoEm = agora.toISOString();
            break;
          case 'registrar':
            antes('CONCLUIDA');
            exige(
              dono && !r.pagamento,
              'Pagamento já informado ou sem permissão.',
            );
            r.pagamento = z
              .enum(['PIX', 'Dinheiro', 'Transferência', 'Outro'])
              .parse(b.meio);
            r.dataPagamento = agora.toISOString();
            break;
          case 'mensagem':
            exige((gestor || ag) && !(await bloqueado(e.dono, agente)));
            r.chat = [
              ...(r.chat || []),
              {
                de: u.nome,
                lado: ag ? 'agente':'empresa',
                texto: texto.parse(b.texto),
                hora: agora.toISOString(),
              },
            ];
            break;
          default:
            throw new Recusa('Operação desconhecida.');
        }
        await tx.inscricao.update({
          where: { id: c.id },
          data: { status, registro: r },
        });
        for (const dest of admin ? [agente, e.dono] : [ag ? e.dono : agente])
          await aviso(
            dest,
            t.funcao +
              ' · ' +
              (a === 'mensagem'
                ? 'Nova mensagem'
                : a === 'registrar'
                  ? 'Empresa informou pagamento direto. Confirme o recebimento em Minha agenda.'
                  : a === 'regularizar'
                    ? 'Profissional confirmou a regularização.'
                    : a === 'avaliar' || a === 'recebimento'
                      ? ag
                        ? 'Feedback do profissional · ' + r.recebimento
                        : 'Empresa avaliou seu trabalho.'
                      : a === 'aprovar'
                        ? 'Diária concluída. Informe se recebeu o valor combinado.'
                        : status),
          );
        return log(c.id);
      },
      { isolationLevel: 'Serializable', timeout: 15000 },
    );
    return ok(result);
  } catch (e) {
    return falha(e);
  }
}
