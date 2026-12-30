import { NextRequest, NextResponse } from 'next/server';
import { clientePrisma as db } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { aplicarRateLimit } from '@/middlewares/rateLimit';
import { responderErroConsulta } from '@/middlewares/responderErroConsulta';
const ausente = () =>
  NextResponse.json({ mensagem: 'Perfil indisponível.' }, { status: 404 });
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    aplicarRateLimit(req);
    const { id: k } = await ctx.params;
    const uuid = /^[a-f0-9-]{36}$/i.test(k);
    const pref = await db.preferenciaPublica.findUnique({
      where: uuid ? { usuarioId: k } : { apelido: k },
    });
    const id = uuid ? k : pref?.usuarioId;
    if (!id) return ausente();
    if (pref?.visivel === false) return ausente();
    const u = await db.usuario.findFirst({
      where: { id, ativo: true, tipo: { not: 'ADMIN' } },
      select: {
        nome: true,
        tipo: true,
        nivel: true,
        verificado: true,
        criadoEm: true,
        perfil: {
          select: {
            bio: true,
            fotoUrl: true,
            bannerUrl: true,
            cidade: true,
            estado: true,
          },
        },
      },
    });
    if (!u) return ausente();
    const { perfil, ...dados } = u;
    const foto = req.nextUrl.searchParams.get('trabalho');
    if (foto) {
      if (u.tipo !== 'EXECUTOR') return ausente();
      const item = await db.fotoTrabalho.findFirst({
        where: { id: foto, autorId: id },
      });
      return item
        ? new NextResponse(new Uint8Array(item.imagem), {
            headers: {
              'Content-Type': 'image/jpeg',
              'Cache-Control': 'private, no-store',
            },
          })
        : ausente();
    }
    const pagina = Number(req.nextUrl.searchParams.get('pagina') || 1);
    if (!Number.isInteger(pagina) || pagina < 1 || pagina > 1000000)
      return ausente();
    const imagem = req.nextUrl.searchParams.get('imagem');
    if (imagem) {
      if (!pref) return ausente();
      const path =
        imagem === 'foto'
          ? perfil?.fotoUrl
          : imagem === 'capa'
            ? perfil?.bannerUrl
            : null;
      if (
        !path?.startsWith('/api/arquivos/' + id + '_') ||
        !/^\/api\/arquivos\/[a-zA-Z0-9_-]+\.(png|webp|jpg)$/.test(path)
      )
        return ausente();
      const privado = await db.usuario.findFirst({
        where: { id, OR: [{ documentoUrl: path }, { selfieUrl: path }] },
        select: { id: true },
      });
      if (privado) return ausente();
      const nome = path.split('/').pop()!;
      const bytes = await readFile(
        join(
          process.env.STORAGE_DIR || join(process.cwd(), 'storage'),
          'uploads',
          nome,
        ),
      ).catch(() => null);
      if (!bytes) return ausente();
      return new NextResponse(new Uint8Array(bytes), {
        headers: {
          'Content-Type':
            'image/' + (nome.endsWith('.jpg') ? 'jpeg' : nome.split('.').pop()),
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        },
      });
    }
    const parte =
      u.tipo === 'EXECUTOR' ? { executorId: id } : { clienteId: id };
    const [resumo, notas, fases, distribuicao, portfolio] = await Promise.all([
      db.avaliacao.aggregate({
        where: { avaliadoId: id },
        _avg: { nota: true },
        _count: true,
      }),
      db.avaliacao.findMany({
        where: { avaliadoId: id },
        select: { id: true, nota: true, comentario: true, criadoEm: true },
        orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
        skip: (pagina - 1) * 5,
        take: 5,
      }),
      db.missao.groupBy({ by: ['status'], where: parte, _count: true }),
      db.avaliacao.groupBy({
        by: ['nota'],
        where: { avaliadoId: id },
        _count: true,
      }),
      db.fotoTrabalho.findMany({
        where: { autorId: id },
        select: { id: true, legenda: true },
        orderBy: { criadoEm: 'desc' },
      }),
    ]);
    const diarias =
      u.tipo === 'EXECUTOR'
        ? await db.inscricao.findMany({
            where: { agente: id, status: 'CONCLUIDA' },
            select: { registro: true },
          })
        : [];
    const estrelas = diarias
      .map((x: any) => x.registro.notaAgente)
      .filter(Boolean);
    const contagem = (status: string) =>
      fases.find((x) => x.status === status)?._count || 0;
    const ok = contagem('CONCLUIDA'),
      fim = ok + contagem('CANCELADA');
    const total = fases.reduce((s, f) => s + f._count, 0);
    return NextResponse.json(
      {
        id,
        ...dados,
        apelido: pref?.apelido,
        disponivel: pref?.disponivel ?? true,
        portfolio,
        distribuicao,
        pagina,
        paginas: Math.ceil(resumo._count / 5),
        bio: perfil?.bio,
        cidade: perfil?.cidade,
        estado: perfil?.estado,
        especialidades: pref?.especialidades || '',
        fotoUrl:
          pref && perfil?.fotoUrl
            ? '/api/usuarios/' + id + '/publico?imagem=foto'
            : null,
        bannerUrl:
          pref && perfil?.bannerUrl
            ? '/api/usuarios/' + id + '/publico?imagem=capa'
            : null,
        diarias: {
          total: diarias.length,
          avaliacoes: estrelas.length,
          media: estrelas.length
            ? estrelas.reduce((a, b) => a + b, 0) / estrelas.length
            : null,
        },
        reputacao: resumo._avg.nota,
        avaliacoes: notas,
        stats: {
          totalAvaliacoes: resumo._count,
          missoesConcluidas: ok,
          missoesPublicadas: u.tipo === 'CLIENTE' ? total : 0,
          total,
          taxa: fim ? Math.round((ok * 100) / fim) : null,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return responderErroConsulta(e);
  }
}
