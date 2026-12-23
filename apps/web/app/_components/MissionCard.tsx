'use client';

import Link from 'next/link';
import { MapPin, Clock, Target, ShieldCheck, Check } from 'lucide-react';

interface MissionCardProps {
  id: string;
  title: string;
  category: string;
  location: string;
  value: string;
  timeLeft: string;
  urgency: 'high' | 'medium';
  status: string;
  isCliente: boolean;
  isVerified?: boolean;
  isGuaranteed?: boolean;
}

export function MissionCard({ 
  id, 
  title, 
  category, 
  location, 
  value, 
  timeLeft, 
  urgency, 
  status, 
  isCliente,
  isVerified = false,
  isGuaranteed = true
}: MissionCardProps) {
  const urgencyColors = {
    high: 'bg-red-50 dark:bg-red-500/10 text-red-500',
    medium: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500',
  };

  const statusLabels: any = {
    'ABERTA': { label: 'Aberto', color: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600' },
    'ACEITA': { label: 'Em Negociação', color: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600' },
    'EM_EXECUCAO': { label: 'Em Execução', color: 'bg-orange-50 dark:bg-orange-500/10 text-orange-600' },
  };

  return (
    <Link href={`/missoes/${id}`} className="group block rounded-[2.5rem] border border-zinc-100/50 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-8 shadow-sm transition-all duration-500 hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.15)] dark:hover:shadow-black/60 hover:-translate-y-2 cursor-pointer relative overflow-hidden group/card">
      {/* Visual Accents */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/[0.03] blur-3xl rounded-full -mr-10 -mt-10 group-hover/card:bg-emerald-500/[0.08] transition-colors"></div>
      
      <div className="flex flex-col gap-6 relative z-10">
        {/* Header: Categoria e Urgência */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-4 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">{category}</span>
            {isVerified && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30">
                <ShieldCheck className="h-3 w-3" />
                <span className="text-[9px] font-black uppercase">Verificado</span>
              </div>
            )}
          </div>
          <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${urgencyColors[urgency]}`}>
            {urgency === 'high' ? '🔥 Urgente' : 'Normal'}
          </span>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h3 className="text-2xl font-black text-zinc-900 dark:text-white group-hover/card:text-emerald-500 transition-colors tracking-tighter leading-tight line-clamp-2">
            {title}
          </h3>
          <div className="flex items-center gap-4 text-[11px] text-zinc-400 font-bold uppercase tracking-wider">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-500" />
              <span>{location}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-orange-500" />
              <span>{timeLeft}</span>
            </div>
          </div>
        </div>

        {/* Footer: Valor e Status */}
        <div className="pt-6 border-t border-zinc-50 dark:border-zinc-800/50 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest mb-1">Valor da Missão</span>
            <p className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter">{value}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {isGuaranteed && (
              <div className="flex items-center gap-1.5 text-[9px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-500/20">
                <Check className="h-3 w-3" />
                Pagamento Garantido
              </div>
            )}
            {isCliente && statusLabels[status] && (
              <span className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${statusLabels[status].color}`}>
                {statusLabels[status].label}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export function MissionCardSkeleton() {
  return (
    <div className="rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-8 shadow-sm space-y-6 animate-pulse">
      <div className="flex justify-between">
        <div className="h-6 w-24 bg-zinc-100 dark:bg-zinc-900 rounded-xl"></div>
        <div className="h-6 w-20 bg-zinc-100 dark:bg-zinc-900 rounded-xl"></div>
      </div>
      <div className="space-y-3">
        <div className="h-8 w-full bg-zinc-100 dark:bg-zinc-900 rounded-xl"></div>
        <div className="h-4 w-2/3 bg-zinc-100 dark:bg-zinc-900 rounded-lg"></div>
      </div>
      <div className="pt-6 border-t border-zinc-50 dark:border-zinc-800 flex justify-between items-end">
        <div className="space-y-2">
          <div className="h-3 w-16 bg-zinc-100 dark:bg-zinc-900 rounded"></div>
          <div className="h-8 w-28 bg-zinc-100 dark:bg-zinc-900 rounded-xl"></div>
        </div>
        <div className="h-6 w-32 bg-zinc-100 dark:bg-zinc-900 rounded-full"></div>
      </div>
    </div>
  );
}
