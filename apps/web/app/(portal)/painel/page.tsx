'use client';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  ShieldCheck,
  Zap,
  Plus,
  Loader2,
  ShieldAlert,
  Target,
  MapPin,
  ArrowRight,
  Compass,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { apiFetch } from '../../_lib/api';
import { useSocket } from '../../_hooks/useSocket';
import { WelcomeHero } from './_components/WelcomeHero';
import { MetricGrid } from './_components/MetricGrid';
import { ActiveMissionsFeed } from './_components/ActiveMissionsFeed';
import { ModalPerformance } from './_components/ModalPerformance';
import clsx from 'clsx';

const MissionsLiveMap = dynamic(
  () => import('../../_components/mapa/MissionsLiveMap').then((m) => m.MissionsLiveMap),
  { ssr: false, loading: () => <div className="h-[340px] rounded-3xl bg-[#101D30] animate-pulse" /> }
);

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
    reputacao: '5.0',
  });
  const [loading, setLoading] = useState(true);
  const [showPerformance, setShowPerformance] = useState(false);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const socket = useSocket();

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [userData, balanceData, missionsData, feedData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any>('/api/carteira/saldo'),
          apiFetch<any[]>('/api/missoes/minhas'),
          apiFetch<any>('/api/missoes'),
        ]);

        const feedList = Array.isArray(feedData) ? feedData : (feedData?.itens ?? []);

        setUser(userData);
        if (typeof userData?.latitude === 'number' && typeof userData?.longitude === 'number') {
          setUserCoords({ latitude: userData.latitude, longitude: userData.longitude });
        }
        setBalance((balanceData?.saldo ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
        setMissoesDisponiveis(feedList.filter((m: any) => m.status === 'ABERTA'));

        const active = missionsData.filter((m) =>
          ['ACEITA', 'EM_EXECUCAO', 'AGUARDANDO_APROVACAO', 'ABERTA'].includes(m.status)
        );
        const completed = missionsData.filter((m) => m.status === 'CONCLUIDA');
        const cancelled = missionsData.filter((m) => m.status === 'CANCELADA');

        const totalValue = completed.reduce((acc, curr) => acc + (curr.valor || 0), 0);
        const successRate =
          completed.length + cancelled.length > 0
            ? ((completed.length / (completed.length + cancelled.length)) * 100).toFixed(0)
            : '100';

        setActiveCount(active.length);
        setMissions(active);
        setMetrics({
          ganhosMensais: totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          emExecucao: active.length,
          taxaExito: `${successRate}%`,
          reputacao: userData?.reputacao ? Number(userData.reputacao).toFixed(1) : '5.0',
        });
      } catch (err) {
        console.error('Erro ao carregar dados do dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const recarregarRadar = () => {
      apiFetch<any>('/api/missoes?status=ABERTA')
        .then((feed) => {
          const list = Array.isArray(feed) ? feed : (feed?.itens ?? []);
          setMissoesDisponiveis(list.filter((m: any) => m.status === 'ABERTA'));
        })
        .catch(() => {});
    };
    socket.on('nova_missao_disponivel', recarregarRadar);
    socket.on('missao_status_alterado', recarregarRadar);
    return () => {
      socket.off('nova_missao_disponivel', recarregarRadar);
      socket.off('missao_status_alterado', recarregarRadar);
    };
  }, [socket]);

  const ativarGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setUserCoords(coords);
        apiFetch('/api/usuarios/localizacao', {
          method: 'PATCH',
          body: JSON.stringify(coords),
        }).catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-slate-400 dark:text-[#8290A5] font-semibold text-xs uppercase tracking-[0.2em]">
          Carregando seu painel...
        </p>
      </div>
    );
  }

  const potencialArea = missoesDisponiveis.reduce((acc, m) => acc + (m.valor || 0), 0);
  const qtdAbertas = missoesDisponiveis.length;
  const demandaLabel =
    qtdAbertas === 0 ? 'Aguardando novas missões' : qtdAbertas <= 5 ? 'Atividade Moderada' : 'Alta Demanda';
  const barrasAtivas = qtdAbertas === 0 ? 1 : Math.min(7, Math.max(2, qtdAbertas));

  return (
    <div className="space-y-8 relative">
      {/* Alerta KYC (apenas se não verificado) */}
      {!user?.verificado && (
        <div
          className={clsx(
            'p-5 rounded-2xl border backdrop-blur-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4',
            user?.verificacaoStatus === 'PENDING'
              ? 'bg-sky-500/10 border-sky-500/25 text-sky-300'
              : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
          )}
        >
          <div className="flex items-center gap-4">
            <div
              className={clsx(
                'h-12 w-12 rounded-xl flex items-center justify-center shrink-0',
                user?.verificacaoStatus === 'PENDING' ? 'bg-sky-500/20' : 'bg-amber-500/20'
              )}
            >
              {user?.verificacaoStatus === 'PENDING' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <div>
              <h4 className="text-sm font-bold">
                {user?.verificacaoStatus === 'PENDING'
                  ? 'Verificação em análise'
                  : 'Ative sua conta Verificada (Elite 5%)'}
              </h4>
              <p className="text-xs opacity-85 mt-0.5 max-w-xl">
                {user?.verificacaoStatus === 'PENDING'
                  ? 'Nossa equipe está revisando seus documentos. Você será notificado assim que concluir.'
                  : 'Contas não verificadas possuem limite de saque de R$ 200. Conclua o KYC para liberar saques sem limite e comissão reduzida de 5%.'}
              </p>
            </div>
          </div>
          {user?.verificacaoStatus !== 'PENDING' && (
            <Link
              href="/perfil/verificar"
              className="h-10 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#091321] font-bold text-xs inline-flex items-center gap-2 transition-colors shrink-0"
            >
              Verificar identidade
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}

      {/* Hero Principal */}
      <WelcomeHero
        userName={user?.nome || 'Usuário'}
        balance={balance}
        activeCount={activeCount}
        userType={user?.tipo}
        verificado={user?.verificado}
      />

      {/* Radar + Estatísticas Laterais */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Radar Regional em Tempo Real (Leaflet) */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <MissionsLiveMap
            missoes={missoesDisponiveis}
            userLocation={userCoords}
            raioKm={user?.raioTrabalhoKm || 15}
            heightClass="h-[340px]"
            compacto
            onAtivarGps={ativarGps}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 px-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#8290A5]">
              <MapPin className="h-4 w-4 text-[#16C784] shrink-0" />
              <span className="truncate">
                {user?.endereco || (userCoords ? 'GPS ativo na sua região' : 'Ative o GPS para centralizar o radar em você')}
              </span>
            </div>
            <Link
              href="/missoes"
              className="text-xs font-bold text-[#16C784] hover:text-[#54F5B0] inline-flex items-center gap-1 transition-colors"
            >
              Abrir mapa completo
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Cards Laterais Refinados */}
        <div className="lg:col-span-4 grid grid-cols-1 gap-6">
          {/* Oportunidades na área (Fintech Navy + Emerald accent) */}
          <div className="bg-gradient-to-br from-[#102438] to-[#0D1A2C] border border-[#16C784]/25 p-7 rounded-3xl flex flex-col justify-between shadow-xl shadow-black/20 relative overflow-hidden">
            <div className="absolute -right-10 -top-10 h-32 w-32 bg-[#16C784]/15 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between relative z-10">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8290A5]">
                Potencial na Região
              </p>
              <div className="h-9 w-9 rounded-xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#16C784]">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="my-4 relative z-10">
              <p className="text-4xl font-black tracking-tight text-[#F5F8FC] tabular-nums">
                <span className="text-lg font-bold text-[#16C784] mr-1.5">R$</span>
                {potencialArea.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <p className="text-xs text-[#8290A5] relative z-10">
              {qtdAbertas === 0
                ? 'Nenhuma oportunidade aberta no momento'
                : `${qtdAbertas} ${qtdAbertas === 1 ? 'oportunidade aberta' : 'oportunidades abertas'} disponíveis`}
            </p>
          </div>

          {/* Atividade Real da Plataforma */}
          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] p-7 rounded-3xl flex flex-col justify-between shadow-sm dark:shadow-xl dark:shadow-black/20">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-[#8290A5]">
                Atividade Regional
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-[#F5F8FC]">
                {demandaLabel}
              </h3>
            </div>
            <div className="flex gap-1.5 h-10 items-end mt-5">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div
                  key={i}
                  className={clsx(
                    'w-full rounded-t-md transition-all duration-500',
                    i <= barrasAtivas
                      ? 'bg-[#16C784] shadow-[0_0_12px_rgba(22,199,132,0.35)]'
                      : 'bg-slate-200 dark:bg-white/[0.07]'
                  )}
                  style={{ height: `${20 + i * 11}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grid de Métricas */}
      <MetricGrid data={metrics} />

      {/* Missões Ativas + Painel de Desempenho */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ActiveMissionsFeed missions={missions} userType={user?.tipo} />
        </div>

        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900 dark:text-[#F5F8FC] tracking-tight flex items-center gap-2.5">
            <TrendingUp className="h-5 w-5 text-[#16C784]" />
            Desempenho
          </h2>

          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] p-6 rounded-3xl shadow-sm dark:shadow-xl dark:shadow-black/20 space-y-6">
            <div className="space-y-2.5">
              <div className="flex justify-between items-baseline">
                <p className="text-xs font-semibold text-slate-500 dark:text-[#8290A5]">Sua Reputação</p>
                <p className="text-xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  {metrics.reputacao}/5
                </p>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#16C784] rounded-full transition-all duration-700"
                  style={{ width: `${(parseFloat(metrics.reputacao) / 5) * 100}%` }}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-between items-baseline">
                <p className="text-xs font-semibold text-slate-500 dark:text-[#8290A5]">
                  {user?.tipo === 'EXECUTOR' ? 'Taxa de Entrega' : 'Taxa de Conclusão'}
                </p>
                <p className="text-xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  {metrics.taxaExito}
                </p>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#16C784] rounded-full transition-all duration-700"
                  style={{ width: metrics.taxaExito }}
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#16C784]/10 border border-[#16C784]/25 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#16C784]">Resumo</p>
              <p className="text-xs font-semibold text-slate-800 dark:text-[#F5F8FC] leading-relaxed">
                {user?.tipo === 'EXECUTOR'
                  ? `Você acumulou R$ ${metrics.ganhosMensais} em missões concluídas.`
                  : `Suas operações totalizam R$ ${metrics.ganhosMensais} concluídos com proteção Escrow.`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowPerformance(true)}
              className="w-full h-11 bg-slate-900 dark:bg-white/[0.07] hover:bg-slate-800 dark:hover:bg-white/[0.12] text-white border border-transparent dark:border-white/10 rounded-xl font-bold text-xs transition-colors"
            >
              Ver relatório de performance
            </button>
          </div>

          {user?.tipo !== 'EXECUTOR' ? (
            <Link
              href="/missoes/criar"
              className="group flex items-center justify-between bg-[#16C784] hover:bg-[#19d98f] p-6 rounded-3xl text-[#091321] shadow-lg shadow-[#16C784]/20 transition-all"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#091321]/70">Ação rápida</p>
                <p className="text-lg font-black tracking-tight mt-0.5">Criar Nova Missão</p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-[#091321] text-[#16C784] flex items-center justify-center group-hover:rotate-90 transition-transform duration-300">
                <Plus className="h-5 w-5" />
              </div>
            </Link>
          ) : (
            <div className="bg-white dark:bg-[#101D30]/60 border border-slate-200/80 dark:border-white/[0.07] p-6 rounded-3xl flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-[#16C784]/12 text-[#16C784] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-[#F5F8FC]">Status Operacional</p>
                <p className="text-xs text-slate-500 dark:text-[#8290A5] mt-0.5">
                  Conta ativa para receber novas missões no radar.
                </p>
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
