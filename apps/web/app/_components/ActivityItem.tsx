'use client';

import { LucideIcon } from 'lucide-react';

interface ActivityItemProps {
  title: string;
  description: string;
  time: string;
  icon: LucideIcon;
  iconColor: 'emerald' | 'orange';
}

export function ActivityItem({ title, description, time, icon: Icon, iconColor }: ActivityItemProps) {
  const colors = {
    emerald: 'bg-emerald-100 text-emerald-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <div className="flex gap-5 group">
      <div className={`h-14 w-14 shrink-0 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 ${colors[iconColor]}`}>
        <Icon className="h-7 w-7" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-black text-gray-900 uppercase tracking-tight">{title}</p>
        <p className="text-xs text-gray-500 font-medium line-clamp-2 leading-relaxed">{description}</p>
        <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1.5">{time}</p>
      </div>
    </div>
  );
}
