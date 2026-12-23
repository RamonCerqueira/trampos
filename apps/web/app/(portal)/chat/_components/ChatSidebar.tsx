'use client';

import { Search } from 'lucide-react';
import { clsx } from 'clsx';

interface ChatSidebarProps {
  chats: any[];
  activeChat: any;
  setActiveChat: (chat: any) => void;
  userId: string;
}

export function ChatSidebar({ chats, activeChat, setActiveChat, userId }: ChatSidebarProps) {
  return (
    <div className={clsx(
      "w-full md:w-80 lg:w-96 border-r border-zinc-100 dark:border-zinc-800 flex flex-col transition-all bg-white dark:bg-zinc-950 relative z-20",
      activeChat && "hidden md:flex"
    )}>
      {/* Header Sidebar */}
      <div className="p-8 border-b border-zinc-50 dark:border-zinc-900 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Conversas</h1>
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
        </div>
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 group-focus-within:text-emerald-500 transition-colors" />
          <input
            type="text"
            placeholder="Buscar negociantes..."
            className="w-full h-12 pl-12 pr-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border-none outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all text-sm font-bold dark:text-white placeholder:text-zinc-400"
          />
        </div>
      </div>

      {/* List Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar py-2">
        {chats.length > 0 ? (
          <>
            {/* Seção Ativa */}
            {chats.filter(c => c.missao?.status !== 'FINALIZADA').length > 0 && (
              <div className="px-8 py-4">
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Negociações Ativas</p>
              </div>
            )}
            {chats.filter(c => c.missao?.status !== 'FINALIZADA').map((chat) => renderChatButton(chat))}

            {/* Seção Histórico */}
            {chats.filter(c => c.missao?.status === 'FINALIZADA').length > 0 && (
              <div className="px-8 py-4 mt-6 border-t border-zinc-50 dark:border-zinc-900 pt-8">
                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.3em]">Histórico de Missões</p>
              </div>
            )}
            {chats.filter(c => c.missao?.status === 'FINALIZADA').map((chat) => renderChatButton(chat))}
          </>
        ) : (
          <div className="p-10 text-center space-y-2 opacity-30">
            <p className="text-[10px] font-black uppercase tracking-[0.3em]">Nenhuma conversa</p>
          </div>
        )}
      </div>
    </div>
  );

  function renderChatButton(chat: any) {
    const isCliente = chat.clienteId === userId;
    const otherPerson = isCliente ? chat.executor : chat.cliente;
    const lastMsg = chat.mensagens?.[0];
    const isActive = activeChat?.id === chat.id;
    const isFinalizada = chat.missao?.status === 'FINALIZADA';

    return (
      <button
        key={chat.id}
        onClick={() => setActiveChat(chat)}
        className={clsx(
          "w-full p-6 flex items-center gap-4 transition-all relative group",
          isActive ? "bg-emerald-50 dark:bg-emerald-500/[0.03]" : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50",
          isFinalizada && !isActive && "opacity-60 grayscale-[0.5]"
        )}
      >
        {isActive && (
          <div className="absolute left-0 top-2 bottom-2 w-1.5 bg-emerald-500 rounded-r-full shadow-[4px_0_15px_rgba(16,185,129,0.4)]"></div>
        )}
        
        <div className="relative shrink-0">
          <div className={clsx(
            "h-14 w-14 rounded-2xl flex items-center justify-center text-xl font-black shadow-sm transition-all duration-500",
            isActive ? "bg-emerald-500 text-white scale-105" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 group-hover:scale-105"
          )}>
            {otherPerson?.nome?.charAt(0)}
          </div>
          {!isFinalizada && (
            <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-4 border-white dark:border-zinc-950 shadow-sm"></div>
          )}
        </div>

        <div className="flex-1 text-left min-w-0">
          <div className="flex justify-between items-center mb-1">
            <p className={clsx(
              "text-sm font-black truncate tracking-tight transition-colors",
              isActive ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-900 dark:text-zinc-100"
            )}>{otherPerson?.nome}</p>
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
              {lastMsg ? new Date(lastMsg.criadoEm).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Nova'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate font-medium max-w-[180px]">
              {lastMsg?.conteudo || `Ref: ${chat.missao?.titulo}`}
            </p>
            {chat.unreadCount > 0 && !isFinalizada && (
              <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center shadow-lg shadow-emerald-500/20">
                {chat.unreadCount}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  }
}
