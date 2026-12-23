'use client';

import { X, ArrowUpRight, CreditCard, Zap, Clock, ShieldAlert, Loader2 } from 'lucide-react';

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  pixKey: string;
  setPixKey: (val: string) => void;
  amount: string;
  setAmount: (val: string) => void;
  balance: number;
  isVerified?: boolean;
  loading?: boolean;
  error?: string | null;
  onConfirm: () => void;
}

export function WithdrawModal({
  isOpen,
  onClose,
  pixKey,
  setPixKey,
  amount,
  setAmount,
  balance,
  isVerified = false,
  loading = false,
  error = null,
  onConfirm
}: WithdrawModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl animate-in fade-in duration-500">
       <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[3.5rem] p-10 md:p-14 space-y-10 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] relative animate-in zoom-in-95 duration-500">
          <button 
            onClick={onClose}
            className="absolute top-10 right-10 h-12 w-12 rounded-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
          
          <div className="space-y-3">
             <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
                <ArrowUpRight className="h-6 w-6" />
             </div>
             <h2 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Saque Instantâneo</h2>
             <p className="text-zinc-500 dark:text-zinc-400 font-medium">O dinheiro na sua conta em segundos via PIX.</p>
          </div>

          <div className="space-y-8">
             <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-2">Sua Chave PIX</label>
                <div className="relative group">
                  <CreditCard className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-300 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="text" 
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="CPF, E-mail ou Telefone"
                    className="w-full h-16 pl-16 pr-6 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 outline-none focus:border-emerald-500/50 focus:ring-8 focus:ring-emerald-500/5 transition-all font-bold dark:text-white"
                  />
                </div>
             </div>

             <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-2">Quanto deseja sacar?</label>
                <div className="relative group">
                   <span className="absolute left-8 top-1/2 -translate-y-1/2 font-black text-2xl text-emerald-500">R$</span>
                   <input 
                    type="number" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full h-20 pl-20 pr-8 rounded-3xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 outline-none focus:border-emerald-500/50 focus:ring-8 focus:ring-emerald-500/5 transition-all font-black text-3xl tracking-tighter dark:text-white"
                  />
                </div>
                <div className="flex justify-between px-2">
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Disponível: R$ {balance.toFixed(2)}</p>
                  <button 
                    onClick={() => setAmount(balance.toString())}
                    className="text-[10px] font-black text-emerald-500 uppercase tracking-widest hover:underline"
                  >
                    Sacar Tudo
                  </button>
                </div>
             </div>

             {error && (
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-bold border border-red-100 dark:border-red-500/20">
                  <ShieldAlert className="h-5 w-5 shrink-0" />
                  <span>{error}</span>
                </div>
             )}

             {!isVerified && (
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[11px] font-bold border border-amber-100 dark:border-amber-500/20">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>Conta sem KYC: limite de R$ 200,00 por saque (mínimo R$ 20,00).</span>
                </div>
             )}

             <div className="pt-4 space-y-4">
                <button 
                  type="button"
                  disabled={loading}
                  onClick={onConfirm}
                  className="w-full h-20 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-[2rem] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-zinc-900/20 dark:shadow-white/10 flex items-center justify-center gap-3 text-lg disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Zap className="h-6 w-6" />}
                  {loading ? 'Processando...' : 'Confirmar Saque'}
                </button>
                
                <div className="flex items-center justify-center gap-2 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                  <Clock className="h-4 w-4" />
                  Saque mínimo: R$ 20,00 • Via PIX
                </div>
             </div>
          </div>
       </div>
    </div>
  );
}
