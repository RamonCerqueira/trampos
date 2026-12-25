'use client';

import { X, QrCode, Copy, CheckCircle2, Plus, Loader2, AlertCircle, Clock, ShieldCheck } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { clsx } from 'clsx';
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

const VALORES_RAPIDOS = [20, 50, 100, 200];

export function AddBalanceModal({
  isOpen,
  onClose,
  initialAmount,
  onSuccess,
}: AddBalanceModalProps) {
  const [amount, setAmount] = useState(initialAmount ? String(initialAmount) : '50');
  const [step, setStep] = useState<'VALOR' | 'QRCODE' | 'SUCESSO'>('VALOR');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deposito, setDeposito] = useState<DepositoResposta | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAmount(initialAmount && initialAmount > 0 ? String(Number(initialAmount.toFixed(2))) : '50');
      setStep('VALOR');
      setError(null);
      setDeposito(null);
      setCopied(false);
      chave.current='';
    }
  }, [isOpen, initialAmount]);

  const chave=useRef('');
  useEffect(()=>{
    if(!isOpen || !deposito || deposito.provedor!=='stripe'||step!=='QRCODE')return;
    let ativo=true;
    const timer=setInterval(async()=>{
      try{
        const status=await apiFetch<{pago:boolean}>('/api/carteira/depositar?id='+encodeURIComponent(deposito.txId));
        if(ativo && status.pago){ativo=false;setStep('SUCESSO');onSuccess?.();}
      }catch{ /* Reconsultar após falhas transitórias. */ }
    },5000);
    return ()=>{ativo=false;clearInterval(timer)};
  },[deposito,isOpen,step,onSuccess]);
  if (!isOpen) return null;

  const numericAmount = Number(amount) || 0;

  const handleGeneratePix = async () => {
    if (!Number.isFinite(numericAmount) || numericAmount < 10) {
      setError('O valor mínimo para recarga via PIX é R$ 10,00.');
      return;
    }
    if(!chave.current.startsWith(numericAmount+':'))chave.current=numericAmount+':'+crypto.randomUUID();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DepositoResposta>('/api/carteira/depositar', {
        method: 'POST',
        body: JSON.stringify({ valor: numericAmount, idempotencyKey:chave.current }),
      });
      setDeposito(res);
      if (res.status === 'APROVADO') {
        setStep('SUCESSO');
        onSuccess?.(res.saldo);
      } else {
        setStep('QRCODE');
      }
    } catch (e: any) {
      setError(e?.message ?? 'Erro ao gerar cobrança PIX.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!deposito?.qrCode) return;
    try {
      await navigator.clipboard.writeText(deposito.qrCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignora erro de clipboard
    }
  };

  const qrImgSrc = deposito?.qrCodeUrl
    ? deposito.qrCodeUrl
    : deposito?.qrCodeBase64
      ? `data:image/png;base64,${deposito.qrCodeBase64}`
      : null;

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
              {step === 'SUCESSO' ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : step === 'QRCODE' ? (
                <QrCode className="h-5 w-5" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight leading-none">
                {step === 'SUCESSO'
                  ? 'Saldo Adicionado'
                  : step === 'QRCODE'
                    ? 'Pague com PIX'
                    : 'Adicionar Saldo'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#8290A5] mt-1">
                {step === 'QRCODE'
                  ? 'Escaneie o QR Code ou copie o código.'
                  : 'Recarga instantânea protegida via PIX.'}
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
          {step === 'VALOR' && (
            <>
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8290A5]">
                  Valor da recarga
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[#16C784]">
                    R$
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="10"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="50,00"
                    className="w-full h-14 pl-12 pr-4 rounded-2xl bg-slate-50 dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-2xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums outline-none focus:border-[#16C784] focus:ring-4 focus:ring-[#16C784]/10 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1">
                  {VALORES_RAPIDOS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAmount(String(v))}
                      className={clsx(
                        'py-2 rounded-xl border text-xs font-bold transition-colors tabular-nums',
                        numericAmount === v
                          ? 'bg-[#16C784]/15 border-[#16C784]/45 text-[#16C784]'
                          : 'bg-slate-50 dark:bg-[#091321]/70 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#C5D0DF] hover:border-[#16C784]/40'
                      )}
                    >
                      R$ {v}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/12 border border-red-500/30 text-red-400 text-xs font-semibold leading-relaxed">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={loading || numericAmount < 10}
                  onClick={handleGeneratePix}
                  className="w-full h-12 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-black text-sm shadow-lg shadow-[#16C784]/25 inline-flex items-center justify-center gap-2 transition-all disabled:opacity-45"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Gerando QR Code PIX...
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4" />
                      Gerar PIX • R$ {numericAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </>
                  )}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-[#8290A5]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#16C784]" />
                  Mínimo R$ 10,00 • Crédito automático após pagamento
                </p>
              </div>
            </>
          )}

          {step === 'QRCODE' && deposito && (
            <div className="space-y-4">
              <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-white border border-slate-200">
                {qrImgSrc ? (
                  <img src={qrImgSrc} alt="QR Code PIX" className="w-48 h-48 object-contain" />
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center text-slate-400">
                    <QrCode className="h-16 w-16" />
                  </div>
                )}
              </div>

              {deposito.qrCode && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-full h-11 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Código PIX copiado!' : 'Copiar código PIX (Copia e Cola)'}
                </button>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-[#8290A5]">
                <Clock className="h-3.5 w-3.5 text-[#16C784]" />
                Aguardando confirmação automática do pagamento...
              </div>
            </div>
          )}

          {step === 'SUCESSO' && (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-[#16C784]/15 border border-[#16C784]/35 flex items-center justify-center text-[#16C784]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
                  Recarga confirmada!
                </p>
                <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                  Seu saldo já foi atualizado na carteira.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-xl bg-[#16C784] text-[#091321] font-bold text-sm"
              >
                Concluir
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
