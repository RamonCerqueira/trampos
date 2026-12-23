'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
import { Loader2, MessageSquare } from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { useSocket } from '../../_hooks/useSocket';

// Local Components
import { ChatSidebar } from './_components/ChatSidebar';
import { ChatWindow } from './_components/ChatWindow';

import { useSearchParams } from 'next/navigation';

function ChatContent() {
  const searchParams = useSearchParams();
  const chatIdFromUrl = searchParams.get('id');

  const [user, setUser] = useState<any>(null);
  const [chats, setChats] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [msgInput, setMsgInput] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socket = useSocket(user?.id);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    async function initChat() {
      try {
        const userData = await apiFetch<any>('/api/usuarios/me');
        setUser(userData);
        const chatsData = await apiFetch<any[]>('/api/chats');
        setChats(chatsData);
        
        if (chatIdFromUrl) {
          const target = chatsData.find(c => c.id === chatIdFromUrl || c.missaoId === chatIdFromUrl);
          if (target) setActiveChat(target);
          else if (chatsData.length > 0) setActiveChat(chatsData[0]);
        } else if (chatsData.length > 0) {
          setActiveChat(chatsData[0]);
        }
      } catch (e) {
        console.error('Erro ao iniciar chat:', e);
      } finally {
        setLoading(false);
      }
    }
    initChat();
  }, [chatIdFromUrl]);

  useEffect(() => {
    if (!activeChat) return;

    async function loadMessages() {
      try {
        const msgs = await apiFetch<any[]>(`/api/chats/${activeChat.id}/mensagens`);
        setMessages(msgs);
        setTimeout(scrollToBottom, 100);
      } catch (e) {
        console.error('Erro ao carregar mensagens:', e);
      }
    }
    loadMessages();

    if (socket) {
      const channel = `chat:${activeChat.id}`;
      socket.on(channel, (novaMsg: any) => {
        setMessages(prev => [...prev, novaMsg]);
        setTimeout(scrollToBottom, 100);
      });

      return () => {
        socket.off(channel);
      };
    }
  }, [activeChat, socket]);

  const handleSend = async () => {
    if (!msgInput.trim() || !activeChat) return;

    const conteudo = msgInput;
    setMsgInput('');

    try {
      await apiFetch<any>(`/api/chats/${activeChat.id}/mensagens`, {
        method: 'POST',
        body: JSON.stringify({ conteudo }),
      });
      // A mensagem chegará via socket para manter o realtime síncrono
    } catch (e) {
      console.error('Erro ao enviar mensagem:', e);
    }
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-140px)] flex flex-col items-center justify-center bg-white dark:bg-zinc-950 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-900 shadow-sm">
        <div className="text-center space-y-4">
          <Loader2 className="h-10 w-10 text-emerald-500 animate-spin mx-auto" />
          <p className="text-zinc-400 font-black text-[10px] uppercase tracking-[0.4em]">Sincronizando Mensagens...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-140px)] flex bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900 rounded-[2.5rem] shadow-2xl overflow-hidden relative">
      {/* Sidebar - Contacts */}
      <ChatSidebar 
        chats={chats}
        activeChat={activeChat}
        setActiveChat={setActiveChat}
        userId={user?.id}
      />

      {/* Main Chat Area */}
      {activeChat ? (
        <ChatWindow 
          activeChat={activeChat}
          messages={messages}
          user={user}
          msgInput={msgInput}
          setMsgInput={setMsgInput}
          onSend={handleSend}
          onBack={() => setActiveChat(null)}
          messagesEndRef={messagesEndRef}
        />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center bg-zinc-50/20 dark:bg-zinc-900/10 text-center p-20 space-y-8 relative overflow-hidden">
          {/* Decorative Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/5 blur-[100px] rounded-full"></div>
          
          <div className="relative z-10 space-y-6">
            <div className="h-28 w-28 bg-white dark:bg-zinc-900 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-zinc-200 dark:shadow-black mx-auto transform -rotate-6">
              <MessageSquare className="h-12 w-12 text-zinc-200 dark:text-zinc-800" strokeWidth={3} />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Suas Negociações</h2>
              <p className="text-zinc-400 dark:text-zinc-500 font-medium max-w-xs mx-auto text-sm">
                Selecione uma conversa para coordenar a execução das suas missões de forma segura.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-140px)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
