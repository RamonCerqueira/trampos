'use client';

import { TrendingUp, Clock, Star, CheckCircle2 } from 'lucide-react';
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
      label: 'Volume Movimentado',
      value: `R$ ${data.ganhosMensais}`,
      trend: 'Concluídas',
      icon: TrendingUp,
      color: 'emerald' as const,
    },
    {
      label: 'Operações Ativas',
      value: data.emExecucao.toString(),
      trend: 'Em andamento',
      icon: Clock,
      color: 'amber' as const,
    },
    {
      label: 'Reputação',
      value: `${data.reputacao}/5`,
      trend: 'Avaliação média',
      icon: Star,
      color: 'sky' as const,
    },
    {
      label: 'Taxa de Conclusão',
      value: data.taxaExito,
      trend: 'Histórico',
      icon: CheckCircle2,
      color: 'emerald' as const,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {metrics.map((m, i) => (
        <div
          key={i}
          className="group p-6 bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl hover:border-[#16C784]/40 transition-all shadow-sm dark:shadow-lg dark:shadow-black/20"
        >
          <div className="flex items-center justify-between mb-5">
            <div
              className={clsx(
                'h-11 w-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105',
                m.color === 'emerald' && 'bg-[#16C784]/12 text-[#16C784]',
                m.color === 'sky' && 'bg-sky-500/12 text-sky-400',
                m.color === 'amber' && 'bg-amber-500/12 text-amber-400'
              )}
            >
              <m.icon className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-[#8290A5] border border-slate-200/60 dark:border-white/[0.06]">
              {m.trend}
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 dark:text-[#8290A5]">{m.label}</p>
            <p className="text-2xl md:text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight tabular-nums">
              {m.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
