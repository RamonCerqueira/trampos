'use client';
import { useState, useEffect } from 'react';
import {
  Building2, ArrowRight,
  Search,
  BookOpen,
  ChevronDown,
  LifeBuoy,
  Wallet,
  MapPin,
  UserRound,
  ClipboardList,
  Printer,
} from 'lucide-react';
import { guias } from './guias';

const categorias = [...new Set(guias.map((g) => g[0]))];
const icones = [Building2, BookOpen, ClipboardList, MapPin, Wallet, UserRound, LifeBuoy];
const normal = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export default function Ajuda() {
  const [busca, buscar] = useState('');
  const [grupo, selecionar] = useState('');
  const [aberto, abrir] = useState(-1);
  const [manual, expandir] = useState(false);
  useEffect(() => {
    const imprimir = () => expandir(true);
    window.addEventListener('beforeprint', imprimir);
    return () => window.removeEventListener('beforeprint', imprimir);
  }, []);
  const achados = guias.filter(
    (g) =>
      (!grupo || grupo === g[0]) &&
      normal(busca)
        .trim()
        .split(/\s+/)
        .every((w) => normal(g.join(' ')).includes(w)),
  );
  function mudar(s: string) {
    selecionar(s);
    buscar('');
    abrir(-1);
    expandir(false);
  }
  return (
    <main className="min-h-screen bg-[#f3f7fa] text-slate-900 pb-20">
      <header className="bg-[#091727] text-white">
        <nav className="max-w-6xl mx-auto flex justify-between items-center gap-4 py-5 px-5 text-sm">
          <a href="/" className="font-black text-xl tracking-tight">
            Trampos<span className="text-emerald-400">.</span>
          </a>
          <div className="flex gap-4 items-center font-semibold print:hidden">
            <a href="/suporte">Meus chamados</a>
            <a className="hidden sm:block text-emerald-300" href="/painel">
              Meu painel →
            </a>
          </div>
        </nav>
        <div className="max-w-6xl mx-auto px-5 pt-9 pb-16 relative">
          <p className="text-xs uppercase tracking-[.2em] font-bold text-emerald-300">
            Central de ajuda
          </p>
          <h1 className="font-black text-4xl md:text-5xl tracking-tight mt-3 mb-6">
            Como podemos ajudar?
          </h1>
          <label className="flex gap-3 bg-white rounded-2xl p-4 text-slate-800 max-w-2xl print:hidden">
            <Search className="text-emerald-700 shrink-0" />
            <input
              aria-label="Buscar no manual"
              type="search"
              value={busca}
              onChange={(e) => {
                buscar(e.target.value);
                selecionar('');
                abrir(-1);
                expandir(false);
              }}
              placeholder="Busque por PIX, GPS, repasse, perfil…"
              className="flex-1 min-w-0 bg-transparent outline-none"
            />
          </label>
          <div className="mt-4 text-sm flex gap-3 flex-wrap items-center print:hidden">
            Mais buscados{' '}
            {['PIX', 'check-in', 'conta bancária', 'disputa'].map((q) => (
              <button
                key={q}
                className="underline underline-offset-4 text-emerald-200"
                onClick={() => {
                  mudar('');
                  buscar(q);
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="max-w-6xl mx-auto px-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 -mt-7 print:hidden">
          {categorias.map((c, i) => {
            const Icon = icones[i] || BookOpen;
            return (
              <button
                key={c}
                aria-pressed={grupo === c}
                onClick={() => mudar(grupo === c ? '' : c)}
                className={
                  'rounded-2xl shadow-sm border text-left p-4 transition hover:border-emerald-600 ' +
                  (grupo === c
                    ? 'bg-emerald-100 border-emerald-600'
                    : 'bg-white border-slate-200')
                }
              >
                <Icon className="text-emerald-700 mb-3" />
                <strong className="block text-sm">{c}</strong>
                <span className="text-xs text-slate-500">
                  {guias.filter((g) => g[0] === c).length} artigos
                </span>
              </button>
            );
          })}
        </div>
        <div className="grid lg:grid-cols-[1fr_298px] gap-7 mt-10 print:block">
          <section>
            <div className="flex justify-between items-center flex-wrap gap-3 mb-5">
              <h2 className="text-2xl font-bold tracking-tight">
                {grupo || (busca ? 'Resultados da busca' : 'Manual do usuário')}
              </h2>
              <div className="flex gap-3 text-sm text-emerald-800 font-semibold print:hidden">
                <button
                  onClick={() => {
                    abrir(-1);
                    expandir(!manual);
                  }}
                >
                  {manual ? 'Recolher' : 'Expandir respostas'}
                </button>
                <button
                  className="flex gap-1 items-center"
                  onClick={() => {
                    mudar('');
                    expandir(true);
                    setTimeout(() => window.print(), 200);
                  }}
                >
                  <Printer size={16} /> Imprimir manual
                </button>
              </div>
            </div>
            {(grupo || busca) && (
              <button
                onClick={() => mudar('')}
                className="mb-4 text-sm underline print:hidden"
              >
                {achados.length} resultado(s) · Limpar filtros
              </button>
            )}
            {!achados.length && (
              <p className="p-6 bg-white rounded-xl">
                Tente uma palavra mais curta ou abra um chamado com a equipe.
              </p>
            )}
            <div className="bg-white rounded-2xl divide-y divide-slate-200 shadow-sm print:shadow-none">
              {achados.map((g) => {
                const i = guias.indexOf(g),
                  ativo = manual || aberto === i;
                return (
                  <article key={i} className="px-5 py-5 break-inside-avoid">
                    <button
                      aria-expanded={ativo}
                      onClick={() => {
                        expandir(false);
                        abrir(ativo ? -1 : i);
                      }}
                      className="flex gap-3 items-center w-full justify-between text-left font-bold"
                    >
                      <span>
                        <span className="block text-xs text-emerald-700 font-medium mb-1">
                          {g[0]}
                        </span>
                        {g[1]}
                      </span>
                      <ChevronDown
                        className={
                          'shrink-0 text-slate-500 print:hidden ' +
                          (ativo ? 'rotate-180' : '')
                        }
                      />
                    </button>
                    <div
                      className={
                        (ativo ? 'block' : 'hidden') +
                        ' print:block mt-4 space-y-3 leading-relaxed text-slate-600 text-[15px]'
                      }
                    >
                      <p>{g[2]}</p>
                      <p>{g[3]}</p>
                      <a
                        href={g[4]}
                        className="inline-flex items-center gap-2 font-semibold text-emerald-800 print:hidden"
                      >
                        {g[5]} <ArrowRight size={16} />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          <aside className="space-y-5 print:hidden">
            <div className="rounded-2xl bg-[#10243a] text-white p-6">
              <LifeBuoy className="text-emerald-300 mb-6" size={32} />
              <h2 className="font-bold text-xl">Fale com o suporte</h2>
              <p className="text-sm text-slate-300 mt-3 mb-5 leading-relaxed">
                Entre na sua conta para enviar uma dúvida, relatar um erro ou
                consultar uma resposta.
              </p>
              <a
                href="/suporte?novo=1"
                className="block text-center bg-emerald-400 text-slate-950 font-bold p-3 rounded-xl"
              >
                Abrir chamado
              </a>
              <a href="/suporte" className="block text-center mt-4 text-sm">
                Acompanhar por protocolo →
              </a>
            </div>
            <div className="rounded-2xl bg-amber-50 text-amber-950 p-5 border border-amber-200">
              <strong>Proteja sua conta</strong>
              <p className="text-sm mt-2 leading-relaxed">
                A equipe nunca pede senhas, códigos de acesso ou pagamentos pelo
                chat. Envie documentos somente na tela de verificação.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
