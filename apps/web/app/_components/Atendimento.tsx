'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '../_lib/api';
import { LifeBuoy, ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
type Ticket = {
  numero: number;
  autorId: string;
  autor?: { nome: string; tipo: string };
  assunto: string;
  categoria: string;
  estado: string;
  referencia: string;
  atualizadoEm: string;
  mensagens: { id: number; texto: string; criadoEm: string; equipe: boolean }[];
};
const categorias = [
  'Conta',
  'Missões',
  'GPS',
  'Pagamentos',
  'Verificação',
  'Denúncia',
  'Outro',
];
const data = (s: string) =>
  new Date(s).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
const campo =
  'block w-full bg-transparent rounded-xl border border-slate-400/50 px-3 py-3 mt-1 text-base';
const acao =
  'inline-flex gap-2 items-center justify-center rounded-xl bg-emerald-400 text-slate-950 font-bold px-4 py-3 text-sm disabled:opacity-50';
const caixa =
  'rounded-2xl bg-white dark:bg-[#101d30] border border-slate-300/30 p-5 space-y-4 shadow-sm';
export default function Atendimento({ equipe = false }: { equipe?: boolean }) {
  const url = '/api/suporte?equipe=' + (equipe ? '1' : '0');
  const estados: Record<string, string> = {
    ABERTO: 'Aberto',
    EM_ATENDIMENTO: 'Em atendimento',
    AGUARDANDO_USUARIO: equipe ? 'Aguardando usuário' : 'Aguardando você',
    RESOLVIDO: 'Resolvido',
  };
  const [n, setN] = useState(0),
    [novo, criar] = useState(false),
    [lista, setLista] = useState<Ticket[]>([]),
    [ticket, setTicket] = useState<Ticket>(),
    [total, setTotal] = useState(0),
    [pagina, paginar] = useState(1);
  const [categoria, cat] = useState('Conta'),
    [assunto, titulo] = useState(''),
    [ref, referencia] = useState(''),
    [texto, escrever] = useState(''),
    [q, buscar] = useState(''),
    [estado, filtrar] = useState('');
  const [erro, falha] = useState(''),
    [ocupado, salvar] = useState(false),
    [carga, carregando] = useState(true),
    [versao, reler] = useState(0);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (!equipe && p.has('novo')) {
      criar(true);
      const valor = p.get('categoria') || '';
      if (categorias.includes(valor)) cat(valor);
      referencia((p.get('ref') || '').slice(0, 120));
      if (valor === 'Denúncia') titulo('Denúncia de perfil');
    }
    if (/^\d{1,9}$/.test(p.get('numero') || '')) setN(Number(p.get('numero')));
  }, [equipe]);
  function navegar(id = 0, form = false) {
    setN(id);
    criar(form);
    escrever('');
    falha('');
    setTicket(undefined);
    history.replaceState(
      null,
      '',
      location.pathname + (id ? '?numero=' + id : form ? '?novo=1' : ''),
    );
    reler((v) => v + 1);
  }
  useEffect(() => {
    if (novo) return;
    let vivo = true;
    async function carregar() {
      try {
        if (n) {
          const res = await apiFetch<Ticket>(url + '&numero=' + n);
          if (vivo) setTicket(res);
        } else {
          const res = await apiFetch<{ itens: Ticket[]; total: number }>(
            url +
              '&page=' +
              pagina +
              '&q=' +
              encodeURIComponent(q) +
              '&estado=' +
              estado,
          );
          if (vivo) {
            setLista(res.itens);
            setTotal(res.total);
          }
        }
      } catch (e) {
        if (vivo) falha((e as Error).message);
      } finally {
        if (vivo) carregando(false);
      }
    }
    carregando(true);
    const t = setTimeout(carregar, 200);
    const h = setInterval(() => {
      if (!document.hidden) void carregar();
    }, 30000);
    return () => {
      vivo = false;
      clearTimeout(t);
      clearInterval(h);
    };
  }, [n, novo, versao, pagina, q, estado, url]);
  async function enviar(status?: string) {
    if (ocupado) return;
    salvar(true);
    falha('');
    try {
      const dados = novo
        ? { assunto, categoria, referencia: ref, texto }
        : { numero: n, estado: status, texto: status ? undefined : texto };
      const r = await apiFetch<Ticket>(url, {
        method: novo ? 'POST' : 'PATCH',
        body: JSON.stringify(dados),
      });
      if (novo) {
        titulo('');
        referencia('');
        cat('Conta');
      }
      navegar(r.numero);
    } catch (e) {
      falha((e as Error).message);
    } finally {
      salvar(false);
    }
  }
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex items-center gap-4 justify-between flex-wrap">
        <div>
          <a
            href="/ajuda"
            className="inline-flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300 font-bold"
          >
            <LifeBuoy size={18} /> Manual e soluções
          </a>
          <h1 className="text-3xl font-black mt-2">
            {equipe
              ? 'Fila de suporte'
              : novo
                ? 'Abrir chamado'
                : 'Meus chamados'}
          </h1>
        </div>
        {n || novo ? (
          <button className={acao} onClick={() => navegar()}>
            <ArrowLeft size={16} />
            Voltar à lista
          </button>
        ) : !equipe ? (
          <button className={acao} onClick={() => navegar(0, true)}>
            + Abrir chamado
          </button>
        ) : (
          <a href="/admin">Voltar ao admin</a>
        )}
      </div>
      {erro && (
        <p role="alert" className="bg-red-50 text-red-800 p-3 rounded-xl">
          {erro}
        </p>
      )}
      {!novo && !n && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              aria-label="Buscar chamados"
              className={campo + ' flex-1 min-w-44'}
              placeholder="Protocolo, assunto ou referência"
              value={q}
              onChange={(e) => {
                buscar(e.target.value);
                paginar(1);
              }}
            />
            <select
              aria-label="Status"
              className="rounded-xl p-3 bg-white dark:bg-slate-800"
              value={estado}
              onChange={(e) => {
                filtrar(e.target.value);
                paginar(1);
              }}
            >
              <option value="">Todos os estados</option>
              {Object.entries(estados).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
            <button
              aria-label="Atualizar"
              onClick={() => {
                falha('');
                reler((v) => v + 1);
              }}
            >
              <RefreshCw size={19} />
            </button>
          </div>
          <div className={caixa}>
            <p className="text-xs opacity-70">
              {carga ? 'Consultando…' : total + ' chamado(s)'} · Atualização a
              cada 30 segundos
            </p>
            {!carga && !lista.length && !erro && (
              <p>Nenhum chamado encontrado.</p>
            )}
            {lista.map((t) => (
              <button
                key={t.numero}
                onClick={() => navegar(t.numero)}
                className="w-full flex items-center text-left gap-3 justify-between border-t border-slate-400/20 pt-4"
              >
                <span className="min-w-0">
                  <span className="text-xs opacity-70">
                    #{t.numero} · {t.categoria} · {data(t.atualizadoEm)}
                  </span>
                  <strong className="block break-words">{t.assunto}</strong>
                </span>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {estados[t.estado]}
                </span>
                <ArrowRight className="shrink-0" size={16} />
              </button>
            ))}
          </div>
          {total > 20 && (
            <div className="flex justify-between">
              <button
                disabled={pagina <= 1}
                onClick={() => paginar(pagina - 1)}
              >
                Anterior
              </button>
              {pagina} / {Math.ceil(total / 20)}
              <button
                disabled={pagina * 20 >= total}
                onClick={() => paginar(pagina + 1)}
              >
                Próxima
              </button>
            </div>
          )}
        </>
      )}
      {n > 0 && ticket?.numero === n && (
        <section className={caixa}>
          <div className="text-sm text-emerald-700 dark:text-emerald-300 font-semibold">
            Protocolo #{n} · {ticket.categoria} · {estados[ticket.estado]}
          </div>
          <h2 className="text-xl font-bold break-words">{ticket.assunto}</h2>
          {ticket.autor && (
            <p className="text-sm break-all">
              {ticket.autor.nome} · {ticket.autor.tipo} · {ticket.autorId}
            </p>
          )}
          {ticket.referencia && (
            <p className="break-all text-sm">
              Referência · {ticket.referencia}
            </p>
          )}
          {ticket.mensagens.map((m) => (
            <div
              key={m.id}
              className={
                'p-4 rounded-xl ' +
                (m.equipe ? 'bg-emerald-500/10' : 'bg-slate-400/10')
              }
            >
              <strong className="text-xs">
                {m.equipe ? 'Equipe Trampos' : equipe ? 'Solicitante' : 'Você'}{' '}
                · {data(m.criadoEm)}
              </strong>
              <p className="mt-2 break-words whitespace-pre-wrap">{m.texto}</p>
            </div>
          ))}
          <div className="flex gap-5 flex-wrap text-sm font-semibold">
            {ticket.estado === 'RESOLVIDO' ? (
              <button disabled={ocupado} onClick={() => enviar('ABERTO')}>
                Reabrir chamado
              </button>
            ) : (
              <>
                {equipe && ticket.estado !== 'EM_ATENDIMENTO' && (
                  <button
                    disabled={ocupado || !!texto}
                    onClick={() => enviar('EM_ATENDIMENTO')}
                  >
                    Iniciar atendimento
                  </button>
                )}
                <button
                  disabled={ocupado || !!texto}
                  onClick={() => enviar('RESOLVIDO')}
                >
                  Marcar como resolvido
                </button>
              </>
            )}
          </div>
        </section>
      )}
      {(novo || (ticket?.numero === n && ticket?.estado !== 'RESOLVIDO')) && (
        <form
          className={caixa}
          onSubmit={(e) => {
            e.preventDefault();
            void enviar();
          }}
        >
          {novo && (
            <>
              <label className="block">
                Categoria
                <select
                  className={campo}
                  value={categoria}
                  onChange={(e) => cat(e.target.value)}
                >
                  {categorias.map((c) => (
                    <option className="text-slate-900" key={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                Assunto
                <input
                  className={campo}
                  required
                  minLength={5}
                  maxLength={120}
                  value={assunto}
                  onChange={(e) => titulo(e.target.value)}
                />
              </label>
              <label className="block">
                Referência da missão, cobrança ou perfil (opcional)
                <input
                  className={campo}
                  maxLength={120}
                  value={ref}
                  onChange={(e) => referencia(e.target.value)}
                />
              </label>
            </>
          )}
          <label className="block">
            {novo ? 'O que aconteceu?' : 'Resposta'}
            <textarea
              className={campo}
              required
              rows={5}
              minLength={novo ? 10 : 1}
              maxLength={4000}
              value={texto}
              onChange={(e) => escrever(e.target.value)}
              placeholder={
                novo
                  ? 'Conte o que tentou fazer, quando aconteceu e a mensagem exibida.'
                  : 'Escreva uma mensagem…'
              }
            />
          </label>
          <p className="text-sm opacity-80">
            Não envie senhas, documentos, códigos ou dados bancários. Um chamado
            não abre uma disputa de missão.
          </p>
          <button
            disabled={ocupado || texto.trim().length < (novo ? 10 : 1)}
            className={acao}
          >
            {ocupado
              ? 'Enviando…'
              : novo
                ? 'Enviar chamado'
                : 'Enviar resposta'}
          </button>
        </form>
      )}
    </div>
  );
}
