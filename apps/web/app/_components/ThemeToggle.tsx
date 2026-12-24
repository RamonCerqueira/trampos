'use client';

import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Evita erro de hidratação (client-side only)
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  const themes = [
    { id: 'light', icon: Sun, label: 'Claro' },
    { id: 'dark', icon: Moon, label: 'Escuro' },
    { id: 'system', icon: Monitor, label: 'Sistema' },
  ];

  return (
    <div className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-[#101D30] rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
      {themes.map((t) => {
        const Icon = t.icon;
        const isActive = theme === t.id;

        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            className={`
              relative flex items-center justify-center h-8 w-8 rounded-lg transition-colors duration-200
              ${isActive ? 'text-[#16C784]' : 'text-slate-400 dark:text-[#8290A5] hover:text-slate-700 dark:hover:text-[#F5F8FC]'}
            `}
            title={t.label}
          >
            {isActive && (
              <motion.div
                layoutId="activeTheme"
                className="absolute inset-0 bg-white dark:bg-[#091321] rounded-lg shadow-sm border border-slate-200/60 dark:border-white/10"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
              />
            )}
            <Icon className="h-4 w-4 relative z-10" />
          </button>
        );
      })}
    </div>
  );
}
