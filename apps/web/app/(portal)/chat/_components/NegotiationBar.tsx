'use client';

import { Target, Zap, CheckCircle2, MoreHorizontal } from 'lucide-react';

interface NegotiationBarProps {
  mission: any;
  isCliente: boolean;
}

export function NegotiationBar({ mission, isCliente }: NegotiationBarProps) {
  if (!mission) return null;

  return (
    <div className="mx-8 mt-4 p-4 md:p-6 bg-white dark:bg-zinc-900 rounded-[2rem] border border-zinc-200 dark:border-white/5 shadow-2xl shadow-zinc-200/50 dark:shadow-none flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden group transition-colors duration-500">
      {/* Visual Accent */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-3xl rounded-full -mr-10 -mt-10"></div>
      
      <div className="flex items-center gap-5 relative z-10">
        <div className="h-14 w-14 rounded-2xl bg-emerald-500 flex items-center justify-center text-zinc-950 shadow-lg shadow-emerald-500/20">
          <Target className="h-7 w-7" />
        </div>
        <div>
          <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-[0.3em] mb-1">Negociação Ativa</p>
          <h3 className="text-zinc-900 dark:text-white font-black text-lg tracking-tighter leading-none truncate max-w-[200px] md:max-w-md">
            {mission.titulo}
          </h3>
        </div>
      </div>

      <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
        <div className="bg-zinc-50 dark:bg-white/5 border border-zinc-100 dark:border-white/10 px-6 py-3 rounded-2xl flex flex-col items-center md:items-end">
          <span className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Valor do Trampo</span>
          <p className="text-xl font-black text-zinc-900 dark:text-white tracking-tighter">R$ {mission.valor.toFixed(2)}</p>
        </div>
        
        <div className="flex-1 md:flex-none flex gap-2">
          {isCliente ? (
            <button className="flex-1 md:flex-none bg-emerald-600 dark:bg-emerald-500 text-white dark:text-zinc-950 px-8 h-14 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-500 dark:hover:bg-emerald-400 transition-all active:scale-95 shadow-xl shadow-emerald-500/10 flex items-center justify-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Finalizar
            </button>
          ) : (
            <button className="flex-1 md:flex-none bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-8 h-14 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-all active:scale-95 flex items-center justify-center gap-2">
              <Zap className="h-4 w-4" />
              Proposta
            </button>
          )}
          <button className="h-14 w-14 rounded-2xl bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-zinc-400 dark:text-white flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-white/10 transition-all">
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
