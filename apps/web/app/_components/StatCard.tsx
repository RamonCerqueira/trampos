'use client';

import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  color: 'emerald' | 'orange' | 'zinc';
}

export function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  const colors = {
    emerald: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    orange: 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400',
    zinc: 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400',
  };

  // Lógica de cor dinâmica para o valor baseada no conteúdo
  const valueColor = 
    value === 'Pendente' ? 'text-orange-500' : 
    value === 'Verificado' ? 'text-emerald-500' : 
    'text-zinc-900 dark:text-zinc-100';

  return (
    <div className="rounded-[2.5rem] border border-zinc-100/50 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm transition-all hover:shadow-2xl hover:shadow-zinc-200/50 dark:hover:shadow-black/50 hover:-translate-y-1">
      <div className={`inline-flex rounded-2xl p-4 mb-6 transition-transform group-hover:scale-110 ${colors[color]}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div className="space-y-1.5">
        <p className="text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.2em]">{title}</p>
        <p className={`text-3xl font-black tracking-tighter leading-none ${valueColor}`}>
          {value}
        </p>
      </div>
    </div>
  );
}
