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
import Link from 'next/link';
import { apiFetch } from '../../_lib/api';
import { WelcomeHero } from './_components/WelcomeHero';
import { MetricGrid } from './_components/MetricGrid';
import { ActiveMissionsFeed } from './_components/ActiveMissionsFeed';
import { ModalPerformance } from './_components/ModalPerformance';
import clsx from 'clsx';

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
        {/* Radar Regional */}
        <div className="lg:col-span-8 bg-white dark:bg-[#101D30]/85 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-white/[0.07] relative overflow-hidden min-h-[340px] flex flex-col justify-between shadow-sm dark:shadow-xl dark:shadow-black/25">
          {/* Grid sutil de radar */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(22,199,132,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(22,199,132,0.05)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)] pointer-events-none" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-56 h-56 rounded-full border border-[#16C784]/15" />
            <div className="absolute w-96 h-96 rounded-full border border-[#16C784]/10" />
          </div>

          {/* Topo do Radar */}
          <div className="relative z-10 flex items-center justify-between px-7 pt-6">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#16C784] shadow-[0_0_10px_rgba(22,199,132,0.9)] animate-pulse" />
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-600 dark:text-[#F5F8FC]">
                Radar de Região
              </h3>
            </div>
            <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-[#8290A5]">
              Alcance: 15 km
            </span>
          </div>

          {/* Área Central do Radar */}
          <div className="relative z-10 flex-1 flex items-center justify-center px-7 py-6 min-h-[190px]">
            {qtdAbertas > 0 ? (
              <div className="relative h-[190px] w-full">
                {missoesDisponiveis.slice(0, 6).map((m, i) => (
                  <div
                    key={m.id}
                    className="absolute"
                    style={{
                      top: `${14 + i * 13}%`,
                      left: `${12 + i * 14}%`,
                    }}
                  >
                    <Link href={`/missoes/${m.id}`} className="group/marker relative block">
                      <Target className="h-6 w-6 text-[#16C784] hover:scale-125 transition-transform drop-shadow-[0_0_10px_rgba(22,199,132,0.8)]" />
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-[#091321] border border-[#16C784]/40 px-3.5 py-2 rounded-xl opacity-0 group-hover/marker:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-xl pointer-events-none">
                        <p className="text-xs font-bold text-[#F5F8FC]">{m.titulo}</p>
                        <p className="text-[11px] font-bold text-[#16C784]">
                          R$ {Number(m.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    </Link>
                  </div>
                ))}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="h-9 w-9 bg-sky-500/15 rounded-full flex items-center justify-center border border-sky-400/40">
                    <div className="h-2.5 w-2.5 bg-sky-400 rounded-full shadow-[0_0_12px_rgba(56,189,248,1)]" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-3 max-w-sm">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-[#16C784]/12 border border-[#16C784]/25 flex items-center justify-center text-[#16C784]">
                  <Compass className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">
                    Nenhuma missão aberta no raio atual
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                    Assim que novas oportunidades forem publicadas na região, elas aparecerão aqui em tempo real.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Rodapé do Radar */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-7 py-4 border-t border-slate-200/70 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#091321]/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <MapPin className="h-4 w-4 text-[#16C784] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 dark:text-[#8290A5] uppercase tracking-wider">
                  Localização
                </p>
                <p className="text-xs font-semibold text-slate-700 dark:text-[#F5F8FC] truncate">
                  {user?.endereco || 'Defina seu endereço no perfil'}
                </p>
              </div>
            </div>
            <Link
              href="/missoes"
              className="h-9 px-4 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/[0.11] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-[#F5F8FC] inline-flex items-center gap-2 transition-colors"
            >
              Ver missões
              <ArrowRight className="h-3.5 w-3.5 text-[#16C784]" />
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
