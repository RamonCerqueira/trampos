'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Target, 
  Wallet, 
  MessageSquare, 
  User 
} from 'lucide-react';
import { clsx } from 'clsx';

const mobileMenuItems = [
  { icon: LayoutDashboard, label: 'Início', href: '/painel' },
  { icon: Target, label: 'Missões', href: '/missoes' },
  { icon: MessageSquare, label: 'Chat', href: '/chat' },
  { icon: Wallet, label: 'Carteira', href: '/carteira' },
  { icon: User, label: 'Perfil', href: '/perfil' },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-6 left-6 right-6 z-50">
      <div className="bg-white/80 dark:bg-zinc-950/80 backdrop-blur-2xl border border-zinc-200/50 dark:border-zinc-800 rounded-[2.5rem] p-2 flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
        {mobileMenuItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex flex-col items-center justify-center flex-1 h-16 rounded-[2rem] transition-all duration-300 relative",
                isActive ? "text-emerald-500 scale-110" : "text-zinc-400"
              )}
            >
              <item.icon className={clsx("h-6 w-6", isActive && "drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]")} />
              <span className={clsx("text-[8px] font-black uppercase tracking-widest mt-1", isActive ? "opacity-100" : "opacity-0 h-0")}>
                {item.label}
              </span>
              {isActive && (
                <div className="absolute -top-1 w-1 h-1 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,1)]"></div>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
