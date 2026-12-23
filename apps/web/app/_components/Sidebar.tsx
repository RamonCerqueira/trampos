'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Target, 
  Wallet, 
  MessageSquare, 
  Bell, 
  Settings, 
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Zap
} from 'lucide-react';
import { clsx } from 'clsx';
import { useSidebar } from '../_context/SidebarContext';
import { useEffect, useState } from 'react';
import { apiFetch } from '../_lib/api';

const menuItems = [
  { icon: LayoutDashboard, label: 'Painel', href: '/painel' },
  { icon: Target, label: 'Missões', href: '/missoes' },
  { icon: Wallet, label: 'Carteira', href: '/carteira' },
  { icon: MessageSquare, label: 'Chat', href: '/chat' },
  { icon: Bell, label: 'Notificações', href: '/notificacoes' },
];

const secondaryItems = [
  { icon: User, label: 'Meu Perfil', href: '/perfil' },
  { icon: Settings, label: 'Configurações', href: '/configuracoes' },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { collapsed, setCollapsed } = useSidebar();

  const handleLogout = async () => {
    try {
      await apiFetch('/api/autenticacao/logout', { method: 'POST' });
    } catch {
      // prossegue para login mesmo se houver erro de rede
    }
    router.push('/login');
  };
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    apiFetch<any>('/api/usuarios/me').then(setUser).catch(() => {});
  }, []);

  const isAdmin = user?.tipo === 'ADMIN';

  return (
    <aside 
      className={clsx(
        "fixed left-6 top-6 z-40 h-[calc(100vh-3rem)] border border-zinc-200/50 dark:border-zinc-800 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl transition-all duration-500 hidden md:flex flex-col rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] dark:shadow-black/40 inner-glow",
        collapsed ? "w-24" : "w-72"
      )}
    >
      {/* Mini Toggle Trigger - Super Discreto */}
      <button 
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-12 h-6 w-6 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-emerald-500 transition-all shadow-md z-50 group/toggle"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>

      {/* Logo Section */}
      <div className="flex h-24 items-center justify-between px-8 shrink-0 border-b border-zinc-100 dark:border-white/5">
        {!collapsed && (
          <Link href="/painel" className="flex items-center gap-3 group">
            <div className="h-11 w-11 rounded-2xl bg-white dark:bg-zinc-900 flex items-center justify-center shadow-2xl shadow-zinc-200/50 dark:shadow-black/20 group-hover:rotate-12 transition-transform duration-500 overflow-hidden border border-zinc-100 dark:border-zinc-800">
              <img src="/assets/images/logoSemNome.png" alt="Logo" className="h-7 w-7 object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-2xl text-zinc-900 dark:text-white leading-none tracking-tighter">Trampos</span>
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] leading-none mt-1">SaaS Elite</span>
            </div>
          </Link>
        )}
        {collapsed && (
          <div className="h-12 w-12 mx-auto rounded-2xl bg-white dark:bg-zinc-900 flex items-center justify-center shadow-lg border border-zinc-100 dark:border-zinc-800">
            <img src="/assets/images/logoSemNome.png" alt="Logo" className="h-7 w-7 object-contain" />
          </div>
        )}
      </div>

      {/* Brand HUD Area */}
      <div className={clsx(
        "p-8 flex items-center mb-4 relative",
        collapsed ? "justify-center" : "gap-4"
      )}>
        <div className="h-12 w-12 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-emerald-500/20 shrink-0">
          <Zap className="h-6 w-6 text-zinc-950 fill-zinc-950" />
        </div>
        {!collapsed && (
          <div className="animate-in fade-in slide-in-from-left-4 duration-500">
            <h2 className="text-xl font-black tracking-tighter uppercase leading-none text-zinc-900 dark:text-white">Missão</h2>
            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em] leading-none mt-1">Cumprida</p>
          </div>
        )}
      </div>

      {/* Navigation HUD */}
      <div className="flex-1 px-4 space-y-10 overflow-y-auto no-scrollbar">
        <div>
          <p className={clsx(
            "mb-6 px-4 text-[10px] font-black text-zinc-500 dark:text-zinc-500 uppercase tracking-[0.25em] transition-opacity duration-300",
            collapsed ? "opacity-0 h-0" : "opacity-100"
          )}>
            Main Menu
          </p>
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={clsx(
                    "flex items-center rounded-2xl transition-all duration-300 group relative",
                    collapsed ? "justify-center h-14 w-14 mx-auto" : "gap-4 px-5 py-3.5",
                    active 
                      ? "bg-emerald-500 text-zinc-950 shadow-2xl shadow-emerald-500/20" 
                      : "text-zinc-500 hover:text-emerald-500 hover:bg-zinc-50 dark:hover:bg-white/5"
                  )}
                >
                  <item.icon className={clsx(
                    "h-5 w-5 shrink-0 transition-transform group-hover:scale-110",
                    active ? "text-zinc-950" : "text-zinc-500 group-hover:text-emerald-500"
                  )} />
                  {!collapsed && <span className="text-sm font-bold tracking-tight">{item.label}</span>}
                  {active && !collapsed && (
                    <div className="ml-auto h-1.5 w-1.5 rounded-full bg-zinc-950 animate-pulse"></div>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {isAdmin && (
          <div>
            <p className={clsx(
              "mb-6 px-4 text-[10px] font-black text-red-500 uppercase tracking-[0.25em] transition-opacity duration-300",
              collapsed ? "opacity-0 h-0" : "opacity-100"
            )}>
              Admin
            </p>
            <nav className="space-y-1.5">
              <Link
                href="/admin/kyc"
                title="Gestão de KYC"
                className={clsx(
                  "flex items-center rounded-2xl transition-all duration-300 group relative",
                  collapsed ? "justify-center h-14 w-14 mx-auto" : "gap-4 px-5 py-3.5",
                  pathname === '/admin/kyc' 
                    ? "bg-red-500 text-white shadow-xl" 
                    : "text-zinc-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                )}
              >
                <ShieldAlert className={clsx(
                  "h-5 w-5 shrink-0 transition-transform group-hover:scale-110",
                  pathname === '/admin/kyc' ? "text-white" : "text-zinc-500 group-hover:text-red-500"
                )} />
                {!collapsed && <span className="text-sm font-bold tracking-tight">Gestão de KYC</span>}
              </Link>
            </nav>
          </div>
        )}

        <div>
          <p className={clsx(
            "mb-6 px-4 text-[10px] font-black text-zinc-500 dark:text-zinc-500 uppercase tracking-[0.25em] transition-opacity duration-300",
            collapsed ? "opacity-0 h-0" : "opacity-100"
          )}>
            Account
          </p>
          <nav className="space-y-1.5">
            <Link
              href="/perfil"
              title="Meu Perfil"
              className={clsx(
                "flex items-center rounded-2xl transition-all duration-300 group",
                collapsed ? "justify-center h-14 w-14 mx-auto" : "gap-4 px-5 py-3.5",
                pathname === '/perfil' 
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-xl" 
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/5"
              )}
            >
              <User className={clsx(
                "h-5 w-5 shrink-0 transition-transform group-hover:scale-110",
                pathname === '/perfil' ? "text-white dark:text-zinc-950" : "text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white"
              )} />
              {!collapsed && <span className="text-sm font-bold tracking-tight">Meu Perfil</span>}
            </Link>
            <Link
              href="/configuracoes"
              title="Configurações"
              className={clsx(
                "flex items-center rounded-2xl transition-all duration-300 group",
                collapsed ? "justify-center h-14 w-14 mx-auto" : "gap-4 px-5 py-3.5",
                pathname === '/configuracoes' 
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-xl" 
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/5"
              )}
            >
              <Settings className={clsx(
                "h-5 w-5 shrink-0 transition-transform group-hover:scale-110",
                pathname === '/configuracoes' ? "text-white dark:text-zinc-950" : "text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white"
              )} />
              {!collapsed && <span className="text-sm font-bold tracking-tight">Configurações</span>}
            </Link>
          </nav>
        </div>
      </div>

      {/* Footer HUD Area */}
      <div className="p-8 border-t border-zinc-100 dark:border-white/5 space-y-6">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={clsx(
            "w-full h-12 rounded-xl border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-500 hover:text-emerald-500 hover:border-emerald-500/50 transition-all group",
            collapsed ? "px-0" : "px-4 gap-3"
          )}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : (
            <>
              <div className="flex-1 h-[1px] bg-zinc-200 dark:bg-white/10" />
              <span className="text-[10px] font-black uppercase tracking-widest group-hover:text-emerald-500 transition-colors">Recolher</span>
              <div className="flex-1 h-[1px] bg-zinc-200 dark:bg-white/10" />
            </>
          )}
        </button>

        {!collapsed && (
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-100 dark:border-white/5 flex items-center gap-4">
             <div className="h-10 w-10 rounded-xl bg-emerald-500 flex items-center justify-center text-zinc-950 font-black text-xs">
                {user?.nome?.[0] || 'U'}
             </div>
             <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">{user?.nome || 'Usuário'}</p>
                <p className="text-[10px] font-medium text-zinc-500 uppercase tracking-tight truncate">{user?.tipo || 'Membro'}</p>
             </div>
             <button
               type="button"
               onClick={handleLogout}
               title="Sair da conta"
               className="h-8 w-8 rounded-lg hover:bg-red-500/10 text-zinc-500 hover:text-red-500 transition-all flex items-center justify-center"
             >
                <LogOut className="h-4 w-4" />
             </button>
          </div>
        )}
      </div>
    </aside>
  );
}
