'use client';

import { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';

interface ToggleItemProps {
  icon: LucideIcon;
  title: string;
  desc: string;
  active: boolean;
  onToggle: () => void;
}

export function ToggleItem({ icon: Icon, title, desc, active, onToggle }: ToggleItemProps) {
  return (
    <div className="flex items-center justify-between p-6 rounded-[2.5rem] bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900 hover:border-emerald-500/30 transition-all group">
      <div className="flex gap-6">
        <div className={clsx(
          "h-14 w-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-sm",
          active ? "bg-emerald-500 text-zinc-950 shadow-emerald-500/10" : "bg-zinc-50 dark:bg-zinc-900 text-zinc-400 group-hover:text-zinc-600"
        )}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="flex flex-col justify-center">
          <h4 className="font-black text-zinc-900 dark:text-zinc-100 uppercase tracking-tight text-sm leading-none mb-1.5">{title}</h4>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest">{desc}</p>
        </div>
      </div>
      
      <button 
        onClick={onToggle}
        className={clsx(
          "relative h-8 w-14 rounded-full transition-all duration-500 p-1 flex items-center",
          active ? "bg-emerald-500 shadow-lg shadow-emerald-500/20" : "bg-zinc-200 dark:bg-zinc-800"
        )}
      >
        <motion.div 
          initial={false}
          animate={{ x: active ? 24 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="h-6 w-6 rounded-full bg-white shadow-md flex items-center justify-center overflow-hidden"
        >
          {active && <div className="h-2 w-2 rounded-full bg-emerald-500" />}
        </motion.div>
      </button>
    </div>
  );
}
