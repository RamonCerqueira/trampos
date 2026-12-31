'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Bell, User, Loader2, ShieldCheck, Mail, Star, Settings } from 'lucide-react';
import { clsx } from 'clsx';
import { useSocket } from '../_hooks/useSocket';
import { apiFetch } from '../_lib/api';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import Link from 'next/link';

export function Cabecalho() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const socket = useSocket(user?.id);

  useEffect(() => {
    async function loadData() {
      try {
        const [userData, notifData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any[]>('/api/notificacoes').catch(() => []),
        ]);
        setUser(userData);
        setNotifications(notifData);
        (window as any).TramposAvisos?.atualizar();
      } catch (e) {
        console.error('Erro ao carregar cabeçalho:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('notificacao', (notif: any) => {
      setNotifications((prev) => [notif, ...prev.filter(n => n.id !== notif.id)]);
      (window as any).TramposAvisos?.atualizar();
    });

    return () => {
      socket.off('notificacao');
    };
  }, [socket]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await apiFetch(`/api/notificacoes/${id}/ler`, { method: 'POST' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, lida: true } : n)));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = searchQuery.trim();
    router.push(term ? `/missoes?busca=${encodeURIComponent(term)}` : '/missoes');
  };

  const unreadCount = notifications.filter((n) => !n.lida).length;

  if (loading || !user) {
    return (
      <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-slate-200/70 dark:border-white/[0.06] bg-white/80 dark:bg-[#091321]/80 px-6 md:px-8 backdrop-blur-xl">
        <div className="animate-pulse h-4 w-40 bg-slate-200 dark:bg-white/10 rounded-full" />
        <Loader2 className="h-4 w-4 animate-spin text-[#16C784]" />
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-slate-200/70 dark:border-white/[0.06] bg-white/80 dark:bg-[#091321]/85 px-4 md:px-8 backdrop-blur-xl">
      <div className="flex items-center gap-6 flex-1 min-w-0">
        <div className="md:hidden">
          <BrandLogo size="sm" className="max-[499px]:[&>span]:hidden" />
        </div>

        {/* Busca funcional */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden lg:block">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#8290A5] group-focus-within:text-[#16C784] transition-colors" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar missões, serviços ou categorias..."
              className="h-11 w-full rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-[#101D30]/80 pl-11 pr-20 text-sm font-medium outline-none focus:border-[#16C784]/60 focus:ring-4 focus:ring-[#16C784]/10 transition-all text-slate-900 dark:text-[#F5F8FC] placeholder:text-slate-400 dark:placeholder:text-[#8290A5]"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-1 bg-white dark:bg-[#091321] rounded-md text-[10px] font-bold text-slate-400 dark:text-[#8290A5] border border-slate-200 dark:border-white/10">
              ⌘K
            </kbd>
          </div>
        </form>
      </div>

      <div className="flex items-center gap-1 sm:gap-3 md:gap-4">
        {/* Notificações */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notificações"
            className={clsx(
              'relative h-10 w-10 rounded-xl flex items-center justify-center transition-colors border',
              showNotifications
                ? 'bg-[#16C784]/15 text-[#16C784] border-[#16C784]/30'
                : 'text-slate-500 dark:text-[#8290A5] border-transparent hover:bg-slate-100 dark:hover:bg-[#101D30] hover:text-slate-900 dark:hover:text-[#F5F8FC]'
            )}
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#16C784] ring-2 ring-white dark:ring-[#091321]" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#101D30] shadow-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden z-50">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900 dark:text-[#F5F8FC]">Notificações</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#16C784]/15 text-[#16C784] text-[10px] font-bold">
                  {unreadCount} novas
                </span>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 dark:bg-white/[0.04] flex items-center justify-center text-slate-400 dark:text-[#8290A5]">
                      <Bell className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-500 dark:text-[#8290A5]">Nenhuma notificação pendente</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => !notif.lida && markAsRead(notif.id)}
                      className={clsx(
                        'p-4 border-b border-slate-100 dark:border-white/[0.05] hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer flex gap-3.5',
                        !notif.lida && 'bg-[#16C784]/[0.06]'
                      )}
                    >
                      <div
                        className={clsx(
                          'h-9 w-9 rounded-xl flex items-center justify-center shrink-0',
                          notif.tipo === 'MISSAO'
                            ? 'bg-[#16C784]/15 text-[#16C784]'
                            : notif.tipo === 'CHAT'
                            ? 'bg-sky-500/15 text-sky-400'
                            : 'bg-amber-500/15 text-amber-400'
                        )}
                      >
                        {notif.tipo === 'MISSAO' ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : notif.tipo === 'CHAT' ? (
                          <Mail className="h-4 w-4" />
                        ) : (
                          <Star className="h-4 w-4" />
                        )}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-[#F5F8FC] leading-snug">{notif.titulo}</p>
                        <p className="text-xs text-slate-500 dark:text-[#8290A5] leading-relaxed">{notif.mensagem}</p>
                        <p className="text-[10px] text-slate-400 dark:text-[#8290A5]/70 font-medium">
                          {new Date(notif.criadoEm).toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <Link
                href="/notificacoes"
                onClick={() => setShowNotifications(false)}
                className="block p-3 bg-slate-50 dark:bg-[#091321]/60 text-center text-xs font-semibold text-slate-500 dark:text-[#8290A5] hover:text-[#16C784] transition-colors"
              >
                Ver todas as notificações
              </Link>
            </div>
          )}
        </div>

        <ThemeToggle />

        <Link href="/ajuda" aria-label="Central de ajuda" className="font-bold text-lg px-2" title="Central de ajuda">?</Link>
        <Link
          href="/configuracoes"
          aria-label="Configurações"
          className="hidden sm:flex h-10 w-10 rounded-xl items-center justify-center text-slate-500 dark:text-[#8290A5] hover:bg-slate-100 dark:hover:bg-[#101D30] hover:text-[#16C784] transition-colors"
        >
          <Settings className="h-[18px] w-[18px]" />
        </Link>

        {/* Perfil do Usuário */}
        <Link
          href="/perfil"
          className="flex items-center gap-3 p-1.5 pr-3 rounded-xl hover:bg-slate-100 dark:hover:bg-[#101D30] transition-colors group border border-transparent hover:border-slate-200/80 dark:hover:border-white/[0.08]"
        >
          <div className="h-9 w-9 rounded-xl bg-[#16C784]/15 border border-[#16C784]/35 flex items-center justify-center text-[#16C784] overflow-hidden shrink-0">
            {user.fotoUrl ? (
              <img src={user.fotoUrl} alt={user.nome} className="h-full w-full object-cover" />
            ) : (
              <User className="h-4 w-4" />
            )}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-slate-900 dark:text-[#F5F8FC] leading-tight group-hover:text-[#16C784] transition-colors">
              {user.nome.split(' ')[0]}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-[#8290A5] font-semibold uppercase tracking-wider leading-tight mt-0.5">
              {user.tipo} • Nível {user.nivel ?? 1}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
