'use client';

import { useState } from 'react';
import {
  X,
  ArrowUpRight,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { clsx } from 'clsx';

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

const TIPOS_PIX = [
  { id: 'CPF', label: 'CPF', placeholder: '000.000.000-00' },
  { id: 'EMAIL', label: 'E-mail', placeholder: 'seu@email.com' },
  { id: 'TELEFONE', label: 'Telefone', placeholder: '(11) 99999-9999' },
  { id: 'ALEATORIA', label: 'Aleatória', placeholder: 'Cole sua chave aleatória' },
] as const;

const VALORES_RAPIDOS = [20, 50, 100];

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
  onConfirm,
}: WithdrawModalProps) {
  const [tipoPix, setTipoPix] = useState<(typeof TIPOS_PIX)[number]['id']>('CPF');

  if (!isOpen) return null;

  const numericAmount = Number(amount) || 0;
  const maxAllowed = isVerified ? balance : Math.min(balance, 200);
  const tipoCfg = TIPOS_PIX.find((t) => t.id === tipoPix) || TIPOS_PIX[0];
  const podeSacar = Boolean(pixKey.trim()) && numericAmount >= 20 && numericAmount <= maxAllowed && !loading;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#050B14]/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0D192B] border border-slate-200 dark:border-white/[0.09] shadow-2xl shadow-black/50 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-5 border-b border-slate-100 dark:border-white/[0.06] flex items-start justify-between gap-4 bg-slate-50/70 dark:bg-[#091321]/60">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#16C784] shrink-0">
              <ArrowUpRight className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight leading-none">
                Sacar via PIX
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#8290A5] mt-1">
                Saldo disponível:{' '}
                <strong className="text-[#16C784] tabular-nums">
                  R$ {balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] flex items-center justify-center text-slate-500 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Tipo de Chave PIX */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8290A5]">
              Chave PIX de destino
            </label>
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#091321] border border-slate-200 dark:border-white/[0.07]">
              {TIPOS_PIX.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTipoPix(t.id)}
                  className={clsx(
                    'py-1.5 rounded-lg text-[11px] font-bold transition-colors',
                    tipoPix === t.id
                      ? 'bg-white dark:bg-[#16C784] text-slate-900 dark:text-[#091321] shadow-sm'
                      : 'text-slate-500 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-[#8290A5]" />
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                placeholder={tipoCfg.placeholder}
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-900 dark:text-[#F5F8FC] placeholder:text-slate-400 dark:placeholder:text-[#8290A5]/70 outline-none focus:border-[#16C784] focus:ring-4 focus:ring-[#16C784]/10 transition-all"
              />
            </div>
          </div>

          {/* Valor do Saque */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8290A5]">
                Valor do saque
              </label>
              <button
                type="button"
                onClick={() => setAmount(maxAllowed > 0 ? maxAllowed.toFixed(2) : '')}
                className="text-[11px] font-bold text-[#16C784] hover:underline"
              >
                Sacar tudo
              </button>
            </div>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[#16C784]">
                R$
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="w-full h-14 pl-12 pr-4 rounded-2xl bg-slate-50 dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-2xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums outline-none focus:border-[#16C784] focus:ring-4 focus:ring-[#16C784]/10 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>

            {/* Atalhos rápidos */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              {VALORES_RAPIDOS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(String(v))}
                  className={clsx(
                    'py-1.5 rounded-lg border text-xs font-bold transition-colors tabular-nums',
                    numericAmount === v
                      ? 'bg-[#16C784]/15 border-[#16C784]/45 text-[#16C784]'
                      : 'bg-slate-50 dark:bg-[#091321]/70 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#C5D0DF] hover:border-[#16C784]/40'
                  )}
                >
                  R$ {v}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmount(maxAllowed > 0 ? maxAllowed.toFixed(2) : '')}
                className="py-1.5 rounded-lg border bg-slate-50 dark:bg-[#091321]/70 border-slate-200 dark:border-white/[0.08] text-xs font-bold text-[#16C784] hover:border-[#16C784]/40 transition-colors"
              >
                Máx.
              </button>
            </div>
          </div>

          {/* Status de Verificação / Limite */}
          {isVerified ? (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#16C784]/10 border border-[#16C784]/25 text-[#16C784] text-xs font-semibold">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Conta verificada — saques sem limite de R$ 200,00.</span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-semibold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Conta sem KYC: limite de R$ 200,00 por saque.</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-red-500/12 border border-red-500/30 text-red-400 text-xs font-semibold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* CTA */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!podeSacar}
              onClick={onConfirm}
              className="w-full h-12 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-black text-sm shadow-lg shadow-[#16C784]/25 inline-flex items-center justify-center gap-2 transition-all disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processando saque...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmar saque{numericAmount >= 20 ? ` • R$ ${numericAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''}
                </>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-[#8290A5]">
              <Clock className="h-3.5 w-3.5" />
              Mínimo R$ 20,00 • Sem taxa de transferência via PIX
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
