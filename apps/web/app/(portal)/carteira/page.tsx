'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  Download,
  Wallet,
  KeyRound,
  TrendingUp,
  Clock,
  CheckCircle2,
  Loader2,
  FileText,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';
import { useSocket } from '../../_hooks/useSocket';
import { WithdrawModal } from './_components/WithdrawModal';
import { AddBalanceModal } from './_components/AddBalanceModal';
import { ExtractModal } from './_components/ExtractModal';

const TIPO_LABEL: Record<string, { label: string; entrada: boolean }> = {
  DEPOSITO: { label: 'Depósito PIX', entrada: true },
  RECEBIMENTO_MISSAO: { label: 'Missão concluída', entrada: true },
  ESTORNO: { label: 'Estorno Escrow', entrada: true },
  PAGAMENTO_MISSAO: { label: 'Reserva Escrow', entrada: false },
  SAQUE: { label: 'Saque PIX', entrada: false },
};

export default function CarteiraPage() {
  const [user, setUser] = useState<any>(null);
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showAddBalanceModal, setShowAddBalanceModal] = useState(false);
  const [showExtractModal, setShowExtractModal] = useState(false);
  const [pixKey, setPixKey] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<'TODOS' | 'ENTRADAS' | 'SAIDAS'>('TODOS');
  const socket = useSocket(user?.id);

  const reloadWallet = useCallback(async () => {
    try {
      const [balanceData, transactionsData] = await Promise.all([
        apiFetch<any>('/api/carteira/saldo'),
        apiFetch<any[]>('/api/carteira/transacoes'),
      ]);
      setBalance(balanceData?.saldo ?? 0);
      if (balanceData?.chavePix) setPixKey(balanceData.chavePix);
      setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
    } catch (e) {
      console.error('Erro ao atualizar carteira:', e);
    }
  }, []);

  useEffect(() => {
    async function loadWalletData() {
      try {
        const [userData, balanceData, transactionsData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any>('/api/carteira/saldo'),
          apiFetch<any[]>('/api/carteira/transacoes'),
        ]);
        setUser(userData);
        setBalance(balanceData?.saldo ?? 0);
        if (balanceData?.chavePix) setPixKey(balanceData.chavePix);
        setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
      } catch (e) {
        console.error('Erro ao carregar dados da carteira:', e);
      } finally {
        setLoading(false);
      }
    }
    loadWalletData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNotif = () => reloadWallet();
    socket.on('notificacao', onNotif);
    return () => {
      socket.off('notificacao', onNotif);
    };
  }, [socket, reloadWallet]);

  const totalReceived = transactions
    .filter((t) => ['RECEBIMENTO_MISSAO', 'DEPOSITO', 'ESTORNO'].includes(t.tipo))
    .reduce((acc, curr) => acc + (curr.valor || 0), 0);

  const totalOut = transactions
    .filter((t) => ['SAQUE', 'PAGAMENTO_MISSAO'].includes(t.tipo))
    .reduce((acc, curr) => acc + (curr.valor || 0), 0);

  const filtradas = transactions.filter((t) => {
    const isEntrada = ['RECEBIMENTO_MISSAO', 'DEPOSITO', 'ESTORNO'].includes(t.tipo);
    if (filtroTipo === 'ENTRADAS') return isEntrada;
    if (filtroTipo === 'SAIDAS') return !isEntrada;
    return true;
  });

  const handleWithdraw = async () => {
    if (!pixKey || !withdrawAmount) {
      setWithdrawError('Preencha sua chave PIX e o valor do saque.');
      return;
    }
    setWithdrawing(true);
    setWithdrawError(null);
    try {
      await apiFetch('/api/carteira/sacar', {
        method: 'POST',
        body: JSON.stringify({ chavePix: pixKey, valor: Number(withdrawAmount) }),
      });
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      await reloadWallet();
    } catch (e: any) {
      setWithdrawError(e?.message ?? 'Erro ao solicitar saque.');
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-slate-400 dark:text-[#8290A5] font-semibold text-xs uppercase tracking-[0.2em]">
          Carregando carteira...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
            Carteira
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8290A5]">
            Saldo protegido em Escrow, recargas via PIX e saques rápidos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowExtractModal(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-[#F5F8FC] hover:border-[#16C784]/50 transition-colors self-start sm:self-auto"
        >
          <Download className="h-4 w-4 text-[#16C784]" />
          Exportar extrato
        </button>
      </div>

      {/* Grid Principal estilo Uber Wallet / 99Pay */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Card de Saldo Principal */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F2438] via-[#0C1A2D] to-[#091321] p-7 md:p-8 text-[#F5F8FC] border border-white/[0.09] shadow-2xl shadow-black/25 flex flex-col justify-between gap-8">
          <div className="absolute -top-20 -right-16 w-72 h-72 bg-[#16C784]/20 blur-[100px] rounded-full pointer-events-none" />

          <div className="flex items-start justify-between gap-4 relative z-10">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8290A5]">
                Saldo Disponível
              </p>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-bold text-[#16C784]">R$</span>
                <p className="text-4xl md:text-5xl font-black tracking-tight tabular-nums">
                  {balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#16C784]/15 border border-[#16C784]/30 text-[11px] font-bold text-[#54F5B0] shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" />
              Escrow Ativo
            </div>
          </div>

          {/* Botões de Ação Primários (Uber/99 style) */}
          <div className="flex flex-wrap items-center gap-3 relative z-10">
            <button
              type="button"
              onClick={() => setShowAddBalanceModal(true)}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-sm shadow-lg shadow-[#16C784]/25 transition-all"
            >
              <Plus className="h-4 w-4" />
              Adicionar via PIX
            </button>
            <button
              type="button"
              onClick={() => setShowWithdrawModal(true)}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-[#F5F8FC] border border-white/10 font-bold text-sm transition-all"
            >
              <ArrowUpRight className="h-4 w-4 text-[#16C784]" />
              Sacar para PIX
            </button>
          </div>
        </div>

        {/* Coluna Lateral: Métricas + Chave PIX */}
        <div className="lg:col-span-4 grid grid-cols-1 gap-4">
          <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8290A5]">
                Entradas
              </p>
              <p className="text-2xl font-black text-[#16C784] tabular-nums mt-1">
                R$ {totalReceived.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-[#16C784]/12 text-[#16C784] flex items-center justify-center">
              <ArrowDownLeft className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl p-5 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8290A5]">
                Saídas / Reservas
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums mt-1">
                R$ {totalOut.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-[#8290A5] flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl p-5 flex items-center gap-3.5 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-sky-500/12 text-sky-400 flex items-center justify-center shrink-0">
              <KeyRound className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8290A5]">
                Chave PIX cadastrada
              </p>
              <p className="text-xs font-bold text-slate-800 dark:text-[#F5F8FC] truncate mt-0.5">
                {pixKey || 'Não configurada'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowWithdrawModal(true)}
              className="text-xs font-bold text-[#16C784] hover:underline shrink-0"
            >
              Alterar
            </button>
          </div>
        </div>
      </div>

      {/* Extrato / Movimentações */}
      <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 text-[#16C784]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
              Movimentações
            </h2>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#091321] border border-slate-200 dark:border-white/[0.06]">
            {(['TODOS', 'ENTRADAS', 'SAIDAS'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltroTipo(f)}
                className={clsx(
                  'px-3 py-1 rounded-lg text-[11px] font-bold transition-colors',
                  filtroTipo === f
                    ? 'bg-white dark:bg-[#16C784] text-slate-900 dark:text-[#091321] shadow-sm'
                    : 'text-slate-500 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                {f === 'TODOS' ? 'Todas' : f === 'ENTRADAS' ? 'Entradas' : 'Saídas'}
              </button>
            ))}
          </div>
        </div>

        {filtradas.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-[#16C784]/10 border border-[#16C784]/20 flex items-center justify-center text-[#16C784]">
              <Wallet className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">
              Nenhuma movimentação ainda
            </p>
            <p className="text-xs text-slate-500 dark:text-[#8290A5] max-w-xs mx-auto">
              Recarregue sua carteira via PIX ou conclua uma missão para acompanhar seu histórico aqui.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {filtradas.map((t) => {
              const info = TIPO_LABEL[t.tipo] ?? {
                label: t.tipo?.replace(/_/g, ' ') || 'Transação',
                entrada: false,
              };
              return (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={clsx(
                        'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
                        info.entrada
                          ? 'bg-[#16C784]/12 text-[#16C784]'
                          : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-[#8290A5]'
                      )}
                    >
                      {info.entrada ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC] truncate">
                        {t.descricao || info.label}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-[#8290A5] mt-0.5">
                        <span>{info.label}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(t.criadoEm).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={clsx(
                        'text-sm md:text-base font-black tabular-nums',
                        info.entrada ? 'text-[#16C784]' : 'text-slate-900 dark:text-[#F5F8FC]'
                      )}
                    >
                      {info.entrada ? '+' : '-'} R${' '}
                      {Number(t.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 dark:text-[#8290A5]">
                      <CheckCircle2 className="h-3 w-3 text-[#16C784]" />
                      Confirmado
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Modais reais existentes */}
      <AddBalanceModal
        isOpen={showAddBalanceModal}
        onClose={() => setShowAddBalanceModal(false)}
        onSuccess={() => {
          setShowAddBalanceModal(false);
          reloadWallet();
        }}
      />

      <WithdrawModal
        isOpen={showWithdrawModal}
        onClose={() => setShowWithdrawModal(false)}
        balance={balance}
        isVerified={Boolean(user?.verificado)}
        pixKey={pixKey}
        setPixKey={setPixKey}
        amount={withdrawAmount}
        setAmount={setWithdrawAmount}
        onConfirm={handleWithdraw}
        loading={withdrawing}
        error={withdrawError}
      />

      <ExtractModal
        isOpen={showExtractModal}
        onClose={() => setShowExtractModal(false)}
        transactions={transactions}
        balance={balance}
      />
    </div>
  );
}
