'use client';

import { useState, useEffect } from 'react';
import {
  Bell,
  Target,
  MessageSquare,
  Wallet,
  Star,
  Info,
  CheckCheck,
  Trash2,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';
import { useSocket } from '../../_hooks/useSocket';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Notification {
  id: string;
  tipo: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}

const TABS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'MISSAO', label: 'Missões' },
  { id: 'CHAT', label: 'Chat' },
  { id: 'PAGAMENTO', label: 'Carteira' },
  { id: 'SISTEMA', label: 'Sistema' },
];

export default function NotificacoesPage() {
  const [activeTab, setActiveTab] = useState('ALL');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const socket = useSocket();

  const loadNotifications = async () => {
    try {
      const data = await apiFetch<Notification[]>('/api/notificacoes');
      setNotifications(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Erro ao carregar notificações:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNotif = (n: Notification) => {
      setNotifications((prev) => (prev.some((x) => x.id === n.id) ? prev : [n, ...prev]));
    };
    socket.on('notificacao', onNotif);
    return () => {
      socket.off('notificacao', onNotif);
    };
  }, [socket]);

  const unreadCount = notifications.filter((n) => !n.lida).length;

  const filtered = notifications.filter((n) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'MISSAO') return n.tipo === 'MISSAO' || n.tipo === 'MISSION';
    if (activeTab === 'PAGAMENTO') return n.tipo === 'PAGAMENTO' || n.tipo === 'WALLET';
    return n.tipo === activeTab;
  });

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.lida);
    if (unread.length === 0) return;
    setBusy(true);
    try {
      await Promise.all(unread.map((n) => apiFetch(`/api/notificacoes/${n.id}/ler`, { method: 'POST' })));
      setNotifications((prev) => prev.map((n) => ({ ...n, lida: true })));
    } finally {
      setBusy(false);
    }
  };

  const clearAll = async () => {
    if (notifications.length === 0) return;
    setBusy(true);
    try {
      await Promise.all(notifications.map((n) => apiFetch(`/api/notificacoes/${n.id}`, { method: 'DELETE' })));
      setNotifications([]);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await apiFetch(`/api/notificacoes/${id}`, { method: 'DELETE' });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error('Erro ao excluir notificação:', err);
    }
  };

  const handleOpen = async (notif: Notification) => {
    if (!notif.lida) {
      apiFetch(`/api/notificacoes/${notif.id}/ler`, { method: 'POST' }).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, lida: true } : n))
      );
    }
    if(String(notif.tipo).startsWith('SUPORTE')){
        const numero=notif.titulo?.match(/#(\d+)/)?.[1];
        router.push((String(notif.tipo)==='SUPORTE_ADMIN'?'/admin/suporte':'/suporte')+(numero?'?numero='+numero:''));
        return;
      }
      if(String(notif.tipo)==='EMPRESAS'){router.push('/empresas');return}
      if(String(notif.tipo)==='CONVITE'){const id=notif.mensagem?.match(/[0-9a-f-]{36}/i)?.[0];router.push(id?'/missoes/'+id:'/missoes');return}
      switch (notif.tipo) {
      case 'MISSAO':
      case 'MISSION':
        router.push('/missoes');
        break;
      case 'CHAT':
        router.push('/chat');
        break;
      case 'PAGAMENTO':
      case 'WALLET':
        router.push('/carteira');
        break;
      case 'REVIEW':
        router.push('/perfil');
        break;
      default:
        router.push('/painel');
        break;
    }
  };

  const getVisual = (type: string) => {
    switch (type) {
      case 'MISSAO':
      case 'MISSION':
        return { icon: Target, cls: 'bg-[#16C784]/15 text-[#16C784]' };
      case 'CHAT':
        return { icon: MessageSquare, cls: 'bg-sky-500/15 text-sky-400' };
      case 'PAGAMENTO':
      case 'WALLET':
        return { icon: Wallet, cls: 'bg-emerald-500/15 text-emerald-400' };
      case 'REVIEW':
        return { icon: Star, cls: 'bg-amber-500/15 text-amber-400' };
      default:
        return { icon: Info, cls: 'bg-slate-200/70 dark:bg-white/[0.08] text-slate-500 dark:text-[#8290A5]' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-slate-400 dark:text-[#8290A5] font-semibold text-xs uppercase tracking-[0.2em]">
          Carregando notificações...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
              Notificações
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#16C784] text-[#091321] text-xs font-black tabular-nums">
                {unreadCount} {unreadCount === 1 ? 'nova' : 'novas'}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-[#8290A5]">
            Alertas em tempo real de missões, mensagens e pagamentos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={unreadCount === 0 || busy}
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-[#F5F8FC] hover:border-[#16C784]/50 disabled:opacity-40 transition-colors"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[#16C784]" />
            Marcar lidas
          </button>
          <button
            type="button"
            disabled={notifications.length === 0 || busy}
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-xs font-bold text-red-400 hover:border-red-500/40 disabled:opacity-40 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              'px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0',
              activeTab === tab.id
                ? 'bg-[#16C784] text-[#091321]'
                : 'bg-white dark:bg-[#101D30]/80 border border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-white'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista de Notificações */}
      <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-[#16C784]/10 border border-[#16C784]/20 flex items-center justify-center text-[#16C784]">
              <Bell className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">
              Tudo em dia por aqui
            </p>
            <p className="text-xs text-slate-500 dark:text-[#8290A5] max-w-xs mx-auto">
              Você receberá alertas instantâneos assim que uma missão for aceita, concluída ou paga.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {filtered.map((notif) => {
              const { icon: Icon, cls } = getVisual(notif.tipo);
              return (
                <li
                  key={notif.id}
                  onClick={() => handleOpen(notif)}
                  className={clsx(
                    'flex items-start gap-4 px-5 py-4 cursor-pointer transition-colors group',
                    notif.lida
                      ? 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      : 'bg-[#16C784]/[0.06] hover:bg-[#16C784]/[0.1]'
                  )}
                >
                  <div className={clsx('h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5', cls)}>
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      {!notif.lida && <span className="h-2 w-2 rounded-full bg-[#16C784] shrink-0" />}
                      <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC] truncate">
                        {notif.titulo}
                      </p>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#8290A5] leading-relaxed">
                      {notif.mensagem}
                    </p>
                    <p className="text-[11px] font-medium text-slate-400 dark:text-[#8290A5]/70 pt-0.5">
                      {formatDistanceToNow(new Date(notif.criadoEm), { addSuffix: true, locale: ptBR })}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, notif.id)}
                      title="Excluir"
                      className="h-8 w-8 rounded-lg text-slate-400 hover:bg-red-500/15 hover:text-red-400 flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <ArrowRight className="h-4 w-4 text-slate-300 dark:text-white/20 group-hover:text-[#16C784] transition-colors" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
