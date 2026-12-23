'use client';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  ChevronRight,
  ShieldCheck,
  Zap,
  Plus,
  Loader2,
  ShieldAlert,
  Target
} from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '../../_lib/api';

// Local Components
import { WelcomeHero } from './_components/WelcomeHero';
import { MetricGrid } from './_components/MetricGrid';
import { ActiveMissionsFeed } from './_components/ActiveMissionsFeed';
import { ModalPerformance } from './_components/ModalPerformance';
import clsx from 'clsx';
import { Botao } from '@/_components/Botao';

export default function PainelPage() {
  const [user, setUser] = useState<any>(null);
  const [balance, setBalance] = useState('0,00');
  const [activeCount, setActiveCount] = useState(0);
  const [missions, setMissions] = useState<any[]>([]);
  const [missoesDisponiveis, setMissoesDisponiveis] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({
    ganhosMensais: '0,00',
    emExecucao: 0,
    taxaExito: '100%',
    reputacao: '5.0'
  });
  const [loading, setLoading] = useState(true);
  const [showPerformance, setShowPerformance] = useState(false);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [userData, balanceData, missionsData, feedData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any>('/api/carteira/saldo'),
          apiFetch<any[]>('/api/missoes/minhas'),
          apiFetch<any[]>('/api/missoes') // Busca feed geral para o radar
        ]);

        setUser(userData);
        setBalance(balanceData.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
        setMissoesDisponiveis(feedData.filter(m => m.status === 'ABERTA'));

        // Advanced Metrics Calculation
        const active = missionsData.filter(m => ['ACEITA', 'EM_EXECUCAO', 'ABERTA'].includes(m.status));
        const completed = missionsData.filter(m => m.status === 'CONCLUIDA');
        const cancelled = missionsData.filter(m => m.status === 'CANCELADA');

        const totalValue = completed.reduce((acc, curr) => acc + curr.valor, 0);
        const successRate = missionsData.length > 0
          ? ((completed.length / (completed.length + cancelled.length || 1)) * 100).toFixed(1)
          : '100';

        setActiveCount(active.length);
        setMissions(active); // Solo as ativas no feed do dashboard
        setMetrics({
          ganhosMensais: totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          emExecucao: active.length,
          taxaExito: `${successRate}%`,
          reputacao: userData.reputacao?.toFixed(1) || '5.0'
        });

      } catch (err) {
        console.error('Erro ao carregar dados do dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-12 w-12 text-emerald-500 animate-spin" />
        <p className="text-zinc-500 font-black text-[10px] uppercase tracking-[0.4em]">Sincronizando Sistema de Elite...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 p-6 lg:p-12 space-y-12 relative overflow-hidden transition-colors duration-500">
      {/* Background HUD elements */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute top-1/2 -right-40 w-[400px] h-[400px] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none"></div>

      {/* KYC Alert HUD - Nível de Excelência */}
      {!user?.verificado && (
        <div className={clsx(
          "mb-8 p-6 rounded-[2.5rem] border backdrop-blur-xl flex flex-col md:flex-row items-center justify-between gap-6 animate-in slide-in-from-top duration-700",
          user?.verificacaoStatus === 'PENDING'
            ? "bg-blue-500/10 border-blue-500/20 text-blue-500"
            : "bg-orange-500/10 border-orange-500/20 text-orange-500"
        )}>
          <div className="flex items-center gap-6">
            <div className={clsx(
              "h-16 w-16 rounded-2xl flex items-center justify-center flex-shrink-0",
              user?.verificacaoStatus === 'PENDING' ? "bg-blue-500/20" : "bg-orange-500/20"
            )}>
              {user?.verificacaoStatus === 'PENDING' ? <Loader2 className="h-8 w-8 animate-spin" /> : <ShieldAlert className="h-8 w-8" />}
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-black uppercase tracking-widest">
                {user?.verificacaoStatus === 'PENDING' ? 'Auditoria em Andamento' : 'Ative seu Modo Elite'}
              </h4>
              <p className="text-xs font-medium opacity-80 max-w-md uppercase tracking-tight">
                {user?.verificacaoStatus === 'PENDING'
                  ? 'Nossa equipe está revisando seus documentos. Você será notificado em até 24h.'
                  : 'Sua conta possui limites de saque de R$ 200. Verifique sua identidade para ganhos ilimitados e bônus de 5%.'}
              </p>
            </div>
          </div>
          {user?.verificacaoStatus !== 'PENDING' && (
            <Botao
              onClick={() => window.location.href = '/perfil/verificar'}
              variante="glass"
              className="h-14 px-8 rounded-2xl text-[10px] font-black border-orange-500/30 text-orange-500 hover:bg-orange-500 hover:text-white"
            >
              Iniciar Verificação Agora
            </Botao>
          )}
        </div>
      )}

      {/* Hero Section */}
      <WelcomeHero
        userName={user?.nome || 'Usuário'}
        balance={balance}
        activeCount={activeCount}
      />

      {/* Radar Tático Geográfico - Nível de Excelência */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        <div className="lg:col-span-8 bg-zinc-900/80 backdrop-blur-2xl rounded-[3.5rem] border border-white/5 relative overflow-hidden min-h-[400px] shadow-2xl group">
          {/* Grid de Radar */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-[300px] h-[300px] rounded-full border border-emerald-500/10 animate-ping opacity-20"></div>
            <div className="w-[500px] h-[500px] rounded-full border border-emerald-500/5"></div>
          </div>

          {/* Marcadores de Missões no Radar */}
          <div className="relative z-10 p-12 h-full">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,1)]"></div>
                <h3 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-400">Scanner de Região: Ativo</h3>
              </div>
              <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">
                Alcance: 15km
              </div>
            </div>

            {/* Simulação de Pontos de Missão no HUD */}
            <div className="relative h-[250px] w-full">
              {missoesDisponiveis.slice(0, 6).map((m, i) => (
                <div
                  key={m.id}
                  className="absolute animate-in zoom-in duration-1000"
                  style={{
                    top: `${15 + (i * 12)}%`,
                    left: `${10 + (i * 15)}%`,
                    animationDelay: `${i * 150}ms`
                  }}
                >
                  <Link href={`/missoes/${m.id}`} className="group/marker relative block">
                    <Target className="h-7 w-7 text-emerald-500 hover:scale-125 transition-transform drop-shadow-[0_0_12px_rgba(16,185,129,0.8)]" />
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 bg-zinc-950 border border-emerald-500/30 px-4 py-2 rounded-2xl opacity-0 group-hover/marker:opacity-100 transition-all scale-90 group-hover/marker:scale-100 whitespace-nowrap z-50 shadow-2xl">
                      <p className="text-[10px] font-black text-white uppercase tracking-tight">{m.titulo}</p>
                      <p className="text-[9px] font-bold text-emerald-500 mt-0.5">R$ {m.valor.toFixed(2)}</p>
                    </div>
                  </Link>
                </div>
              ))}
              {/* Centro (Usuário) */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="h-10 w-10 bg-blue-500/20 rounded-full flex items-center justify-center border border-blue-500/40 shadow-[0_0_30px_rgba(59,130,246,0.2)]">
                  <div className="h-3 w-3 bg-blue-500 rounded-full shadow-[0_0_15px_rgba(59,130,246,1)] animate-pulse"></div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-10 left-10 right-10 flex justify-between items-end bg-gradient-to-t from-zinc-950/80 to-transparent p-6 rounded-b-[3.5rem]">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Localização GPS</p>
              <p className="text-sm font-bold text-white uppercase tracking-tight">{user?.endereco || 'Sincronizando Satélites...'}</p>
            </div>
            <Botao variante="glass" className="h-12 px-8 rounded-2xl text-[10px] font-black border-white/5 bg-white/5 hover:bg-white/10 transition-all uppercase tracking-widest">Expandir Mapa</Botao>
          </div>
        </div>

        {/* Estatísticas Táticas Laterais */}
        <div className="lg:col-span-4 grid grid-cols-1 gap-6">
          <div className="bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-800 p-10 rounded-[3.5rem] text-zinc-950 flex flex-col justify-between shadow-2xl shadow-emerald-500/20 group overflow-hidden relative">
            <div className="absolute -right-10 -top-10 h-40 w-40 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
            <div className="space-y-2 relative z-10">
              <p className="text-[11px] font-black uppercase tracking-widest opacity-60">Ganhos em Potencial</p>
              <h3 className="text-5xl font-black tracking-tighter leading-none">R$ {missoesDisponiveis.reduce((acc, m) => acc + m.valor, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
            </div>
            <div className="flex items-center gap-4 relative z-10">
              <div className="h-14 w-14 bg-zinc-950/10 rounded-2xl flex items-center justify-center">
                <TrendingUp className="h-7 w-7" />
              </div>
              <p className="text-sm font-black uppercase tracking-tight leading-tight">Oportunidades<br />na sua área</p>
            </div>
          </div>

          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 p-10 rounded-[3.5rem] flex flex-col justify-between shadow-xl">
            <div className="space-y-2">
              <p className="text-[11px] font-black uppercase tracking-widest text-zinc-500">Nível de Demanda</p>
              <h3 className="text-3xl font-black tracking-tighter text-white uppercase">Crítica 🔥</h3>
            </div>
            <div className="flex gap-1.5 h-10 items-end">
              {[1, 2, 3, 4, 5, 6, 7].map(i => (
                <div
                  key={i}
                  className={clsx(
                    "w-full rounded-t-lg transition-all duration-700",
                    i < 6 ? "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]" : "bg-zinc-800"
                  )}
                  style={{ height: `${i * 14}%` }}
                ></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Section */}
      <MetricGrid data={metrics} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 relative z-10">
        {/* Active Missions Area */}
        <div className="lg:col-span-2">
          <ActiveMissionsFeed missions={missions} userType={user?.tipo} />
        </div>

        {/* Side Performance Area */}
        <div className="space-y-10">
          <div className="flex items-center justify-between px-4">
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase flex items-center gap-4">
              <TrendingUp className="h-6 w-6 text-emerald-500" />
              Desempenho
            </h2>
          </div>

          <div className="bg-white dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 p-10 rounded-[3rem] shadow-xl shadow-zinc-200/50 dark:shadow-black/20 space-y-10">
            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Sua Reputação</p>
                <p className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter">{metrics.reputacao}/5</p>
              </div>
              <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden shadow-inner">
                <div className="h-full bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all duration-1000" style={{ width: `${(parseFloat(metrics.reputacao) / 5) * 100}%` }}></div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{user?.tipo === 'EXECUTOR' ? 'Taxa de Entrega' : 'Frequência de Uso'}</p>
                <p className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter">{metrics.taxaExito}</p>
              </div>
              <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden shadow-inner">
                <div className="h-full bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all duration-1000" style={{ width: metrics.taxaExito }}></div>
              </div>
            </div>

            <div className="p-6 rounded-[2rem] bg-emerald-500 text-zinc-950 space-y-3 relative overflow-hidden shadow-2xl shadow-emerald-500/20 group">
              <div className="relative z-10">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-900/60">Insight Tático</p>
                <p className="text-sm font-black leading-tight uppercase italic group-hover:scale-105 transition-transform duration-500">
                  {user?.tipo === 'EXECUTOR'
                    ? `Sua eficiência gerou R$ ${metrics.ganhosMensais} este mês!`
                    : `Suas operações movimentaram R$ ${metrics.ganhosMensais} recentemente.`}
                </p>
              </div>
              <Zap className="absolute right-0 bottom-0 h-20 w-20 -mr-4 -mb-4 opacity-10 rotate-12 group-hover:rotate-0 transition-all duration-700" />
            </div>

            <button
              onClick={() => setShowPerformance(true)}
              className="w-full h-16 bg-zinc-900 dark:bg-zinc-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.3em] hover:bg-zinc-800 dark:hover:bg-zinc-700 transition-all active:scale-95 shadow-xl"
            >
              Relatório de Performance
            </button>
          </div>

          {/* Quick Action - Only for CLIENTE */}
          {user?.tipo === 'CLIENTE' && (
            <Link
              href="/missoes/criar"
              className="group flex items-center justify-between bg-emerald-500 p-8 rounded-[2.5rem] text-zinc-950 shadow-2xl shadow-emerald-500/30 hover:scale-[1.02] active:scale-95 transition-all"
            >
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-950/60">Precisa de algo?</p>
                <p className="text-2xl font-black tracking-tighter uppercase leading-none">Criar Nova Missão</p>
              </div>
              <div className="h-16 w-16 rounded-2xl bg-zinc-950 text-white flex items-center justify-center group-hover:rotate-90 transition-all duration-500 shadow-xl">
                <Plus className="h-8 w-8" />
              </div>
            </Link>
          )}

          {user?.tipo === 'EXECUTOR' && (
            <div className="bg-zinc-900/5 dark:bg-white/5 border border-dashed border-zinc-200 dark:border-zinc-800 p-8 rounded-[2.5rem] flex flex-col items-center justify-center text-center space-y-4">
              <ShieldCheck className="h-10 w-10 text-emerald-500" />
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Status Operacional</p>
                <p className="text-xs font-bold text-zinc-400 uppercase leading-relaxed">Você está online e apto para receber novas missões críticas no radar.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <ModalPerformance
        aberto={showPerformance}
        aoFechar={() => setShowPerformance(false)}
        userType={user?.tipo}
      />
    </div>
  );
}
