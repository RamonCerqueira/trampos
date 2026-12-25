'use client';
import { useEffect, useState, type FormEvent } from 'react';
import {
  LockKeyhole,
  Bell,
  Wallet,
  UserRound,
  LogOut,
  ChevronRight,
  LifeBuoy,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../../_lib/api';

const links = [
  {
    icon: UserRound,
    title: 'Perfil e privacidade',
    desc: 'Apresentação, link público e bloqueios',
    href: '/perfil',
  },
  {
    icon: Bell,
    title: 'Notificações',
    desc: 'Consultar avisos e marcar como lidos',
    href: '/notificacoes',
  },
  {
    icon: Wallet,
    title: 'Carteira',
    desc: 'Saldo, pagamentos e repasses',
    href: '/carteira',
  },
  {
    icon: LifeBuoy,
    title: 'Dados e suporte',
    desc: 'Solicitar cópia dos dados ou encerramento da conta',
    href: '/suporte?novo=1',
  },
];
const card =
  'min-w-0 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101D30]';
function Campo({ label, name }: { label: string; name: string }) {
  const [visible, show] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold mb-2">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          type={visible ? 'text' : 'password'}
          name={name}
          autoComplete={name === 'atual' ? 'current-password' : 'new-password'}
          required
          minLength={name === 'atual' ? 1 : 8}
          className="h-12 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#091321] px-4 pr-12 outline-none focus:border-[#16C784]"
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 px-4 text-slate-500 dark:text-slate-400"
          onClick={() => show(!visible)}
          aria-label={(visible ? 'Ocultar ' : 'Mostrar ') + label.toLowerCase()}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
export default function ConfiguracoesPage() {
  const [user, setUser] = useState<{ nome: string; tipo: string }>(),
    [busy, setBusy] = useState(false),
    [erro, error] = useState(''),
    [ok, success] = useState('');
  useEffect(() => {
    apiFetch<{ nome: string; tipo: string }>('/api/usuarios/me')
      .then(setUser)
      .catch(() =>
        error('Não foi possível carregar a conta. Atualize a página.'),
      );
  }, []);
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form);
    const senhaAtual = data.get('atual'),
      novaSenha = data.get('nova');
    error('');
    success('');
    if (novaSenha !== data.get('confirmar'))
      return error('As senhas não coincidem.');
    if (novaSenha === senhaAtual)
      return error('Escolha uma senha diferente da atual.');
    setBusy(true);
    try {
      await apiFetch('/api/usuarios/seguranca/senha', {
        method: 'PATCH',
        body: JSON.stringify({ senhaAtual, novaSenha }),
      });
      form.reset();
      success('Senha atualizada.');
    } catch (e) {
      error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function sair() {
    setBusy(true);
    try {
      await apiFetch('/api/autenticacao/logout', { method: 'POST' });
      location.replace('/login');
    } catch {
      error('Não foi possível sair. Tente novamente.');
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6 pb-16 text-slate-900 dark:text-[#F5F8FC]">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight">
            Configurações
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 break-words">
            {user
              ? user.nome +
                ' · ' +
                ({
                  CLIENTE: 'Contratante',
                  EXECUTOR: 'Agente',
                  ADMIN: 'Administrador',
                }[user.tipo] || 'Conta')
              : 'Minha conta'}
          </p>
        </div>
        <button
          className="flex items-center gap-2 px-4 h-10 font-bold text-sm rounded-xl border border-red-500/25 text-red-600 dark:text-red-400 hover:bg-red-500/10"
          disabled={busy}
          onClick={sair}
        >
          <LogOut size={16} />
          Sair da conta
        </button>
      </header>
      <div className="grid gap-5 lg:grid-cols-2 items-start">
        <section className={card + ' p-5 md:p-6'}>
          <h2 className="flex gap-2 items-center text-lg font-bold">
            <ShieldCheck className="text-emerald-600 dark:text-[#16C784]" />
            Segurança
          </h2>
          <p className="mt-2 mb-5 text-sm text-slate-500 dark:text-slate-400">
            Use uma senha exclusiva com pelo menos 8 caracteres.
          </p>
          <form className="space-y-4" onSubmit={salvar}>
            <Campo name="atual" label="Senha atual" />
            <Campo name="nova" label="Nova senha" />
            <Campo name="confirmar" label="Confirmar nova senha" />
            {erro && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-400"
              >
                {erro}
              </p>
            )}
            {ok && (
              <p
                role="status"
                className="text-sm text-emerald-600 dark:text-[#16C784]"
              >
                {ok}
              </p>
            )}
            <button
              disabled={busy}
              className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-[#16C784] text-[#091321] font-bold text-sm hover:bg-[#19d98f] disabled:opacity-60"
            >
              <LockKeyhole size={16} />
              Atualizar senha
            </button>
          </form>
        </section>
        <section className={card + ' p-5 md:p-6'}>
          <h2 className="text-lg font-bold mb-2">Minha conta</h2>
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {links.map(({ icon: Icon, title, desc, href }) => (
              <a
                key={href}
                href={href}
                className="flex items-center gap-3 py-5 group"
              >
                <span className="grid place-items-center rounded-xl bg-[#16C784]/10 text-emerald-700 dark:text-[#16C784] size-10 shrink-0">
                  <Icon size={19} />
                </span>
                <div className="flex-1">
                  <h3 className="text-sm font-bold group-hover:underline">
                    {title}
                  </h3>
                  <p className="text-sm mt-1 text-slate-500 dark:text-slate-400">
                    {desc}
                  </p>
                </div>
                <ChevronRight size={17} className="text-slate-400 shrink-0" />
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
