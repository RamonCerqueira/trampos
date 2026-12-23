'use client';

import { ArrowDownLeft, ArrowUpRight, CheckCircle2, History } from 'lucide-react';
import { clsx } from 'clsx';

interface Transaction {
  id: string;
  tipo: string;
  descricao: string;
  valor: number;
  criadoEm: string;
}

interface TransactionFeedProps {
  transactions: Transaction[];
  onSeeAll: () => void;
}

export function TransactionFeed({ transactions, onSeeAll }: TransactionFeedProps) {
  return (
    <div id="transaction-feed" className="space-y-8 relative z-10">
      <div className="flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <History className="h-6 w-6 text-emerald-500" />
          <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight uppercase">Atividades Recentes</h2>
        </div>
        <button 
          onClick={onSeeAll}
          className="h-12 px-6 rounded-xl border border-zinc-100 dark:border-zinc-800 text-[10px] font-black text-zinc-400 uppercase tracking-widest hover:text-emerald-500 hover:border-emerald-500 transition-all"
        >
          Ver Tudo
        </button>
      </div>

      <div className="space-y-3">
        {transactions.length > 0 ? transactions.map((t) => {
          const isEntry = t.tipo === 'RECEBIMENTO_MISSAO' || t.tipo === 'DEPOSITO' || t.tipo === 'ESTORNO';
          return (
            <div key={t.id} className="group bg-white dark:bg-zinc-900/50 backdrop-blur-md border border-zinc-100 dark:border-zinc-800 p-6 md:p-8 rounded-[2.5rem] hover:shadow-2xl hover:shadow-zinc-200/50 dark:hover:shadow-black transition-all flex flex-col md:flex-row items-center gap-6">
              <div className={clsx(
                "h-16 w-16 rounded-[1.5rem] flex items-center justify-center shrink-0 shadow-inner",
                isEntry ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
              )}>
                {isEntry ? <ArrowDownLeft className="h-8 w-8" /> : <ArrowUpRight className="h-8 w-8" />}
              </div>

              <div className="flex-1 text-center md:text-left space-y-1">
                <p className="font-black text-zinc-900 dark:text-white text-lg tracking-tight">{t.descricao}</p>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <span className="px-3 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                    {t.tipo.replace('_', ' ')}
                  </span>
                  <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">{new Date(t.criadoEm).toLocaleDateString('pt-BR')}</span>
                </div>
              </div>

              <div className="text-center md:text-right space-y-1 min-w-[140px]">
                <p className={clsx(
                  "text-2xl font-black tracking-tighter",
                  isEntry ? "text-emerald-500" : "text-zinc-900 dark:text-white"
                )}>
                  {isEntry ? '+' : '-'} R$ {t.valor.toFixed(2)}
                </p>
                <div className="flex items-center justify-center md:justify-end gap-1.5 text-[9px] font-black text-emerald-500 uppercase tracking-widest">
                  <CheckCircle2 className="h-3 w-3" />
                  Liquidado
                </div>
              </div>
            </div>
          );
        }) : (
          <div className="py-32 bg-white dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 rounded-[3rem] text-center space-y-4">
             <History className="h-16 w-16 mx-auto text-zinc-100 dark:text-zinc-800" />
             <p className="text-[10px] font-black text-zinc-300 dark:text-zinc-700 uppercase tracking-[0.4em]">Seu histórico está vazio</p>
          </div>
        )}
      </div>
    </div>
  );
}
