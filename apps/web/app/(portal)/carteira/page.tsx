'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  Download, 
  Plus, 
  ArrowDownLeft, 
  ArrowUpRight, 
  ShieldCheck
} from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { useSocket } from '../../_hooks/useSocket';

// Local Components
import { BalanceCard } from './_components/BalanceCard';
import { TransactionFeed } from './_components/TransactionFeed';
import { WithdrawModal } from './_components/WithdrawModal';
import { AddBalanceModal } from './_components/AddBalanceModal';
import { ExtractModal } from './_components/ExtractModal';

export default function CarteiraPage() {
  const [user, setUser] = useState<any>(null);
  const [balance, setBalance] = useState(0);
  const [isAccelerated, setIsAccelerated] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showAddBalanceModal, setShowAddBalanceModal] = useState(false);
  const [showExtractModal, setShowExtractModal] = useState(false);
  const [pixKey, setPixKey] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const socket = useSocket(user?.id);

  const reloadWallet = useCallback(async () => {
    try {
      const [balanceData, transactionsData] = await Promise.all([
        apiFetch<any>('/api/carteira/saldo'),
        apiFetch<any[]>('/api/carteira/transacoes'),
      ]);
      setBalance(balanceData.saldo);
      if (balanceData.chavePix) setPixKey(balanceData.chavePix);
      setTransactions(transactionsData);
    } catch (e) {
      console.error('Erro ao atualizar carteira:', e);
    }
  }, []);

  // Sincronização com o Backend
  useEffect(() => {
    async function loadWalletData() {
      try {
        const [userData, balanceData, transactionsData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any>('/api/carteira/saldo'),
          apiFetch<any[]>('/api/carteira/transacoes'),
        ]);

        setUser(userData);
        setBalance(balanceData.saldo);
        if (balanceData.chavePix) setPixKey(balanceData.chavePix);
        setTransactions(transactionsData);
        setIsAccelerated(userData.verificado || balanceData.saldo > 100);
      } catch (e) {
        console.error('Erro ao carregar dados da carteira:', e);
      } finally {
        setLoading(false);
      }
    }
    loadWalletData();
  }, []);

  // Atualiza saldo automaticamente ao receber notificação de depósito/pagamento via WebSocket
  useEffect(() => {
    if (!socket) return;
    const onNotif = () => {
      reloadWallet();
    };
    socket.on('notificacao', onNotif);
    return () => {
      socket.off('notificacao', onNotif);
    };
  }, [socket, reloadWallet]);

  // Cálculos Reais
  const totalReceived = transactions
    .filter(t => ['RECEBIMENTO_MISSAO', 'DEPOSITO', 'ESTORNO'].includes(t.tipo))
    .reduce((acc, curr) => acc + curr.valor, 0);

  const totalWithdrawn = transactions
    .filter(t => t.tipo === 'SAQUE')
    .reduce((acc, curr) => acc + curr.valor, 0);

  const handleScrollToFeed = () => {
    const feed = document.getElementById('transaction-feed');
    if (feed) feed.scrollIntoView({ behavior: 'smooth' });
  };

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
        body: JSON.stringify({ chavePix: pixKey, valor: Number(withdrawAmount) })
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
      <div className="max-w-6xl mx-auto space-y-10 pb-20 animate-pulse">
        <div className="flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-3">
            <div className="h-10 w-48 bg-zinc-200 dark:bg-zinc-800 rounded-2xl"></div>
            <div className="h-4 w-64 bg-zinc-100 dark:bg-zinc-900 rounded-lg"></div>
          </div>
          <div className="flex gap-3">
            <div className="h-14 w-40 bg-zinc-100 dark:bg-zinc-900 rounded-2xl"></div>
            <div className="h-14 w-40 bg-zinc-200 dark:bg-zinc-800 rounded-2xl"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-80 bg-zinc-200 dark:bg-zinc-800 rounded-[3rem]"></div>
          <div className="h-80 bg-zinc-100 dark:bg-zinc-900 rounded-[3rem]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-20 relative">
      {/* Background Decorative Glows */}
      <div className="absolute -top-20 -left-20 w-96 h-96 bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute top-1/2 -right-20 w-80 h-80 bg-blue-500/5 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 relative z-10">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-1 bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
            <h1 className="text-4xl md:text-5xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Minha Carteira</h1>
          </div>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-lg ml-4">Gerencie seu capital e acompanhe seu crescimento.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowExtractModal(true)}
            className="group flex items-center gap-3 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 px-6 h-16 rounded-2xl text-xs font-black text-zinc-500 dark:text-zinc-400 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all uppercase tracking-widest active:scale-95"
          >
            <Download className="h-5 w-5 group-hover:text-emerald-500 transition-colors" />
            Extrato
          </button>
          <button 
            onClick={() => setShowAddBalanceModal(true)}
            className="flex items-center gap-3 bg-emerald-500 px-8 h-16 rounded-2xl text-xs font-black text-white shadow-2xl shadow-emerald-500/30 hover:bg-emerald-400 hover:shadow-emerald-500/40 transition-all uppercase tracking-widest active:scale-95"
          >
            <Plus className="h-5 w-5" />
            Adicionar Saldo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
        {/* Main Balance Card Component */}
        <BalanceCard 
          balance={balance} 
          isAccelerated={isAccelerated}
          onWithdraw={() => setShowWithdrawModal(true)} 
          onReportClick={() => setShowExtractModal(true)}
          onHistoryClick={handleScrollToFeed}
        />

        {/* Financial Summary Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-10 rounded-[3rem] shadow-xl shadow-zinc-200/50 dark:shadow-black/20 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <h3 className="font-black text-zinc-900 dark:text-white uppercase tracking-tighter text-xl">Resumo Operacional</h3>
            <div className="space-y-4">
               <div className="group p-5 rounded-[2rem] bg-zinc-50 dark:bg-zinc-800/50 border border-transparent hover:border-emerald-500/30 transition-all cursor-default">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                        <ArrowDownLeft className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Total Recebido</p>
                        <p className="font-black text-zinc-900 dark:text-white text-lg">
                          R$ {totalReceived.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  </div>
               </div>
               <div className="group p-5 rounded-[2rem] bg-zinc-50 dark:bg-zinc-800/50 border border-transparent hover:border-red-500/30 transition-all cursor-default">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-500">
                        <ArrowUpRight className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Total Sacado</p>
                        <p className="font-black text-zinc-900 dark:text-white text-lg">
                          R$ {totalWithdrawn.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  </div>
               </div>
            </div>
          </div>
          
          <div className="p-6 rounded-3xl bg-emerald-500 text-zinc-950 space-y-3 relative overflow-hidden shadow-lg shadow-emerald-500/20">
             <div className="relative z-10">
               <p className="text-[10px] font-black uppercase tracking-widest text-zinc-900/60">Dica do Especialista</p>
               <p className="text-xs font-black leading-tight uppercase italic">
                 {user?.verificado 
                   ? 'Seu status de Elite garante saques instantâneos ilimitados!' 
                   : 'Verifique sua conta para desbloquear saques ilimitados!'}
               </p>
             </div>
             <ShieldCheck className="absolute right-0 bottom-0 h-16 w-16 -mr-4 -mb-4 opacity-10 rotate-12" />
          </div>
        </div>
      </div>

      {/* Transaction Feed Component */}
      <TransactionFeed 
        transactions={transactions} 
        onSeeAll={() => setShowExtractModal(true)}
      />

      {/* Modais de Fluxo Financeiro */}
      <WithdrawModal 
        isOpen={showWithdrawModal}
        onClose={() => {
          setShowWithdrawModal(false);
          setWithdrawError(null);
        }}
        pixKey={pixKey}
        setPixKey={setPixKey}
        amount={withdrawAmount}
        setAmount={setWithdrawAmount}
        balance={balance}
        isVerified={Boolean(user?.verificado)}
        loading={withdrawing}
        error={withdrawError}
        onConfirm={handleWithdraw}
      />

      <AddBalanceModal 
        isOpen={showAddBalanceModal}
        onClose={() => setShowAddBalanceModal(false)}
        onSuccess={() => reloadWallet()}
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
