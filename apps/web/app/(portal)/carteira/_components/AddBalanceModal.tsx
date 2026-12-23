'use client';

import { X, QrCode, Copy, CheckCircle2, Zap, Plus, Loader2, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../../_lib/api';

interface AddBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAmount?: number;
  onSuccess?: (novoSaldo?: number) => void;
}

interface DepositoResposta {
  status: 'PENDENTE' | 'APROVADO';
  txId: string;
  provedor: string;
  saldo?: number;
  qrCode?: string;
  qrCodeBase64?: string;
  qrCodeUrl?: string;
  expiraEm?: string;
}

export function AddBalanceModal({
  isOpen,
  onClose,
  initialAmount,
  onSuccess,
}: AddBalanceModalProps) {
  const [copied, setCopied] = useState(false);
  const [step, setStep] = useState<'amount' | 'pix' | 'approved'>('amount');
  const [amount, setAmount] = useState(initialAmount ? String(Math.max(10, Math.ceil(initialAmount))) : '50');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deposito, setDeposito] = useState<DepositoResposta | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('amount');
      setError(null);
      setDeposito(null);
      setCopied(false);
      if (initialAmount && initialAmount > 0) {
        setAmount(String(Math.max(10, Number(initialAmount.toFixed(2)))));
      }
    }
  }, [isOpen, initialAmount]);

  const handleGeneratePix = async () => {
    const valorNum = Number(amount);
    if (!Number.isFinite(valorNum) || valorNum < 10) {
      setError('O valor mínimo para depósito via PIX é R$ 10,00.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const resp = await apiFetch<DepositoResposta>('/api/carteira/depositar', {
        method: 'POST',
        body: JSON.stringify({ valor: valorNum }),
      });

      setDeposito(resp);

      if (resp.status === 'APROVADO') {
        setStep('approved');
        onSuccess?.(resp.saldo);
      } else {
        setStep('pix');
      }
    } catch (err: any) {
      setError(err?.message ?? 'Não foi possível gerar a cobrança PIX.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!deposito?.qrCode) return;
    navigator.clipboard.writeText(deposito.qrCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[3.5rem] p-10 md:p-14 space-y-8 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] relative animate-in zoom-in-95 duration-300">
        <button
          onClick={onClose}
          aria-label="Fechar modal"
          className="absolute top-10 right-10 h-12 w-12 rounded-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
        >
          <X className="h-6 w-6" />
        </button>

        <div className="space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
            <Plus className="h-6 w-6" />
          </div>
          <h2 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">
            Adicionar Saldo
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-sm">
            Abasteça sua conta instantaneamente via PIX.
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-bold border border-red-100 dark:border-red-500/20">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 'amount' && (
          <div className="space-y-8">
            <div className="grid grid-cols-3 gap-3">
              {['50', '100', '200', '500'].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val)}
                  className={`h-14 rounded-2xl border-2 font-black text-sm transition-all ${
                    amount === val
                      ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600'
                      : 'border-zinc-100 dark:border-zinc-800 text-zinc-400'
                  }`}
                >
                  R$ {val}
                </button>
              ))}
              <div className="relative col-span-2">
                <input
                  type="number"
                  min={10}
                  step="0.01"
                  value={amount}
                  placeholder="Outro valor"
                  className="w-full h-14 px-4 rounded-2xl border-2 border-zinc-100 dark:border-zinc-800 bg-transparent text-sm font-black outline-none focus:border-emerald-500 dark:text-white"
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGeneratePix}
              className="w-full h-16 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-2xl font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl flex items-center justify-center gap-3 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Gerando PIX...
                </>
              ) : (
                'Gerar QR Code PIX'
              )}
            </button>
          </div>
        )}

        {step === 'pix' && deposito && (
          <div className="space-y-6 flex flex-col items-center">
            <div className="p-6 bg-white rounded-[2rem] border-4 border-zinc-50 shadow-inner">
              {deposito.qrCodeBase64 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`data:image/png;base64,${deposito.qrCodeBase64}`}
                  alt="QR Code PIX"
                  className="h-48 w-48 object-contain"
                />
              ) : deposito.qrCodeUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={deposito.qrCodeUrl}
                  alt="QR Code PIX"
                  className="h-48 w-48 object-contain"
                />
              ) : (
                <QrCode className="h-48 w-48 text-zinc-900" />
              )}
            </div>

            <div className="w-full space-y-4">
              <button
                type="button"
                onClick={handleCopy}
                className="w-full h-16 rounded-2xl border-2 border-zinc-100 dark:border-zinc-800 flex items-center justify-between px-6 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all"
              >
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                  {copied ? 'Código PIX Copiado!' : 'PIX Copia e Cola'}
                </span>
                {copied ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                ) : (
                  <Copy className="h-5 w-5 text-zinc-300" />
                )}
              </button>

              <div className="flex items-center gap-3 p-5 rounded-[2rem] bg-emerald-50 dark:bg-emerald-500/5 text-emerald-600 border border-emerald-100 dark:border-emerald-500/20">
                <Zap className="h-5 w-5 animate-pulse shrink-0" />
                <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">
                  Aguardando confirmação ({deposito.provedor}). Assim que o PIX for pago, seu saldo atualiza automaticamente.
                </p>
              </div>
            </div>
          </div>
        )}

        {step === 'approved' && deposito && (
          <div className="space-y-6 flex flex-col items-center text-center py-4">
            <div className="h-20 w-20 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="h-12 w-12" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-zinc-900 dark:text-white uppercase tracking-tight">
                Saldo Creditado!
              </h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium">
                Depósito de R$ {Number(amount).toFixed(2)} confirmado ({deposito.provedor}).
                {typeof deposito.saldo === 'number' && ` Novo saldo: R$ ${deposito.saldo.toFixed(2)}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full h-14 bg-emerald-500 text-zinc-950 rounded-2xl font-black uppercase tracking-widest hover:bg-emerald-400 transition-colors"
            >
              Continuar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
