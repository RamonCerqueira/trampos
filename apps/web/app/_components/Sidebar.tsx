'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LifeBuoy, BookOpen,
  LayoutDashboard,
  Building2, Target,
  Wallet,
  MessageSquare,
  Bell,
  Settings,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useSidebar } from '../_context/SidebarContext';
import { useEffect, useState } from 'react';
import { apiFetch } from '../_lib/api';

const menuItems = [
  { icon: LayoutDashboard, label: 'Painel', href: '/painel' },
  { icon: Building2, label: 'Empresas e diárias', href: '/empresas' },
  { icon: Target, label: 'Missões', href: '/missoes' },
  { icon: Wallet, label: 'Carteira', href: '/carteira' },
  { icon: MessageSquare, label: 'Chat', href: '/chat' },
  { icon: Bell, label: 'Notificações', href: '/notificacoes' },
];

const accountItems = [
  { icon: BookOpen, label: 'Central de ajuda', href: '/ajuda' },
  { icon: LifeBuoy, label: 'Meus chamados', href: '/suporte' },
  { icon: User, label: 'Meu Perfil', href: '/perfil' },
  { icon: Settings, label: 'Configurações', href: '/configuracoes' },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { collapsed, setCollapsed } = useSidebar();
  const [user, setUser] = useState<any>(null);

  const handleLogout = async () => {
    try {
      await apiFetch('/api/autenticacao/logout', { method: 'POST' });
    } catch {
      // prossegue para login mesmo se houver erro de rede
    }
    router.push('/login');
  };

  useEffect(() => {
    apiFetch<any>('/api/usuarios/me').then(setUser).catch(() => {});
  }, []);

  const isAdmin = user?.tipo === 'ADMIN';

  return (
    <aside
      className={clsx(
        'fixed left-4 top-4 z-40 h-[calc(100vh-2rem)] border border-slate-200/80 dark:border-white/[0.07] bg-white/90 dark:bg-[#0D192B]/90 backdrop-blur-xl transition-all duration-300 hidden md:flex flex-col rounded-3xl shadow-xl shadow-slate-900/5 dark:shadow-black/40 inner-glow',
        collapsed ? 'w-[84px]' : 'w-[256px]'
      )}
    >
      {/* Toggle discreto na borda */}
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
        className="absolute -right-3 top-9 h-6 w-6 rounded-full bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-400 hover:text-[#16C784] hover:border-[#16C784]/50 transition-colors shadow-md z-50"
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>

      {/* Marca única e limpa */}
      <div className="flex h-20 items-center px-5 shrink-0 border-b border-slate-100 dark:border-white/[0.06]">
        <Link
          href="/painel"
          className={clsx('flex items-center group', collapsed ? 'mx-auto' : 'gap-3')}
        >
          <div className="h-10 w-10 rounded-xl bg-[#091321] dark:bg-[#101D30] border border-white/10 flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
            <img src="/assets/images/logoSemNome.png" alt="Trampos" className="h-6 w-6 object-contain" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-black text-xl tracking-tight text-slate-900 dark:text-[#F5F8FC] leading-none">
                TRAMPOS<span className="text-[#16C784]">.</span>
              </span>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-[#8290A5] tracking-wider uppercase mt-1 leading-none">
                Missão Cumprida
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Navegação */}
      <div className="flex-1 px-3 py-5 space-y-6 overflow-y-auto no-scrollbar">
        <div>
          {!collapsed && (
            <p className="mb-2.5 px-3 text-[10px] font-bold text-slate-400 dark:text-[#8290A5]/80 uppercase tracking-[0.18em]">
              Menu Principal
            </p>
          )}
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const active = pathname === item.href || (item.href !== '/painel' && pathname?.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={clsx(
                    'flex items-center rounded-xl transition-all duration-200 group',
                    collapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3.5 py-2.5',
                    active
                      ? 'bg-[#16C784] text-[#091321] shadow-[0_8px_20px_rgba(22,199,132,0.28)] font-bold'
                      : 'text-slate-600 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-[#F5F8FC] hover:bg-slate-100/80 dark:hover:bg-white/[0.05] font-medium'
                  )}
                >
                  <item.icon
                    className={clsx(
                      'h-[18px] w-[18px] shrink-0 transition-transform group-hover:scale-105',
                      active ? 'text-[#091321]' : 'text-slate-400 dark:text-[#8290A5] group-hover:text-[#16C784]'
                    )}
                  />
                  {!collapsed && <span className="text-sm tracking-tight">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {isAdmin && (
          <div>
            {!collapsed && (
              <p className="mb-2.5 px-3 text-[10px] font-bold text-amber-500/90 uppercase tracking-[0.18em]">
                Administração
              </p>
            )}
            <nav className="space-y-1">
              <Link
                href="/admin"
                title="Painel Admin"
                className={clsx(
                  'flex items-center rounded-xl transition-all duration-200 group',
                  collapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3.5 py-2.5',
                  pathname === '/admin'
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold'
                    : 'text-slate-600 dark:text-[#8290A5] hover:text-amber-400 hover:bg-amber-500/10 font-medium'
                )}
              >
                <ShieldCheck className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="text-sm tracking-tight">Painel Admin</span>}
              </Link>
              <Link
                href="/admin/kyc"
                title="Gestão de KYC"
                className={clsx(
                  'flex items-center rounded-xl transition-all duration-200 group',
                  collapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3.5 py-2.5',
                  pathname === '/admin/kyc'
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold'
                    : 'text-slate-600 dark:text-[#8290A5] hover:text-amber-400 hover:bg-amber-500/10 font-medium'
                )}
              >
                <ShieldAlert className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="text-sm tracking-tight">Gestão de KYC</span>}
              </Link>
              <Link
                href="/admin/suporte"
                title="Suporte"
                className={clsx(
                  'flex items-center rounded-xl transition-all duration-200 group',
                  collapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3.5 py-2.5',
                  pathname === '/admin/suporte'
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold'
                    : 'text-slate-600 dark:text-[#8290A5] hover:text-amber-400 hover:bg-amber-500/10 font-medium'
                )}
              >
                <LifeBuoy className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="text-sm tracking-tight">Suporte</span>}
              </Link>
            </nav>
          </div>
        )}

        <div>
          {!collapsed && (
            <p className="mb-2.5 px-3 text-[10px] font-bold text-slate-400 dark:text-[#8290A5]/80 uppercase tracking-[0.18em]">
              Conta
            </p>
          )}
          <nav className="space-y-1">
            {accountItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={clsx(
                    'flex items-center rounded-xl transition-all duration-200 group',
                    collapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3.5 py-2.5',
                    active
                      ? 'bg-slate-900 dark:bg-white/[0.1] text-white font-bold'
                      : 'text-slate-600 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-[#F5F8FC] hover:bg-slate-100/80 dark:hover:bg-white/[0.05] font-medium'
                  )}
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="text-sm tracking-tight">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Rodapé com Perfil + Logout */}
      <div className="p-3 border-t border-slate-100 dark:border-white/[0.06]">
        {collapsed ? (
          <button
            type="button"
            onClick={handleLogout}
            title="Sair da conta"
            className="mx-auto h-11 w-11 rounded-xl hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors flex items-center justify-center"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        ) : (
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#101D30] border border-slate-200/60 dark:border-white/[0.06] flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#16C784] font-black text-xs shrink-0">
              {user?.nome?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-[#F5F8FC] truncate">
                {user?.nome || 'Usuário'}
              </p>
              <p className="text-[10px] font-semibold text-slate-400 dark:text-[#8290A5] uppercase tracking-wider truncate">
                {user?.tipo || 'Membro'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair da conta"
              className="h-8 w-8 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-400 transition-colors flex items-center justify-center shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
