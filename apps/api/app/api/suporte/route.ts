import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
import {
  obterUsuarioAutenticado,
  ErroSemPermissao,
  ErroNaoAutenticado,
} from '@/middlewares/autenticacao';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { responderErroConsulta } from '@/middlewares/responderErroConsulta';

const estados = z.enum([
  'ABERTO',
  'EM_ATENDIMENTO',
  'AGUARDANDO_USUARIO',
  'RESOLVIDO',
]);
const numero = z.coerce.number().int().min(1).max(2147483647);
const texto = z.string().trim().min(1).max(4000);
const novo = z.object({
  assunto: z.string().trim().min(5).max(120),
  categoria: z.enum([
    'Conta',
    'Missões',
    'GPS',
    'Pagamentos',
    'Verificação',
    'Denúncia',
    'Outro',
  ]),
  referencia: z.string().trim().max(120).optional(),
  texto: texto.min(10),
});
const alterar = z
  .object({ numero, texto: texto.optional(), estado: estados.optional() })
  .refine((x) => x.texto || x.estado);
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
const ausente = () => json({ mensagem: 'Chamado não encontrado.' }, 404);
const mensagens = {
  orderBy: { id: 'asc' as const },
  select: { id: true, equipe: true, texto: true, criadoEm: true },
};
async function acesso(req: NextRequest) {
  aplicarRateLimit(req, {
    maximo: req.method === 'GET' ? 90 : 15,
    janelaMs: 60000,
  });
  const token = obterUsuarioAutenticado(req);
  const usuario = await db.usuario.findUnique({
    where: { id: token.sub },
    select: { ativo: true, tipo: true, id: true },
  });
  if (!usuario?.ativo) throw new ErroNaoAutenticado();
  const equipe = req.nextUrl.searchParams.get('equipe') === '1';
  if (equipe && usuario.tipo !== 'ADMIN') throw new ErroSemPermissao();
  return {
    id: usuario.id,
    equipe,
    escopo: equipe ? {} : { autorId: usuario.id },
  };
}
function erro(e: unknown) {
  return e instanceof z.ZodError || e instanceof SyntaxError
    ? json({ mensagem: 'Confira os campos e o tamanho da mensagem.' }, 400)
    : responderErroConsulta(e);
}
export async function GET(req: NextRequest) {
  try {
    const { equipe, escopo } = await acesso(req);
    const p = req.nextUrl.searchParams;
    if (p.has('numero')) {
      const item = await db.chamado.findFirst({
        where: { ...escopo, numero: numero.parse(p.get('numero')) },
        include: { mensagens },
      });
      if (!item) return ausente();
      const autor = equipe
        ? await db.usuario.findUnique({
            where: { id: item.autorId },
            select: { nome: true, tipo: true },
          })
        : null;
      return json({ ...item, autor });
    }
    const q = (p.get('q') || '').trim().slice(0, 100);
    const estado = p.get('estado') ? estados.parse(p.get('estado')) : undefined;
    const page = numero.max(100000).parse(p.get('page') || 1);
    const where = {
      ...escopo,
      estado,
      ...(q
        ? {
            OR: [
              { assunto: { contains: q, mode: 'insensitive' as const } },
              { categoria: { contains: q, mode: 'insensitive' as const } },
              { referencia: { contains: q, mode: 'insensitive' as const } },
              ...(/^#?\d{1,9}$/.test(q)
                ? [{ numero: Number(q.replace('#', '')) }]
                : []),
            ],
          }
        : {}),
    };
    const [itens, total] = await Promise.all([
      db.chamado.findMany({
        where,
        orderBy: [{ atualizadoEm: 'desc' }, { numero: 'desc' }],
        take: 20,
        skip: (page - 1) * 20,
      }),
      db.chamado.count({ where }),
    ]);
    return json({ itens, total });
  } catch (e) {
    return erro(e);
  }
}
async function avisar(
  tx: Pick<typeof db, 'notificacao' | 'usuario'>,
  autorId: string,
  n: number,
  equipe: boolean,
) {
  const ids = equipe
    ? [autorId]
    : (
        await tx.usuario.findMany({
          where: { tipo: 'ADMIN', ativo: true },
          select: { id: true },
        })
      ).map((u) => u.id);
  if (ids.length)
    await tx.notificacao.createMany({
      data: ids.map((usuarioId) => ({
        usuarioId,
        tipo: equipe ? 'SUPORTE' : 'SUPORTE_ADMIN',
        titulo: 'Chamado #' + n,
        mensagem: equipe
          ? 'O suporte atualizou seu chamado. Abra Meus chamados.'
          : 'Novo contato. Abra a fila de suporte no painel administrativo.',
      })),
    });
}
export async function POST(req: NextRequest) {
  try {
    const { id, equipe } = await acesso(req);
    if (equipe) throw new ErroSemPermissao();
    const { texto, ...dados } = novo.parse(await req.json());
    const item = await db.$transaction(async (tx) => {
      const c = await tx.chamado.create({
        data: {
          ...dados,
          autorId: id,
          mensagens: { create: { autorId: id, equipe: false, texto } },
        },
      });
      await avisar(tx, id, c.numero, false);
      return c;
    });
    return json(item, 201);
  } catch (e) {
    return erro(e);
  }
}
export async function PATCH(req: NextRequest) {
  try {
    const { id, equipe, escopo } = await acesso(req);
    const pedido = alterar.parse(await req.json());
    if (
      !equipe &&
      pedido.estado &&
      !['RESOLVIDO', 'ABERTO'].includes(pedido.estado)
    )
      throw new ErroSemPermissao();
    const item = await db.$transaction(async (tx) => {
      const c = await tx.chamado.findFirst({
        where: { ...escopo, numero: pedido.numero },
      });
      if (!c) return null;
      const estado =
        pedido.estado ?? (equipe ? 'AGUARDANDO_USUARIO' : 'ABERTO');
      const atualizado = await tx.chamado.update({
        where: { numero: c.numero },
        data: {
          estado,
          atualizadoEm: new Date(),
          mensagens: {
            create: {
              autorId: id,
              equipe,
              texto:
                pedido.texto ||
                'Status alterado para ' +
                  estado.replaceAll('_', ' ').toLowerCase() +
                  '.',
            },
          },
        },
      });
      await avisar(tx, c.autorId, c.numero, equipe);
      return atualizado;
    });
    return item ? json(item) : ausente();
  } catch (e) {
    return erro(e);
  }
}
