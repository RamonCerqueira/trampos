'use client';
import { use, useState, useEffect } from 'react';
import { apiFetch } from '../../../_lib/api';
import { BadgeCheck, MapPin, Star, Share2 } from 'lucide-react';
export default function Publico({ perfil, url }: { perfil: any; url: string }) {
  const id = perfil.id;
  const [cliente, setCliente] = useState(false),
    [favorito, salvo] = useState(false),
    [aviso, mensagem] = useState(''),
    [eu, identificar] = useState(''),
    [bloqueado, bloquear] = useState(false);
  useEffect(() => {
    apiFetch<any>('/api/usuarios/visibilidade')
      .then((r) => {
        identificar(r.usuarioId);
        setCliente(r.tipo === 'CLIENTE');
        if (r.tipo === 'CLIENTE')
          apiFetch<any[]>('/api/usuarios/favoritos')
            .then((l) => salvo(l.some((a) => a.id === id)))
            .catch(() => {});
        bloquear(r.bloqueados.includes(id));
      })
      .catch(() => {});
  }, [id]);
  async function compartilhar() {
    try {
      await navigator.clipboard.writeText(url);
      mensagem('Link copiado.');
    } catch {
      mensagem(url);
    }
  }
  async function mudar() {
    if (!eu) {
      location.href = '/login?voltar=' + encodeURIComponent(location.pathname);
      return;
    }
    if (
      !bloqueado &&
      !confirm(
        'Impedir novas mensagens e novos aceites entre estas contas? Missões em andamento continuam ativas.',
      )
    )
      return;
    try {
      await apiFetch('/api/usuarios/visibilidade', {
        method: 'PATCH',
        body: JSON.stringify({ alvoId: id, bloquear: !bloqueado }),
      });
      bloquear(!bloqueado);
      mensagem(bloqueado ? 'Contato desbloqueado.' : 'Contato bloqueado.');
    } catch (e) {
      mensagem((e as Error).message);
    }
  }
  const agente = perfil.tipo === 'EXECUTOR',
    s = perfil.stats;
  const local = [perfil.cidade, perfil.estado].filter(Boolean).join(' · ');
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 pb-16">
      <nav className="mx-auto max-w-4xl px-5 py-5 flex justify-between">
        <a href="/" className="font-black text-xl">
          Trampos<span className="text-emerald-600">.</span>
        </a>
        <a href="/ajuda">Central de ajuda</a>
      </nav>
      <div className="max-w-4xl mx-auto px-4 space-y-5">
        <section className="bg-white rounded-3xl overflow-hidden shadow-sm">
          <div className="h-40 md:h-56 bg-gradient-to-r from-slate-950 via-sky-950 to-emerald-600">
            {perfil.bannerUrl && (
              <img
                className="w-full h-full object-cover"
                src={perfil.bannerUrl}
                alt=""
              />
            )}
          </div>
          <div className="px-6 pb-6 space-y-4">
            <div className="flex justify-between items-end gap-3">
              <div className="-mt-12 size-24 rounded-3xl bg-emerald-100 border-4 border-white grid place-items-center text-3xl font-black overflow-hidden">
                {perfil.fotoUrl ? (
                  <img
                    className="object-cover size-full"
                    alt=""
                    src={perfil.fotoUrl}
                  />
                ) : (
                  perfil.nome[0]
                )}
              </div>
              <button
                className="flex items-center gap-2 text-sm font-bold text-emerald-800"
                onClick={compartilhar}
              >
                <Share2 size={17} />
                Copiar link
              </button>
            </div>
            <div>
              <p className="text-xs tracking-widest uppercase text-emerald-800 font-bold">
                {agente ? 'Agente' : 'Contratante'} · Nível {perfil.nivel}
              </p>
              <h1 className="font-black text-3xl break-words">{perfil.nome}</h1>
              <div className="flex gap-4 flex-wrap mt-2 text-sm text-slate-600">
                {perfil.verificado && (
                  <span className="text-emerald-700 inline-flex gap-1">
                    <BadgeCheck size={18} />
                    Identidade verificada
                  </span>
                )}
                {local && (
                  <span className="inline-flex gap-1">
                    <MapPin size={17} />
                    {local}
                  </span>
                )}
                Desde{' '}
                {new Date(perfil.criadoEm).toLocaleDateString('pt-BR', {
                  month: 'long',
                  year: 'numeric',
                })}
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-sm font-bold">
              {agente ? (
                <span className="rounded-lg bg-slate-100 p-2">
                  {perfil.disponivel
                    ? 'Disponível para propostas'
                    : 'Indisponível para novas propostas'}
                </span>
              ) : (
                <span>Histórico de contratações</span>
              )}
              <a
                className="p-2 text-emerald-800 underline"
                href={
                  'https://wa.me/?text=' +
                  encodeURIComponent(perfil.nome + ' · ' + url)
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Compartilhar no WhatsApp
              </a>
              {agente && cliente && !bloqueado && (
                <button
                  className="p-2"
                  onClick={async () => {
                    try {
                      await apiFetch('/api/usuarios/favoritos', {
                        method: 'PATCH',
                        body: JSON.stringify({
                          agenteId: id,
                          salvar: !favorito,
                        }),
                      });
                      salvo(!favorito);
                      mensagem(
                        favorito
                          ? 'Removido dos favoritos.'
                          : 'Salvo em Meu perfil.',
                      );
                    } catch (e) {
                      mensagem((e as Error).message);
                    }
                  }}
                >
                  {favorito ? '♥ Remover dos favoritos' : '♡ Favoritar agente'}
                </button>
              )}
            </div>
            <p className="break-words whitespace-pre-wrap">{perfil.bio}</p>
            <div className="flex flex-wrap gap-2">
              {perfil.especialidades
                .split(',')
                .filter((x: string) => x.trim())
                .map((x: string, i: number) => (
                  <span
                    className="rounded-xl bg-emerald-50 text-emerald-900 px-3 py-2 text-sm break-all"
                    key={i}
                  >
                    {x.trim()}
                  </span>
                ))}
              {s.missoesConcluidas >= 10 && (
                <span className="rounded-xl bg-amber-100 px-3 py-2">
                  10+ missões concluídas
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                [
                  perfil.reputacao == null
                    ? 'Sem avaliações'
                    : perfil.reputacao.toFixed(1) + ' / 5',
                  'Reputação',
                ],
                [s.total, agente ? 'Atribuídas' : 'Publicadas'],
                [s.missoesConcluidas, 'Concluídas'],
                [s.taxa == null ? '—' : s.taxa + '%', 'Conclusão'],
              ].map(([valor, label]) => (
                <div className="bg-slate-50 rounded-xl p-3" key={label}>
                  <b className="text-lg">{valor}</b>
                  <p className="text-sm text-slate-600">{label}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              A taxa compara as missões concluídas com o total de concluídas e
              canceladas.
            </p>
            <div className="flex gap-4 flex-wrap items-center text-sm font-semibold">
              {eu === id ? (
                <a href="/perfil">Editar meu perfil</a>
              ) : (
                <>
                  {agente &&
                    perfil.disponivel &&
                    (!eu || cliente) &&
                    !bloqueado && (
                      <a
                        className="bg-emerald-400 px-4 py-3 rounded-xl"
                        href={'/missoes/criar?agente=' + id}
                      >
                        Enviar proposta exclusiva
                      </a>
                    )}
                  <a href={'/suporte?novo=1&categoria=Denúncia&ref=' + id}>
                    Denunciar
                  </a>
                  <button onClick={mudar}>
                    {bloqueado ? 'Desbloquear' : 'Bloquear'}
                  </button>
                </>
              )}
            </div>
            <p role="status" className="text-sm break-all">
              {aviso}
            </p>
          </div>
        </section>
        <section className="bg-white rounded-3xl p-6 space-y-4">
          {agente && perfil.portfolio.length > 0 && (
            <>
              <h2 className="font-bold text-xl">Trabalhos realizados</h2>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                {perfil.portfolio.map((f: any) => {
                  const src =
                    '/api/usuarios/' + id + '/publico?trabalho=' + f.id;
                  return (
                    <a
                      key={f.id}
                      href={src}
                      target="_blank"
                      rel="noopener"
                      className="break-words text-sm"
                    >
                      <img
                        className="aspect-[4/3] w-full rounded-xl object-cover mb-2"
                        loading="lazy"
                        alt={f.legenda}
                        src={src}
                      />
                      {f.legenda}
                    </a>
                  );
                })}
              </div>
            </>
          )}
          {agente && perfil.diarias?.total > 0 && (
            <section className="rounded-xl p-4 bg-slate-50">
              <h2 className="font-bold text-xl">Diárias em empresas</h2>
              <p>
                {perfil.diarias.total} concluídas ·{' '}
                {perfil.diarias.avaliacoes
                  ? perfil.diarias.media.toFixed(1) +
                    ' ★ em ' +
                    perfil.diarias.avaliacoes +
                    ' avaliações de contratantes'
                  : 'Sem avaliações de contratantes'}
              </p>
            </section>
          )}
          <h2 id="avaliacoes" className="font-bold text-xl">
            Avaliações recebidas ({s.totalAvaliacoes})
          </h2>
          {!s.totalAvaliacoes && (
            <p>Este perfil ainda não recebeu avaliações.</p>
          )}
          {s.totalAvaliacoes > 0 &&
            [5, 4, 3, 2, 1].map((n) => {
              const qtd =
                perfil.distribuicao.find((v: any) => v.nota === n)?._count || 0;
              return (
                <div key={n} className="flex gap-3 items-center text-sm">
                  {n} ★
                  <progress
                    className="flex-1 min-w-0 accent-emerald-600"
                    max={s.totalAvaliacoes}
                    value={qtd}
                  />
                  {qtd}
                </div>
              );
            })}
          {perfil.paginas > 1 && (
            <nav className="flex gap-3 flex-wrap">
              {perfil.pagina > 1 && (
                <a href={'?pagina=' + (perfil.pagina - 1) + '#avaliacoes'}>
                  ← Anterior
                </a>
              )}
              Página {perfil.pagina} de {perfil.paginas}
              {perfil.pagina < perfil.paginas && (
                <a href={'?pagina=' + (perfil.pagina + 1) + '#avaliacoes'}>
                  Próxima →
                </a>
              )}
            </nav>
          )}
          {perfil.avaliacoes.map((a: any) => (
            <article className="border-t pt-4" key={a.id}>
              <p className="flex gap-2 items-center text-sm">
                <Star className="text-amber-500 fill-current" size={17} />
                {a.nota} / 5 ·{' '}
                {new Date(a.criadoEm).toLocaleDateString('pt-BR')}
              </p>
              <p className="break-words mt-2">{a.comentario}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
