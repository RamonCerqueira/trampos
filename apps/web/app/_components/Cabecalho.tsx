'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Bell, Menu, User, Loader2, Check, X, ShieldCheck, Mail, Wallet, Star, Settings } from 'lucide-react';
import { clsx } from 'clsx';
import { useSocket } from '../_hooks/useSocket';
import { apiFetch } from '../_lib/api';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import Link from 'next/link';

export function Cabecalho() {
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const socket = useSocket();

  useEffect(() => {
    async function loadData() {
      try {
        const [userData, notifData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any[]>('/api/notificacoes').catch(() => []),
        ]);
        setUser(userData);
        setNotifications(notifData);
      } catch (e) {
        console.error('Erro ao carregar cabeçalho:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('notificacao', (notif: any) => {
      setNotifications(prev => [notif, ...prev]);
      // Tocar um som sutil ou vibrar se possível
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
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, lida: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const unreadCount = notifications.filter(n => !n.lida).length;

  if (loading || !user) {
    return (
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-zinc-100 bg-white/80 px-6 backdrop-blur-md">
        <div className="animate-pulse h-4 w-32 bg-zinc-100 rounded-full"></div>
        <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 flex h-24 w-full items-center justify-between border-b border-zinc-100 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 px-10 backdrop-blur-md">
      <div className="flex items-center gap-12 flex-1">
        {/* Espaço reservado para quando a sidebar estiver colapsada ou mobile */}
        <div className="lg:hidden">
          <BrandLogo size="sm" />
        </div>

        {/* Search Bar Master - Agora com mais espaço e destaque */}
        <div className="flex-1 max-w-3xl hidden lg:block">
          <div className="relative group">
            <Search className="absolute left-6 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400 group-focus-within:text-emerald-500 transition-all duration-300" />
            <input
              type="text"
              placeholder="Encontre sua próxima missão ou categoria..."
              className="h-14 w-full rounded-2xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 pl-16 pr-6 text-sm font-semibold outline-none focus:border-emerald-500/50 focus:bg-white dark:focus:bg-zinc-900 focus:ring-8 focus:ring-emerald-500/10 transition-all dark:text-zinc-100 placeholder:text-zinc-500"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-[10px] font-black text-zinc-400 border border-zinc-200/50 dark:border-zinc-700">
              CMD + K
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-6">
        {/* Notifications */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={clsx(
              "relative p-3 rounded-2xl transition-all active:scale-95",
              showNotifications ? "bg-emerald-50 text-emerald-600" : "text-zinc-400 hover:bg-zinc-50 hover:text-zinc-900"
            )}
          >
            <Bell className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 h-3 w-3 rounded-full bg-orange-500 ring-2 ring-white animate-bounce"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-4 w-96 rounded-[2rem] bg-white shadow-2xl border border-zinc-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="p-6 border-b border-zinc-50 flex items-center justify-between">
                <h3 className="font-black text-gray-900 uppercase tracking-tighter">Central de Alertas</h3>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black">{unreadCount} NOVOS</span>
              </div>
              <div className="max-h-[32rem] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-12 text-center space-y-3">
                    <div className="mx-auto h-16 w-16 rounded-full bg-zinc-50 flex items-center justify-center text-zinc-300">
                      <Bell className="h-8 w-8" />
                    </div>
                    <p className="text-sm font-bold text-zinc-400">Tudo limpo por aqui!</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => !notif.lida && markAsRead(notif.id)}
                      className={clsx(
                        "p-5 border-b border-zinc-50 hover:bg-zinc-50 transition-all cursor-pointer flex gap-4",
                        !notif.lida && "bg-emerald-50/30"
                      )}
                    >
                      <div className={clsx(
                        "h-10 w-10 rounded-xl flex items-center justify-center shrink-0",
                        notif.tipo === 'MISSAO' ? "bg-emerald-100 text-emerald-600" :
                          notif.tipo === 'CHAT' ? "bg-blue-100 text-blue-600" : "bg-orange-100 text-orange-600"
                      )}>
                        {notif.tipo === 'MISSAO' ? <ShieldCheck className="h-5 w-5" /> :
                          notif.tipo === 'CHAT' ? <Mail className="h-5 w-5" /> : <Star className="h-5 w-5" />}
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-black text-gray-900 leading-tight">{notif.titulo}</p>
                        <p className="text-xs text-zinc-500 font-medium leading-relaxed">{notif.mensagem}</p>
                        <p className="text-[10px] text-zinc-400 font-bold uppercase">{new Date(notif.criadoEm).toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-4 bg-zinc-50 text-center">
                <button className="text-[10px] font-black text-zinc-400 uppercase tracking-widest hover:text-emerald-600 transition-all">Limpar tudo</button>
              </div>
            </div>
          )}
        </div>

        <ThemeToggle />

        <Link
          href="/configuracoes"
          className="h-12 w-12 rounded-2xl flex items-center justify-center text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 hover:text-emerald-600 transition-all"
        >
          <Settings className="h-6 w-6" />
        </Link>

        {/* User Profile */}
        <Link href="/perfil" className="flex items-center gap-4 p-1.5 pr-4 rounded-2xl hover:bg-zinc-50 transition-all group">
          <div className="h-11 w-11 rounded-2xl bg-zinc-100 flex items-center justify-center text-emerald-600 border-2 border-white shadow-sm overflow-hidden">
            {user.fotoUrl ? (
              <img src={user.fotoUrl} alt={user.nome} className="h-full w-full object-cover" />
            ) : (
              <User className="h-6 w-6" />
            )}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-black text-gray-900 leading-tight group-hover:text-emerald-600 transition-colors dark:text-emerald-600/70">{user.nome.split(' ')[0]}</p>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest leading-tight">{user.tipo} • NÍVEL {user.nivel}</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
