'use client';

import { 
  Phone, 
  MoreVertical, 
  ChevronLeft, 
  ShieldCheck, 
  CheckCheck, 
  Paperclip, 
  Smile, 
  Send, 
  Loader2 
} from 'lucide-react';
import { clsx } from 'clsx';
import { NegotiationBar } from './NegotiationBar';

interface ChatWindowProps {
  activeChat: any;
  messages: any[];
  user: any;
  msgInput: string;
  setMsgInput: (val: string) => void;
  onSend: () => void;
  onBack: () => void;
  messagesEndRef: any;
}

export function ChatWindow({ 
  activeChat, 
  messages, 
  user, 
  msgInput, 
  setMsgInput, 
  onSend, 
  onBack,
  messagesEndRef
}: ChatWindowProps) {
  const isCliente = activeChat.clienteId === user?.id;
  const otherPerson = isCliente ? activeChat.executor : activeChat.cliente;

  return (
    <div className="flex-1 flex flex-col bg-zinc-50/50 dark:bg-zinc-950/50 relative">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-emerald-500/[0.02] blur-[120px] pointer-events-none"></div>

      {/* Chat Header */}
      <div className="p-6 px-10 bg-white dark:bg-zinc-950 border-b border-zinc-100 dark:border-zinc-900 flex items-center justify-between shadow-sm z-30 sticky top-0 backdrop-blur-xl bg-opacity-80">
        <div className="flex items-center gap-5">
          <button
            onClick={onBack}
            className="md:hidden h-10 w-10 flex items-center justify-center rounded-xl bg-zinc-50 text-zinc-400 hover:text-emerald-500 transition-all"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          
          <div className="relative">
            <div className="h-14 w-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 text-xl font-black shadow-inner">
              {otherPerson?.nome?.charAt(0)}
            </div>
            <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-950 animate-pulse"></div>
          </div>

          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2 tracking-tighter leading-tight">
              {otherPerson?.nome}
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            </h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em]">Online</p>
              </div>
              <div className="h-4 w-[1px] bg-zinc-100 dark:bg-zinc-800"></div>
              <div className="flex items-center gap-1.5 text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
                Transação Protegida
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="h-12 w-12 flex items-center justify-center text-zinc-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-2xl transition-all">
            <Phone className="h-5 w-5" />
          </button>
          <button className="h-12 w-12 flex items-center justify-center text-zinc-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-2xl transition-all">
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Negotiation Module Overlay */}
      <NegotiationBar mission={activeChat.missao} isCliente={isCliente} />

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-10 space-y-10 scroll-smooth no-scrollbar relative z-10">
        <div className="flex justify-center mb-8">
          <div className="px-6 py-2 rounded-full bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 text-[9px] font-black text-zinc-400 uppercase tracking-[0.3em] shadow-sm flex items-center gap-3">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Segurança Criptografada Ativada
          </div>
        </div>

        {messages.map((msg, idx) => {
          const isMine = msg.remetenteId === user?.id;
          const showTime = idx === messages.length - 1 || messages[idx + 1]?.remetenteId !== msg.remetenteId;

          return (
            <div
              key={msg.id}
              className={clsx(
                "flex flex-col group animate-in fade-in slide-in-from-bottom-2 duration-500",
                isMine ? "ml-auto items-end" : "items-start"
              )}
            >
              <div className={clsx(
                "p-6 rounded-[2.5rem] shadow-sm relative transition-all duration-300",
                isMine
                  ? "bg-emerald-600 text-white rounded-tr-none shadow-xl shadow-emerald-600/10 hover:shadow-emerald-600/20"
                  : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 rounded-tl-none border border-zinc-100 dark:border-zinc-800 hover:shadow-xl"
              )}>
                <p className="text-sm font-medium leading-relaxed tracking-tight">{msg.conteudo}</p>
              </div>
              
              {showTime && (
                <div className="flex items-center gap-2 mt-3 px-4">
                  <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                    {new Date(msg.criadoEm).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {isMine && (
                    <CheckCheck className={clsx("h-3.5 w-3.5", msg.lida ? "text-emerald-500" : "text-zinc-300 dark:text-zinc-700")} />
                  )}
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} className="h-4" />
      </div>

      {/* Quick Replies - Estilo Uber/99 */}
      {activeChat.missao?.status !== 'FINALIZADA' && (
        <div className="px-10 pb-2 flex gap-2 overflow-x-auto no-scrollbar z-20">
          {['Estou a caminho 🚀', 'Cheguei no local 📍', 'Pode confirmar?', 'Proposta aceita ✅', 'Preciso de fotos 📸'].map((reply) => (
            <button
              key={reply}
              onClick={() => {
                setMsgInput(reply);
                // Opcional: já enviar direto se o usuário preferir
              }}
              className="whitespace-nowrap px-4 py-2 rounded-full bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 text-[10px] font-black text-zinc-500 hover:text-emerald-500 hover:border-emerald-500 transition-all shadow-sm active:scale-95"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div className="p-8 px-10 bg-white dark:bg-zinc-950 border-t border-zinc-100 dark:border-zinc-900 z-30">
        {activeChat.missao?.status === 'FINALIZADA' ? (
          <div className="bg-zinc-50 dark:bg-zinc-900/50 p-6 rounded-[2rem] text-center border border-dashed border-zinc-200 dark:border-zinc-800">
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
              Missão Finalizada. O histórico está disponível apenas para leitura.
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 p-3 pl-8 rounded-[2.5rem] focus-within:border-emerald-500/30 focus-within:ring-8 focus-within:ring-emerald-500/5 transition-all shadow-inner group">
            <button className="text-zinc-400 hover:text-emerald-600 transition-colors">
              <Paperclip className="h-6 w-6" />
            </button>
            <input
              type="text"
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSend()}
              placeholder="Digite sua mensagem de negociação..."
              className="flex-1 bg-transparent border-none outline-none text-sm font-bold text-zinc-900 dark:text-white placeholder:text-zinc-400 py-3"
            />
            <div className="flex items-center gap-3 pr-2">
              <button className="text-zinc-400 hover:text-orange-500 transition-colors hidden sm:block">
                <Smile className="h-6 w-6" />
              </button>
              <button
                onClick={onSend}
                disabled={!msgInput.trim()}
                className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-500 hover:scale-110 active:scale-95 transition-all shadow-xl shadow-emerald-600/20 disabled:opacity-30 disabled:hover:scale-100"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
