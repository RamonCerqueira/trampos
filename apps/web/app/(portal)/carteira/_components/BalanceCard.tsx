'use client';

import { Wallet, ShieldCheck, TrendingUp, Zap, ArrowUpRight, History } from 'lucide-react';

interface BalanceCardProps {
  balance: number;
  isAccelerated: boolean;
  onWithdraw: () => void;
  onReportClick: () => void;
  onHistoryClick: () => void;
}

export function BalanceCard({ balance, isAccelerated, onWithdraw, onReportClick, onHistoryClick }: BalanceCardProps) {
  return (
    <div className="lg:col-span-2 group relative">
      <div className={`absolute inset-0 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-[3.5rem] blur-2xl transition-opacity ${isAccelerated ? 'opacity-20 group-hover:opacity-30' : 'opacity-5'}`}></div>
      
      <div className="relative h-full bg-white dark:bg-zinc-950 rounded-[3rem] p-10 md:p-14 text-zinc-900 dark:text-white overflow-hidden border border-zinc-200 dark:border-white/5 shadow-2xl shadow-zinc-200/50 dark:shadow-none transition-colors duration-500">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.02] dark:opacity-5 pointer-events-none"></div>
        <div className={`absolute -top-24 -right-24 w-80 h-80 bg-emerald-500 rounded-full opacity-10 dark:opacity-20 blur-[100px] transition-transform duration-1000 ${isAccelerated ? 'scale-110' : 'scale-75'}`}></div>
        
        <div className="relative z-10 flex flex-col h-full justify-between gap-12">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div className="h-16 w-16 rounded-2xl bg-zinc-50 dark:bg-white/5 backdrop-blur-3xl flex items-center justify-center border border-zinc-200 dark:border-white/10 shadow-inner">
                <Wallet className="h-8 w-8 text-emerald-500" />
              </div>
              <div>
                <p className="text-zinc-400 dark:text-zinc-500 font-black uppercase tracking-[0.3em] text-[10px]">Saldo Disponível</p>
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400/80 font-bold text-xs">
                  <ShieldCheck className="h-4 w-4" />
                  Proteção Trampos Escrow
                </div>
              </div>
            </div>
            <div className="hidden md:block">
              <TrendingUp className="h-10 w-10 text-zinc-100 dark:text-white/10" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline gap-4">
              <span className="text-3xl md:text-4xl font-black text-emerald-500">R$</span>
              <p className="text-6xl md:text-8xl font-black tracking-tighter leading-none">
                {balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
            {isAccelerated && (
              <div className="flex items-center gap-3 px-4 py-2 bg-emerald-500/10 rounded-full w-fit border border-emerald-500/20 animate-in slide-in-from-left duration-500">
                <Zap className="h-4 w-4 text-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Ganhos acelerados ativos</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button 
              onClick={onWithdraw}
              className="flex-[1.5] bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 h-16 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-zinc-800 dark:hover:bg-emerald-50 transition-all flex items-center justify-center gap-3 active:scale-95 shadow-xl shadow-zinc-900/10 dark:shadow-white/5"
            >
              <ArrowUpRight className="h-5 w-5" />
              Solicitar Saque Instantâneo
            </button>
            <button 
              onClick={onReportClick}
              className="flex-1 bg-zinc-50 dark:bg-zinc-900 backdrop-blur-xl text-zinc-900 dark:text-white h-16 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all border border-zinc-200 dark:border-white/5 flex items-center justify-center gap-3"
            >
              <History className="h-5 w-5 text-zinc-400" />
              Relatórios
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
