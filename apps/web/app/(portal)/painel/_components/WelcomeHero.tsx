'use client';

import Link from 'next/link';
import { ShieldCheck, Plus, Compass, Wallet } from 'lucide-react';

interface WelcomeHeroProps {
  userName: string;
  balance: string;
  activeCount: number;
  userType?: string;
  verificado?: boolean;
}

export function WelcomeHero({ userName, balance, activeCount, userType, verificado }: WelcomeHeroProps) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const isExecutor = userType === 'EXECUTOR';

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F1E34] via-[#0B1729] to-[#091321] p-7 md:p-10 text-[#F5F8FC] border border-white/[0.08] shadow-2xl shadow-black/25">
      {/* Glows sutis na identidade da marca */}
      <div className="absolute -top-28 -right-24 w-80 h-80 bg-[#16C784]/15 blur-[110px] rounded-full pointer-events-none" />
      <div className="absolute -bottom-28 -left-20 w-72 h-72 bg-[#54F5B0]/8 blur-[100px] rounded-full pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
        <div className="space-y-5 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#16C784]/10 rounded-full border border-[#16C784]/25">
            <span className="h-2 w-2 rounded-full bg-[#16C784]" />
            <span className="text-[11px] font-bold text-[#54F5B0] tracking-wide">
              {verificado ? 'Conta Verificada • Comissão Elite 5%' : 'Escrow Ativo • Pagamento Protegido'}
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              {greeting}, <span className="text-[#16C784]">{userName.split(' ')[0]}</span>
            </h1>
            <p className="text-[#8290A5] text-sm md:text-base leading-relaxed">
              Você tem{' '}
              <span className="text-[#F5F8FC] font-bold">
                {activeCount} {activeCount === 1 ? 'missão' : 'missões'}
              </span>{' '}
              em andamento agora. Acompanhe entregas, saldo em custódia e oportunidades próximas.
            </p>
          </div>

          {/* CTAs reais e com contraste alto */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isExecutor ? (
              <>
                <Link
                  href="/missoes"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-sm transition-all shadow-[0_8px_24px_rgba(22,199,132,0.28)] active:scale-[0.98]"
                >
                  <Compass className="h-4 w-4" />
                  Explorar Missões
                </Link>
                <Link
                  href="/carteira"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-[#F5F8FC] border border-white/10 font-semibold text-sm transition-all"
                >
                  <Wallet className="h-4 w-4 text-[#16C784]" />
                  Minha Carteira
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/missoes/criar"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-sm transition-all shadow-[0_8px_24px_rgba(22,199,132,0.28)] active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  Nova Missão
                </Link>
                <Link
                  href="/missoes"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-[#F5F8FC] border border-white/10 font-semibold text-sm transition-all"
                >
                  <Compass className="h-4 w-4 text-[#16C784]" />
                  Explorar Radar
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Card de Saldo Fintech */}
        <Link
          href="/carteira"
          className="w-full lg:w-auto min-w-[260px] flex flex-col justify-between gap-2 bg-[#101D30]/85 hover:bg-[#14253D] backdrop-blur-xl p-6 rounded-2xl border border-white/10 hover:border-[#16C784]/40 transition-all group"
        >
          <p className="text-[11px] font-bold text-[#8290A5] uppercase tracking-[0.18em]">
            Capital Disponível
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-[#16C784]">R$</span>
            <p className="text-4xl font-black tracking-tight text-[#F5F8FC] tabular-nums">{balance}</p>
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-white/[0.07] text-[#54F5B0] font-semibold text-xs">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Saque via PIX ativo</span>
          </div>
        </Link>
      </div>
    </div>
  );
}
