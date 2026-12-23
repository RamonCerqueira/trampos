'use client';

import { Mail, Phone, ShieldAlert, Lock, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';

interface SecurityDataCardProps {
  email: string;
  phone: string;
  isStranger: boolean;
  onUnlock?: () => void;
}

export function SecurityDataCard({ email, phone, isStranger, onUnlock }: SecurityDataCardProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-[3rem] shadow-sm space-y-6 relative overflow-hidden">
      <div className="flex items-center justify-between">
         <h3 className="font-black text-zinc-900 dark:text-white uppercase tracking-tighter flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-emerald-500" />
            Dados de Contato
         </h3>
         {isStranger && (
            <span className="px-3 py-1 rounded-lg bg-orange-500/10 text-orange-500 text-[9px] font-black uppercase tracking-widest border border-orange-500/20">
               Protegido
            </span>
         )}
      </div>

      <div className="space-y-4">
        {/* Email Row */}
        <div className="flex items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl relative group">
           <div className="h-10 w-10 rounded-xl bg-white dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
              <Mail className="h-5 w-5" />
           </div>
           <div className={clsx("flex-1 transition-all duration-700", isStranger && "blur-md select-none opacity-40")}>
              <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-1">E-mail Corporativo</p>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">{email}</p>
           </div>
           {isStranger && <Lock className="absolute right-6 h-4 w-4 text-zinc-300" />}
        </div>

        {/* Phone Row */}
        <div className="flex items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl relative group">
           <div className="h-10 w-10 rounded-xl bg-white dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
              <Phone className="h-5 w-5" />
           </div>
           <div className={clsx("flex-1 transition-all duration-700", isStranger && "blur-md select-none opacity-40")}>
              <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-1">WhatsApp / Contato</p>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">{phone || 'Aguardando verificação'}</p>
           </div>
           {isStranger && <Lock className="absolute right-6 h-4 w-4 text-zinc-300" />}
        </div>
      </div>

      {isStranger && (
        <div className="p-6 bg-zinc-950 dark:bg-black rounded-3xl text-center space-y-4">
           <p className="text-xs text-zinc-400 font-medium leading-relaxed">
             Para garantir sua segurança e a do executor, os dados de contato são liberados apenas após a <span className="text-white font-bold italic">Aprovação da Missão</span>.
           </p>
           <button 
             onClick={onUnlock}
             className="w-full py-3 rounded-xl bg-white text-zinc-950 font-black text-[10px] uppercase tracking-widest hover:bg-emerald-500 transition-all active:scale-95 flex items-center justify-center gap-2"
           >
              <ShieldCheck className="h-4 w-4" />
              Saber mais sobre proteção
           </button>
        </div>
      )}
    </div>
  );
}
