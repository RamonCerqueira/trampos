'use client';

import { Zap, ArrowUpRight, ShieldCheck } from 'lucide-react';

interface WelcomeHeroProps {
  userName: string;
  balance: string;
  activeCount: number;
}

export function WelcomeHero({ userName, balance, activeCount }: WelcomeHeroProps) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className="relative group overflow-hidden rounded-[3.5rem] bg-zinc-950 dark:bg-black p-10 md:p-16 text-white border border-white/5 shadow-2xl shadow-black/20">
      {/* Background Orbs */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/20 blur-[120px] rounded-full animate-pulse"></div>
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-500/10 blur-[120px] rounded-full"></div>
      <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5 pointer-events-none"></div>

      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-12">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-4 py-2 bg-emerald-500/10 rounded-full w-fit border border-emerald-500/20">
            <Zap className="h-4 w-4 text-emerald-400 animate-pulse" />
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Sua conta está no topo hoje</span>
          </div>
          
          <div className="space-y-2">
            <h1 className="text-4xl md:text-6xl font-black tracking-tighter leading-tight uppercase">
              {greeting}, <span className="text-emerald-500">{userName.split(' ')[0]}</span>
            </h1>
            <p className="text-zinc-500 font-medium text-lg max-w-md">
              Você tem <span className="text-white font-bold">{activeCount} missões</span> em andamento agora. Pronto para o próximo trampo?
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 bg-white/5 backdrop-blur-3xl p-8 rounded-[2.5rem] border border-white/10 shadow-inner">
           <p className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em]">Capital Disponível</p>
           <div className="flex items-baseline gap-3">
              <span className="text-2xl font-black text-emerald-500">R$</span>
              <p className="text-5xl font-black tracking-tighter">{balance}</p>
           </div>
           <div className="flex items-center gap-2 mt-2 text-emerald-400/80 font-bold text-[10px] uppercase tracking-widest">
              <ShieldCheck className="h-4 w-4" />
              Saque Instantâneo Ativo
           </div>
        </div>
      </div>

      <button className="absolute bottom-10 right-10 md:relative md:bottom-0 md:right-0 mt-8 h-14 w-14 md:h-16 md:w-16 rounded-2xl bg-white text-zinc-950 flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-xl shadow-white/10">
        <ArrowUpRight className="h-8 w-8" />
      </button>
    </div>
  );
}
