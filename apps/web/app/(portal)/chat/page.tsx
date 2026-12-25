'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Loader2,
  MessageSquare,
  Send,
  ArrowLeft,
  ShieldCheck,
  Target,
  Search,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';
import { useSocket } from '../../_hooks/useSocket';

function ChatContent() {
  const searchParams = useSearchParams();
  const chatIdFromUrl = searchParams.get('id');

  const [user, setUser] = useState<any>(null);
  const [chats, setChats] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [msgInput, setMsgInput] = useState('');
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socket = useSocket(user?.id);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    async function initChat() {
      try {
        const [userData, chatsData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any[]>('/api/chats'),
        ]);
        setUser(userData);
        const lista = Array.isArray(chatsData) ? chatsData : [];
        setChats(lista);

        if (chatIdFromUrl) {
          const target = lista.find((c) => c.id === chatIdFromUrl || c.missaoId === chatIdFromUrl);
          if (target) setActiveChat(target);
          else if (lista.length > 0) setActiveChat(lista[0]);
        } else if (lista.length > 0 && typeof window !== 'undefined' && window.innerWidth >= 768) {
          setActiveChat(lista[0]);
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

    apiFetch<any[]>(`/api/chats/${activeChat.id}/mensagens`)
      .then((msgs) => {
        setMessages(Array.isArray(msgs) ? msgs : []);
        setTimeout(scrollToBottom, 80);
      })
      .catch(() => {});

    if (socket) {
      socket.emit('entrar_chat', activeChat.id);
      const channel = `chat:${activeChat.id}`;
      const onMsg = (novaMsg: any) => {
        setMessages((prev) =>
          prev.some((m) => m.id === novaMsg.id) ? prev : [...prev, novaMsg]
        );
        setTimeout(scrollToBottom, 80);
      };
      socket.on(channel, onMsg);
      return () => {
        socket.off(channel, onMsg);
      };
    }
  }, [activeChat, socket]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const conteudo = msgInput.trim();
    if (!conteudo || !activeChat || sending) return;

    setSending(true);
    setMsgInput('');
    try {
      const enviada = await apiFetch<any>(`/api/chats/${activeChat.id}/mensagens`, {
        method: 'POST',
        body: JSON.stringify({ conteudo }),
      });
      if (enviada?.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === enviada.id) ? prev : [...prev, enviada]
        );
        setTimeout(scrollToBottom, 80);
      }
    } catch {
      setMsgInput(conteudo);
    } finally {
      setSending(false);
    }
  };

  const getOutroParticipante = (chat: any) => {
    if (!chat) return { nome: 'Contato' };
    return chat.clienteId === user?.id ? chat.executor || { nome: 'Agente' } : chat.cliente || { nome: 'Cliente' };
  };

  const chatsFiltrados = chats.filter((c) => {
    const outro = getOutroParticipante(c);
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      outro?.nome?.toLowerCase().includes(q) ||
      c.missao?.titulo?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="h-[calc(100vh-150px)] flex flex-col items-center justify-center bg-white dark:bg-[#101D30]/80 rounded-3xl border border-slate-200/80 dark:border-white/[0.07]">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-slate-400 dark:text-[#8290A5] font-semibold text-xs uppercase tracking-[0.2em] mt-3">
          Carregando conversas...
        </p>
      </div>
    );
  }

  const outroAtivo = getOutroParticipante(activeChat);

  return (
    <div className="h-[calc(100vh-150px)] min-h-[540px] flex bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl overflow-hidden shadow-sm dark:shadow-2xl dark:shadow-black/25">
      {/* Sidebar de Conversas (Uber/iFood Messages) */}
      <aside
        className={clsx(
          'w-full md:w-80 lg:w-96 border-r border-slate-200/70 dark:border-white/[0.06] flex flex-col bg-slate-50/50 dark:bg-[#0B1729]/60',
          activeChat ? 'hidden md:flex' : 'flex'
        )}
      >
        <div className="p-4 border-b border-slate-200/70 dark:border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
              Mensagens
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-[#16C784]/15 text-[#16C784] text-[10px] font-bold">
              {chats.length}
            </span>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-[#8290A5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar conversa ou missão..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.04]">
          {chatsFiltrados.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <MessageSquare className="h-8 w-8 text-slate-300 dark:text-white/15 mx-auto" />
              <p className="text-xs font-semibold text-slate-500 dark:text-[#8290A5]">
                Nenhuma conversa ativa
              </p>
              <p className="text-[11px] text-slate-400 dark:text-[#8290A5]/70">
                Quando uma missão é aceita, o chat seguro é aberto automaticamente aqui.
              </p>
            </div>
          ) : (
            chatsFiltrados.map((chat) => {
              const outro = getOutroParticipante(chat);
              const selected = activeChat?.id === chat.id;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => setActiveChat(chat)}
                  className={clsx(
                    'w-full flex items-center gap-3 p-4 text-left transition-colors',
                    selected
                      ? 'bg-[#16C784]/12 border-l-2 border-[#16C784]'
                      : 'hover:bg-slate-100/70 dark:hover:bg-white/[0.04]'
                  )}
                >
                  <div className="h-10 w-10 rounded-xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#16C784] font-black text-xs shrink-0">
                    {(outro?.nome || 'U')[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC] truncate">
                      {outro?.nome || 'Participante'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#8290A5] truncate">
                      {chat.missao?.titulo || 'Chat da missão'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Janela de Conversa */}
      {activeChat ? (
        <section className="flex-1 flex flex-col min-w-0">
          {/* Topo do Chat */}
          <div className="h-16 px-4 md:px-6 border-b border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-3 bg-white dark:bg-[#101D30]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setActiveChat(null)}
                className="md:hidden h-9 w-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center text-slate-600 dark:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="h-9 w-9 rounded-xl bg-[#16C784]/15 text-[#16C784] flex items-center justify-center font-black text-xs shrink-0">
                {(outroAtivo?.nome || 'U')[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC] truncate">
                  {outroAtivo?.id?<a className="underline" href={'/perfil/'+outroAtivo.id}>{outroAtivo.nome}</a>:'Participante'}
                </p>
                <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#16C784]">
                  <ShieldCheck className="h-3 w-3" />
                  Chat protegido da missão
                </p>
              </div>
            </div>

            {activeChat.missaoId && (
              <Link
                href={`/missoes/${activeChat.missaoId}`}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-[#16C784]/15 text-xs font-bold text-slate-700 dark:text-[#F5F8FC] hover:text-[#16C784] transition-colors shrink-0"
              >
                <Target className="h-3.5 w-3.5 text-[#16C784]" />
                Ver missão
              </Link>
            )}
          </div>

          {/* Mensagens */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3 bg-slate-50/40 dark:bg-[#091321]/60">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-2 opacity-80">
                <MessageSquare className="h-8 w-8 text-[#16C784]" />
                <p className="text-sm font-bold text-slate-700 dark:text-[#F5F8FC]">
                  Combine os detalhes aqui
                </p>
                <p className="text-xs text-slate-500 dark:text-[#8290A5] max-w-xs">
                  Use o chat para alinhar horário, retirada, ponto de encontro e atualizações da entrega.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.remetenteId === user?.id;
                return (
                  <div
                    key={msg.id}
                    className={clsx('flex', isMine ? 'justify-end' : 'justify-start')}
                  >
                    <div
                      className={clsx(
                        'max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm',
                        isMine
                          ? 'bg-[#16C784] text-[#091321] rounded-br-sm font-medium'
                          : 'bg-white dark:bg-[#101D30] text-slate-800 dark:text-[#F5F8FC] border border-slate-200/80 dark:border-white/[0.08] rounded-bl-sm'
                      )}
                    >
                      <p className="leading-relaxed break-words">{msg.conteudo}</p>
                      <p
                        className={clsx(
                          'text-[10px] mt-1 text-right',
                          isMine ? 'text-[#091321]/70 font-semibold' : 'text-slate-400 dark:text-[#8290A5]'
                        )}
                      >
                        {new Date(msg.criadoEm).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input de Envio */}
          <form
            onSubmit={handleSend}
            className="p-3 md:p-4 border-t border-slate-200/70 dark:border-white/[0.06] bg-white dark:bg-[#101D30] flex items-center gap-2.5"
          >
            <input
              type="text"
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder="Escreva uma mensagem..."
              className="flex-1 h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#091321] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F8FC] placeholder:text-slate-400 dark:placeholder:text-[#8290A5] outline-none focus:border-[#16C784]"
            />
            <button
              type="submit"
              disabled={!msgInput.trim() || sending}
              aria-label="Enviar mensagem"
              className="h-11 w-11 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] flex items-center justify-center shadow-lg shadow-[#16C784]/20 transition-colors disabled:opacity-40 shrink-0"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </section>
      ) : (
        <div className="hidden md:flex flex-1 flex-col items-center justify-center text-center p-12 space-y-4 bg-slate-50/30 dark:bg-[#091321]/40">
          <div className="h-16 w-16 rounded-2xl bg-[#16C784]/12 border border-[#16C784]/25 flex items-center justify-center text-[#16C784]">
            <MessageSquare className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-[#F5F8FC]">
              Selecione uma conversa
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8290A5] max-w-xs">
              Coordene retiradas, compras e entregas com segurança sem expor seu telefone pessoal.
            </p>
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
        <div className="flex h-[calc(100vh-150px)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#16C784]" />
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
