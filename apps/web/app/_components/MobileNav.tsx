'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Building2, Target,
  Wallet, 
  MessageSquare, 
  User 
} from 'lucide-react';
import { clsx } from 'clsx';

const mobileMenuItems = [
  { icon: LayoutDashboard, label: 'Início', href: '/painel' },
  { icon: Building2, label: 'Diárias', href: '/empresas' },
  { icon: Target, label: 'Missões', href: '/missoes' },
  { icon: MessageSquare, label: 'Chat', href: '/chat' },
  { icon: Wallet, label: 'Carteira', href: '/carteira' },
  { icon: User, label: 'Perfil', href: '/perfil' },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-4 left-4 right-4 z-50">
      <div className="bg-white/90 dark:bg-[#0D192B]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.08] rounded-2xl p-1.5 flex items-center justify-between shadow-2xl shadow-black/30">
        {mobileMenuItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex flex-col items-center justify-center flex-1 h-14 rounded-xl transition-all duration-200 relative',
                isActive ? 'text-[#16C784] bg-[#16C784]/10' : 'text-slate-400 dark:text-[#8290A5]'
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-bold mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
