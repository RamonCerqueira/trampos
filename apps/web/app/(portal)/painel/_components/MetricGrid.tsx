'use client';

import { TrendingUp, Clock, Star, CheckCircle2, LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

interface MetricData {
  ganhosMensais: string;
  emExecucao: number;
  taxaExito: string;
  reputacao: string;
}

interface Props {
  data: MetricData;
}

export function MetricGrid({ data }: Props) {
  const metrics = [
    { 
      label: 'Ganhos Acumulados', 
      value: `R$ ${data.ganhosMensais}`, 
      trend: 'Histórico Total', 
      icon: TrendingUp, 
      color: 'emerald' as const 
    },
    { 
      label: 'Operações Ativas', 
      value: data.emExecucao.toString(), 
      trend: 'No Radar', 
      icon: Clock, 
      color: 'amber' as const 
    },
    { 
      label: 'Reputação Global', 
      value: data.reputacao, 
      trend: 'Score Elite', 
      icon: Star, 
      color: 'blue' as const 
    },
    { 
      label: 'Taxa de Entrega', 
      value: data.taxaExito, 
      trend: 'SLA Cumprido', 
      icon: CheckCircle2, 
      color: 'emerald' as const 
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {metrics.map((m, i) => (
        <div key={i} className="group relative p-8 bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900 rounded-[2.5rem] hover:border-emerald-500/30 transition-all hover:shadow-2xl hover:shadow-emerald-500/5">
          <div className="flex items-center justify-between mb-6">
            <div className={clsx(
              "h-12 w-12 rounded-2xl flex items-center justify-center shadow-inner transition-transform group-hover:scale-110",
              m.color === 'emerald' && "bg-emerald-500/10 text-emerald-500",
              m.color === 'blue' && "bg-blue-500/10 text-blue-500",
              m.color === 'amber' && "bg-amber-500/10 text-amber-500"
            )}>
              <m.icon className="h-6 w-6" />
            </div>
            <span className="text-[9px] font-black px-3 py-1 rounded-full bg-zinc-50 dark:bg-zinc-900 text-zinc-500 uppercase tracking-widest border border-zinc-100 dark:border-zinc-800">
              {m.trend}
            </span>
          </div>
          
          <div className="space-y-1">
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{m.label}</p>
            <p className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter">{m.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
