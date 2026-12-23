'use client';

import { CreditCard, X } from 'lucide-react';

interface PaymentCardItemProps {
  final: string;
  bandeira: string;
  validade: string;
  onRemove?: () => void;
}

export function PaymentCardItem({ final, bandeira, validade, onRemove }: PaymentCardItemProps) {
  return (
    <div className="flex items-center justify-between p-6 rounded-3xl bg-zinc-50 border border-zinc-100 group">
      <div className="flex items-center gap-6">
        <div className="h-12 w-12 rounded-xl bg-white flex items-center justify-center shadow-sm">
          <CreditCard className="h-6 w-6 text-zinc-400" />
        </div>
        <div className="space-y-1">
          <p className="font-black text-zinc-900 uppercase tracking-tight">**** **** **** {final}</p>
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
            {bandeira} • expira em {validade}
          </p>
        </div>
      </div>
      {onRemove && (
        <button 
          onClick={onRemove}
          className="h-10 w-10 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-400 group-hover:bg-red-50 group-hover:text-red-500 transition-all cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
