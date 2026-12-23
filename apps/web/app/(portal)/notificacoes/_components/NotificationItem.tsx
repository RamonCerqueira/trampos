'use client';

import { 
  LucideIcon, 
  ChevronRight, 
  Trash2, 
  MoreVertical 
} from 'lucide-react';
import { clsx } from 'clsx';

interface NotificationItemProps {
  id: string | number;
  type: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
  icon: LucideIcon;
  color: string;
  onDelete: (id: string | number) => void;
  onView: (id: string | number) => void;
}

export function NotificationItem({ 
  id, 
  type, 
  title, 
  description, 
  time, 
  unread, 
  icon: Icon, 
  color,
  onDelete,
  onView
}: NotificationItemProps) {
  return (
    <div className={clsx(
      "group relative p-8 flex flex-col md:flex-row md:items-center gap-6 transition-all border-b border-zinc-50 dark:border-zinc-900/50 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 overflow-hidden",
      unread ? "bg-emerald-500/[0.01]" : "bg-white dark:bg-zinc-950"
    )}>
      {/* Active Indicator Glow */}
      {unread && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 shadow-[2px_0_15px_rgba(16,185,129,0.4)]"></div>
      )}

      <div className={clsx(
        "h-16 w-16 rounded-[1.5rem] flex items-center justify-center shrink-0 shadow-inner relative transition-transform duration-500 group-hover:scale-110",
        color === 'blue' && "bg-blue-500/10 text-blue-500",
        color === 'purple' && "bg-purple-500/10 text-purple-500",
        color === 'emerald' && "bg-emerald-500/10 text-emerald-500",
        color === 'amber' && "bg-amber-500/10 text-amber-500",
        color === 'indigo' && "bg-indigo-500/10 text-indigo-500",
      )}>
        <Icon className="h-7 w-7" />
        {unread && (
           <span className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-emerald-500 rounded-full border-2 border-white dark:border-zinc-950 animate-pulse"></span>
        )}
      </div>

      <div className="flex-1 space-y-2 relative z-10">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
             <h3 className={clsx(
               "text-lg font-black tracking-tight leading-none transition-colors",
               unread ? "text-zinc-900 dark:text-white" : "text-zinc-500 dark:text-zinc-400"
             )}>
               {title}
             </h3>
             <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{time}</p>
          </div>
        </div>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium leading-relaxed max-w-2xl">
          {description}
        </p>
      </div>

      <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-all duration-300 md:pl-6">
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(id); }}
          className="h-12 w-12 flex items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 hover:text-red-500 transition-all active:scale-95"
        >
          <Trash2 className="h-5 w-5" />
        </button>
        <button 
          onClick={() => onView(id)}
          className="h-12 w-12 flex items-center justify-center rounded-2xl bg-zinc-900 dark:bg-zinc-800 text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xl"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
