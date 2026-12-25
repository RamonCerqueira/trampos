import { headers } from 'next/headers';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import Publico from './Publico';
export type Params = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pagina?: string }>;
};
const carregar = cache(async (id: string, pagina: string, tipo: string) => {
  if (!/^[a-z0-9-]{3,36}$/i.test(id)) notFound();
  const r = await fetch(
    (process.env.PERFIL_API_INTERNA || 'http://127.0.0.1:3815') +
      '/api/usuarios/' +
      id +
      '/publico?pagina=' +
      encodeURIComponent(pagina),
    {
      cache: 'no-store',
      headers: { 'x-real-ip': (await headers()).get('x-real-ip') || 'interno' },
    },
  );
  if (r.status === 404) notFound();
  if (!r.ok) throw Error('Perfil indisponível');
  const p = await r.json(),
    agente = p.tipo === 'EXECUTOR';
  if (tipo && (tipo !== p.tipo || p.apelido !== id)) notFound();
  const base = 'https://trampos.genioplay.com.br';
  const url =
    base +
    (p.apelido
      ? (agente ? '/agente/' : '/contratante/') + p.apelido
      : '/perfil/' + p.id);
  const title =
    p.nome + ' · ' + (agente ? 'Agente' : 'Contratante') + ' no Trampos';
  const description = [
    p.cidade,
    p.especialidades,
    p.reputacao ? p.reputacao.toFixed(1).replace('.', ',') + ' de 5 estrelas' : '',
    p.stats.missoesConcluidas === 1 ? '1 missão concluída' : p.stats.missoesConcluidas + ' missões concluídas',
  ]
    .filter(Boolean)
    .join(' · ');
  const image =
    p.bannerUrl ||
    p.fotoUrl ||
    (p.portfolio.length
      ? '/api/usuarios/' + p.id + '/publico?trabalho=' + p.portfolio[0].id
      : '/assets/images/logoSemNome.png');
  return {
    p,
    url,
    meta: {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, url, images: [base + image] },
    },
  };
});
export async function dados(x: Params, tipo: string) {
  return carregar(
    (await x.params).id,
    (await x.searchParams).pagina || '1',
    tipo,
  );
}
export async function renderizar(x: Params, tipo: string) {
  const { p, url } = await dados(x, tipo);
  return <Publico key={p.id} perfil={p} url={url} />;
}
