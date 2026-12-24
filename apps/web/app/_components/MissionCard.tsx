'use client';

import Link from 'next/link';
import { MapPin, Clock, ShieldCheck, Zap, Navigation, ArrowRight, CheckCircle2 } from 'lucide-react';
import { clsx } from 'clsx';

interface MissionCardProps {
  id: string;
  title: string;
  category: string;
  location: string;
  value: number;
  timeLeft: string;
  urgency: 'high' | 'medium';
  status: string;
  isCliente: boolean;
  isVerified?: boolean;
  isGuaranteed?: boolean;
  distanciaKm?: number | null;
  highlighted?: boolean;
  compact?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  ABERTA: {
    label: 'Aberta',
    className: 'bg-[#16C784]/12 text-[#16C784] border-[#16C784]/25',
  },
  ACEITA: {
    label: 'Aceita',
    className: 'bg-sky-500/12 text-sky-400 border-sky-500/25',
  },
  EM_EXECUCAO: {
    label: 'Em execução',
    className: 'bg-amber-500/12 text-amber-400 border-amber-500/25',
  },
  AGUARDANDO_APROVACAO: {
    label: 'Aguardando aprovação',
    className: 'bg-purple-500/12 text-purple-400 border-purple-500/25',
  },
  EM_DISPUTA: {
    label: 'Em disputa',
    className: 'bg-red-500/12 text-red-400 border-red-500/25',
  },
  CONCLUIDA: {
    label: 'Concluída',
    className: 'bg-slate-500/12 text-slate-400 border-slate-500/25',
  },
  CANCELADA: {
    label: 'Cancelada',
    className: 'bg-zinc-500/12 text-zinc-400 border-zinc-500/25',
  },
};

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
  isGuaranteed = true,
  distanciaKm = null,
  highlighted = false,
  compact = false,
  onMouseEnter,
  onMouseLeave,
}: MissionCardProps) {
  const statusInfo = STATUS_MAP[status] ?? {
    label: status.replace(/_/g, ' '),
    className: 'bg-slate-500/12 text-slate-400 border-slate-500/25',
  };

  return (
    <Link
      href={`/missoes/${id}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={clsx(
        'group block rounded-2xl border bg-white dark:bg-[#101D30]/90 transition-all duration-200 relative overflow-hidden',
        compact ? 'p-4' : 'p-5',
        highlighted
          ? 'border-[#16C784] ring-2 ring-[#16C784]/25 shadow-lg shadow-[#16C784]/10'
          : 'border-slate-200/80 dark:border-white/[0.07] hover:border-[#16C784]/50 hover:shadow-lg dark:hover:shadow-black/30'
      )}
    >
      <div className="flex flex-col gap-3">
        {/* Top Row: Badges */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-[10px] font-bold text-slate-600 dark:text-[#C5D0DF] uppercase tracking-wider truncate">
              {category}
            </span>
            {urgency === 'high' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/12 text-red-400 border border-red-500/25 text-[10px] font-bold uppercase tracking-wider">
                <Zap className="h-3 w-3" />
                Urgente
              </span>
            )}
            {isVerified && (
              <span
                title="Cliente verificado"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/12 text-sky-400 border border-sky-500/25 text-[10px] font-bold"
              >
                <ShieldCheck className="h-3 w-3" />
                Verificado
              </span>
            )}
          </div>

          <span className={clsx('shrink-0 px-2 py-0.5 rounded-md border text-[10px] font-bold', statusInfo.className)}>
            {statusInfo.label}
          </span>
        </div>

        {/* Title & Meta */}
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC] group-hover:text-[#16C784] transition-colors leading-snug line-clamp-2">
            {title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-[#8290A5]">
            <span className="inline-flex items-center gap-1 min-w-0 truncate max-w-[230px]">
              <MapPin className="h-3.5 w-3.5 text-[#16C784] shrink-0" />
              <span className="truncate">{location}</span>
            </span>
            {typeof distanciaKm === 'number' && Number.isFinite(distanciaKm) && (
              <span className="inline-flex items-center gap-1 text-[#16C784] font-semibold">
                <Navigation className="h-3 w-3" />
                {distanciaKm < 1
                  ? `${Math.max(50, Math.round(distanciaKm * 1000))} m`
                  : `${distanciaKm.toFixed(1).replace('.', ',')} km`}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {timeLeft}
            </span>
          </div>
        </div>

        {/* Footer: Value & Action */}
        <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs font-bold text-[#16C784]">R$</span>
            <p className="text-2xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight tabular-nums leading-none">
              {Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            {isGuaranteed && (
              <span
                title="Pagamento protegido em Escrow"
                className="ml-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#16C784]"
              >
                <CheckCircle2 className="h-3 w-3" />
                Escrow
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-[#C5D0DF] group-hover:text-[#16C784] transition-colors shrink-0">
            {isCliente ? 'Gerenciar' : 'Ver rota'}
            <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function MissionCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/70 dark:border-white/[0.06] bg-white dark:bg-[#101D30]/70 p-5 space-y-3 animate-pulse">
      <div className="flex justify-between">
        <div className="h-5 w-24 bg-slate-200 dark:bg-white/[0.08] rounded-md" />
        <div className="h-5 w-16 bg-slate-200 dark:bg-white/[0.08] rounded-md" />
      </div>
      <div className="space-y-2">
        <div className="h-5 w-full bg-slate-200 dark:bg-white/[0.08] rounded-md" />
        <div className="h-3.5 w-2/3 bg-slate-200 dark:bg-white/[0.06] rounded" />
      </div>
      <div className="pt-3 border-t border-slate-100 dark:border-white/[0.05] flex justify-between items-center">
        <div className="h-7 w-24 bg-slate-200 dark:bg-white/[0.08] rounded-md" />
        <div className="h-4 w-16 bg-slate-200 dark:bg-white/[0.06] rounded" />
      </div>
    </div>
  );
}
