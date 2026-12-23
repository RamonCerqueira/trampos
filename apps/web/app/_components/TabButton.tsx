'use client';

import { LucideIcon, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: LucideIcon;
  label: string;
}

export function TabButton({ active, onClick, icon: Icon, label }: TabButtonProps) {
  return (
    <button 
      onClick={onClick}
      className={clsx(
        "flex items-center justify-between w-full p-4 rounded-2xl transition-all duration-300 group relative overflow-hidden",
        active 
          ? "bg-zinc-900 dark:bg-zinc-800 text-white shadow-xl shadow-zinc-200 dark:shadow-none" 
          : "bg-white dark:bg-zinc-950 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900 border border-zinc-100 dark:border-zinc-900"
      )}
    >
      <div className="flex items-center gap-4 relative z-10">
        <div className={clsx(
          "h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-500",
          active 
            ? "bg-emerald-500 text-zinc-950 rotate-3 scale-110 shadow-lg shadow-emerald-500/20" 
            : "bg-zinc-50 dark:bg-zinc-900 text-zinc-400 group-hover:text-emerald-500"
        )}>
          <Icon className="h-5 w-5" />
        </div>
        <span className={clsx(
          "font-black uppercase tracking-[0.1em] text-[10px] transition-all",
          active ? "translate-x-1" : "group-hover:translate-x-0.5"
        )}>
          {label}
        </span>
      </div>
      <ChevronRight className={clsx(
        "h-4 w-4 transition-all duration-500", 
        active ? "opacity-100 translate-x-0 text-emerald-500" : "opacity-0 -translate-x-4"
      )} />
      
      {active && (
        <div className="absolute top-0 right-0 h-full w-1 bg-emerald-500 rounded-l-full shadow-[0_0_20px_rgba(16,185,129,0.5)]"></div>
      )}
    </button>
  );
}
