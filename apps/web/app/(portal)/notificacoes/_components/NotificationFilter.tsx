'use client';

import { clsx } from 'clsx';

interface NotificationFilterProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function NotificationFilter({ activeTab, setActiveTab }: NotificationFilterProps) {
  const tabs = [
    { id: 'ALL', label: 'Tudo' },
    { id: 'MISSION', label: 'Missões' },
    { id: 'WALLET', label: 'Financeiro' },
    { id: 'SYSTEM', label: 'Segurança' },
  ];

  return (
    <div className="flex items-center gap-2 p-1.5 bg-zinc-100 dark:bg-zinc-900/50 backdrop-blur-xl rounded-2xl w-fit border border-zinc-200 dark:border-zinc-800">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={clsx(
            "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300",
            activeTab === tab.id
              ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-lg shadow-black/5"
              : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
