'use client';

import { useState, useEffect } from 'react';
import { 
  Bell, 
  Target, 
  MessageSquare, 
  Wallet, 
  Star, 
  Info,
  CheckCircle2,
  Settings,
  Zap,
  Trash2,
  X,
  Loader2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../_lib/api';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Local Components
import { NotificationFilter } from './_components/NotificationFilter';
import { NotificationItem } from './_components/NotificationItem';

interface Notification {
  id: string;
  tipo: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}

export default function NotificacoesPage() {
  const [activeTab, setActiveTab] = useState('ALL');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const router = useRouter();

  const loadNotifications = async () => {
    try {
      const data = await apiFetch<Notification[]>('/api/notificacoes');
      setNotifications(data);
    } catch (e) {
      console.error('Erro ao carregar notificações:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const filteredNotifications = activeTab === 'ALL' 
    ? notifications 
    : notifications.filter(n => n.tipo === activeTab);

  const markAllRead = async () => {
    try {
      // Idealmente teria um endpoint de batch, mas vamos simular ou usar individual se necessário.
      // Como o usuário quer vida real, vamos marcar as não lidas.
      const unread = notifications.filter(n => !n.lida);
      await Promise.all(unread.map(n => apiFetch(`/api/notificacoes/${n.id}/ler`, { method: 'POST' })));
      loadNotifications();
    } catch (e) {
      console.error('Erro ao marcar como lidas:', e);
    }
  };

  const clearAll = async () => {
    if (!confirm('Deseja limpar todas as notificações?')) return;
    try {
      // Implementação de delete em massa se suportado ou individual
      await Promise.all(notifications.map(n => apiFetch(`/api/notificacoes/${n.id}`, { method: 'DELETE' })));
      setNotifications([]);
    } catch (e) {
      console.error('Erro ao limpar notificações:', e);
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      await apiFetch(`/api/notificacoes/${id}`, { method: 'DELETE' });
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (e) {
      console.error('Erro ao deletar notificação:', e);
    }
  };

  const handleView = async (id: string | number) => {
    const notif = notifications.find(n => n.id === id);
    if (!notif) return;
    
    try {
      if (!notif.lida) {
        await apiFetch(`/api/notificacoes/${id}/ler`, { method: 'POST' });
      }

      // Lógica de redirecionamento baseada no tipo
      switch (notif.tipo) {
        case 'MISSAO':
        case 'MISSION':
          router.push('/missoes');
          break;
        case 'CHAT':
          router.push('/chat');
          break;
        case 'PAGAMENTO':
          router.push('/carteira');
          break;
        default:
          router.push('/painel');
          break;
        case 'CHAT': router.push('/chat'); break;
        case 'WALLET': router.push('/carteira'); break;
        case 'REVIEW': router.push('/perfil'); break;
        default: break;
      }
      
      loadNotifications();
    } catch (e) {
      console.error('Erro ao processar visualização:', e);
    }
  };

  const getIconAndColor = (type: string) => {
    switch(type) {
      case 'MISSION': return { icon: Target, color: 'blue' };
      case 'CHAT': return { icon: MessageSquare, color: 'purple' };
      case 'WALLET': return { icon: Wallet, color: 'emerald' };
      case 'REVIEW': return { icon: Star, color: 'amber' };
      default: return { icon: Info, color: 'indigo' };
    }
  };

  if (loading) {
    return (
      <div className="py-40 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-12 w-12 text-emerald-500 animate-spin" />
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-500">Sincronizando Alertas...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-20 relative">
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none"></div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 px-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
             <div className="h-10 w-1 bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
             <h1 className="text-4xl md:text-5xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Notificações</h1>
          </div>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-lg ml-4">Gerencie seus alertas e interações em tempo real.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={markAllRead}
            className="flex items-center gap-3 h-14 px-8 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 text-[10px] font-black uppercase tracking-widest hover:text-emerald-500 dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-zinc-800 border border-transparent hover:border-emerald-500/20 transition-all active:scale-95 shadow-sm"
          >
            <CheckCircle2 className="h-4 w-4" />
            Lidas
          </button>
          <button 
            onClick={clearAll}
            className="flex items-center justify-center h-14 w-14 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-zinc-400 hover:text-red-500 transition-all active:scale-95 shadow-sm"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="px-4">
        <NotificationFilter activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      <div className="bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900 rounded-[3rem] shadow-2xl shadow-zinc-200/50 dark:shadow-black/20 overflow-hidden relative z-10">
        {filteredNotifications.length > 0 ? (
          <div className="flex flex-col">
            {filteredNotifications.map((notif) => {
              const { icon, color } = getIconAndColor(notif.tipo);
              return (
                <NotificationItem 
                  key={notif.id}
                  id={notif.id}
                  type={notif.tipo}
                  title={notif.titulo}
                  description={notif.mensagem}
                  time={formatDistanceToNow(new Date(notif.criadoEm), { addSuffix: true, locale: ptBR })}
                  unread={!notif.lida}
                  icon={icon}
                  color={color}
                  onDelete={handleDelete}
                  onView={handleView}
                />
              );
            })}
          </div>
        ) : (
          <div className="py-40 flex flex-col items-center justify-center text-center space-y-6">
             <div className="h-24 w-24 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center shadow-inner">
                <Bell className="h-10 w-10 text-zinc-200 dark:text-zinc-800" />
             </div>
             <div className="space-y-2">
                <p className="text-2xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Silêncio Absoluto</p>
                <p className="text-zinc-400 dark:text-zinc-600 font-medium max-w-[280px]">Nenhuma notificação por aqui no momento. Aproveite o sossego!</p>
             </div>
          </div>
        )}
      </div>

      <div className="relative group overflow-hidden bg-white dark:bg-zinc-900 rounded-[3.5rem] p-12 text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/5 shadow-2xl shadow-zinc-200/50 dark:shadow-none transition-colors duration-500">
         <div className="absolute -top-20 -right-20 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full group-hover:scale-150 transition-transform duration-1000"></div>
         <div className="flex items-center gap-8 relative z-10">
            <div className="h-20 w-20 rounded-3xl bg-zinc-50 dark:bg-white/5 backdrop-blur-3xl flex items-center justify-center border border-zinc-200 dark:border-white/10 shadow-inner">
               <Settings className="h-10 w-10 text-emerald-500" />
            </div>
            <div className="space-y-2 text-center md:text-left">
               <h2 className="text-3xl font-black tracking-tighter uppercase leading-none text-zinc-900 dark:text-white">Domine seus Alertas</h2>
               <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-sm">Escolha exatamente o que você quer receber via E-mail ou Push e evite ruídos desnecessários.</p>
            </div>
         </div>
         <button 
          onClick={() => setShowSettingsModal(true)}
          className="relative z-10 px-10 h-16 rounded-[1.2rem] bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-zinc-900/10 dark:shadow-white/10 flex items-center gap-3"
         >
            <Zap className="h-4 w-4" />
            Configurar Alertas
         </button>
      </div>

      {showSettingsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl animate-in fade-in duration-500">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[3.5rem] p-10 md:p-14 space-y-8 shadow-2xl relative animate-in zoom-in-95 duration-500">
              <button 
                onClick={() => setShowSettingsModal(false)}
                className="absolute top-10 right-10 h-12 w-12 rounded-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-900 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
              <div className="space-y-2">
                 <h2 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Preferências</h2>
                 <p className="text-zinc-500 font-medium text-sm">Personalize sua experiência de alertas.</p>
              </div>
              <div className="space-y-4">
                 {['Notificações Push', 'E-mails de Missões', 'Resumo Financeiro'].map((label, i) => (
                    <div key={i} className="flex items-center justify-between p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50">
                       <div>
                          <p className="font-black text-zinc-900 dark:text-white text-sm uppercase tracking-tight">{label}</p>
                       </div>
                       <div className="h-7 w-12 rounded-full bg-emerald-500 p-1 flex justify-end items-center cursor-pointer">
                          <div className="h-5 w-5 rounded-full bg-white shadow-sm"></div>
                       </div>
                    </div>
                 ))}
              </div>
              <button 
                onClick={() => setShowSettingsModal(false)}
                className="w-full h-16 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-2xl font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl"
              >
                 Salvar Preferências
              </button>
           </div>
        </div>
      )}
    </div>
  );
}
