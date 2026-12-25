'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Sliders,
  AlertTriangle,
  Users,
  Wallet,
  ShieldCheck,
  Loader2,
  Save,
  CheckCircle2,
  AlertCircle,
  Ban,
  Search,
  Scale,
  ArrowRight,
  DollarSign,
  TrendingUp,
  Target,
  Clock,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';

type AdminTab = 'VISAO' | 'TARIFAS' | 'MISSOES' | 'USUARIOS' | 'FINANCEIRO';

interface ConfigTarifas {
  taxaBaseEntrega: number;
  valorPorKm: number;
  entregaMinima: number;
  distanciaMaximaKm: number;
  margemEntregaPercent: number;
  comissaoPadraoPercent: number;
  comissaoElitePercent: number;
  taxaDestaqueUrgente: number;
}

export default function AdminPage() {
  const [tab, setTab] = useState<AdminTab>('VISAO');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  const [metricas, setMetricas] = useState<any>(null);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [missoes, setMissoes] = useState<any[]>([]);
  const [filtroStatusMissao, setFiltroStatusMissao] = useState('TODAS');
  const [buscaUsuario, setBuscaUsuario] = useState('');
  const [financeiro, setFinanceiro] = useState<any>(null);

  const [config, setConfig] = useState<ConfigTarifas>({
    taxaBaseEntrega: 6,
    valorPorKm: 1.2,
    entregaMinima: 8,
    distanciaMaximaKm: 60,
    margemEntregaPercent: 20,
    comissaoPadraoPercent: 10,
    comissaoElitePercent: 5,
    taxaDestaqueUrgente: 4.9,
  });
  const [salvandoConfig, setSalvandoConfig] = useState(false);

  // Simulador interno exclusivo do Admin
  const [simKm, setSimKm] = useState(5);
  const [simRecompensa, setSimRecompensa] = useState(30);
  const [simUrgente, setSimUrgente] = useState(false);
  const [simElite, setSimElite] = useState(false);

  const aviso = (tipo: 'ok' | 'erro', texto: string) => {
    setFeedback({ tipo, texto });
    setTimeout(() => setFeedback(null), 4500);
  };

  const carregarTudo = useCallback(async () => {
    setLoading(true);
    try {
      const [m, u, c, ms, fin] = await Promise.all([
        apiFetch<any>('/api/admin/metricas').catch(() => null),
        apiFetch<any[]>('/api/admin/usuarios').catch(() => []),
        apiFetch<ConfigTarifas>('/api/admin/configuracoes').catch(() => null),
        apiFetch<any[]>('/api/admin/missoes').catch(() => []),
        apiFetch<any>('/api/admin/financeiro').catch(() => null),
      ]);
      if (m) setMetricas(m);
      setUsuarios(Array.isArray(u) ? u : []);
      if (c) setConfig(c);
      setMissoes(Array.isArray(ms) ? ms : []);
      if (fin) setFinanceiro(fin);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  const salvarTarifas = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoConfig(true);
    try {
      const salvo = await apiFetch<ConfigTarifas>('/api/admin/configuracoes', {
        method: 'PATCH',
        body: JSON.stringify(config),
      });
      setConfig(salvo);
      aviso('ok', 'Tarifas e regras salvas com sucesso (auditoria registrada).');
    } catch (err: any) {
      aviso('erro', err?.message ?? 'Erro ao salvar tarifas.');
    } finally {
      setSalvandoConfig(false);
    }
  };

  const alternarBanimento = async (id: string) => {
    try {
      await apiFetch(`/api/admin/usuarios/${id}/banir`, { method: 'POST' });
      setUsuarios((prev) => prev.map((u) => (u.id === id ? { ...u, ativo: !u.ativo } : u)));
      aviso('ok', 'Status do usuário atualizado.');
    } catch (err: any) {
      aviso('erro', err?.message ?? 'Erro ao atualizar usuário.');
    }
  };

  const resolverDisputa = async (missaoId: string, decisao: 'LIBERAR_EXECUTOR' | 'ESTORNAR_CLIENTE') => {
    try {
      await apiFetch(`/api/admin/missoes/${missaoId}/resolver`, {
        method: 'POST',
        body: JSON.stringify({
          decisao,
          motivo:
            decisao === 'LIBERAR_EXECUTOR'
              ? 'Liberado manualmente pela administração após análise.'
              : 'Estornado ao cliente manualmente pela administração.',
        }),
      });
      aviso('ok', decisao === 'LIBERAR_EXECUTOR' ? 'Pagamento liberado ao agente.' : 'Valor estornado ao cliente.');
      await carregarTudo();
    } catch (err: any) {
      aviso('erro', err?.message ?? 'Não foi possível resolver a missão.');
    }
  };

  // Cálculo do simulador interno
  const simBaseEntrega = Math.max(config.entregaMinima, config.taxaBaseEntrega + simKm * config.valorPorKm);
  const simMargemEntrega = simBaseEntrega * (config.margemEntregaPercent / 100);
  const simValorEntregaCliente = simBaseEntrega + simMargemEntrega;
  const simTaxaUrgente = simUrgente ? config.taxaDestaqueUrgente : 0;
  const simTotalCliente = simRecompensa + simValorEntregaCliente + simTaxaUrgente;
  const simComissaoPerc = simElite ? config.comissaoElitePercent : config.comissaoPadraoPercent;
  const simComissaoValor = simRecompensa * (simComissaoPerc / 100);
  const simRecebeExecutor = simRecompensa - simComissaoValor + simBaseEntrega;
  const simLucroPlataforma = simComissaoValor + simMargemEntrega + simTaxaUrgente;

  const disputasAbertas = missoes.filter((m) => m.status === 'EM_DISPUTA').length;
  const missoesFiltradas = missoes.filter(
    (m) => filtroStatusMissao === 'TODAS' || m.status === filtroStatusMissao
  );
  const usuariosFiltrados = usuarios.filter((u) => {
    const q = buscaUsuario.trim().toLowerCase();
    if (!q) return true;
    return u.nome?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-slate-400 dark:text-[#8290A5] font-semibold text-xs uppercase tracking-[0.2em]">
          Carregando painel executivo...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Administração
          </span>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight mt-0.5">
            Central Executiva Trampos
          </h1>
        </div>

        <Link href="/admin/suporte" className="font-bold text-sm bg-emerald-400 text-slate-950 rounded-xl px-4 py-3">Fila de suporte →</Link>
        <Link
          href="/admin/kyc"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-400 text-xs font-bold transition-colors self-start sm:self-auto"
        >
          Gestão de KYC
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {feedback && (
        <div
          className={clsx(
            'flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm font-semibold',
            feedback.tipo === 'ok'
              ? 'bg-[#16C784]/12 border-[#16C784]/35 text-[#54F5B0]'
              : 'bg-red-500/12 border-red-500/35 text-red-400'
          )}
        >
          {feedback.tipo === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {feedback.texto}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'VISAO', label: 'Visão Geral', icon: LayoutDashboard },
            { id: 'TARIFAS', label: 'Tarifas & 20%', icon: Sliders },
            { id: 'MISSOES', label: `Missões & Disputas (${disputasAbertas})`, icon: Scale },
            { id: 'USUARIOS', label: 'Usuários', icon: Users },
            { id: 'FINANCEIRO', label: 'Financeiro & Logs', icon: Wallet },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={clsx(
              'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0',
              tab === t.id
                ? 'bg-[#16C784] text-[#091321]'
                : 'bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-white'
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* ABA 1 — VISÃO GERAL */}
      {tab === 'VISAO' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-[#102438] to-[#0D1A2C] border border-[#16C784]/30 rounded-2xl p-5 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8290A5] flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-[#16C784]" /> Receita Plataforma
              </p>
              <p className="text-3xl font-black text-[#16C784] tabular-nums">
                R$ {(financeiro?.resumo?.receitaTotal ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-[11px] text-[#8290A5]">Comissões + 20% entrega</p>
            </div>

            <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl p-5 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8290A5] flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-sky-400" /> Margem Entrega (20%)
              </p>
              <p className="text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                R$ {(financeiro?.resumo?.totalMargemEntrega ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#8290A5]">Retido das entregas</p>
            </div>

            <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl p-5 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8290A5] flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-[#16C784]" /> Total de Missões
              </p>
              <p className="text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                {missoes.length}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#8290A5]">
                {disputasAbertas} em disputa
              </p>
            </div>

            <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl p-5 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8290A5] flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-amber-400" /> Usuários Cadastrados
              </p>
              <p className="text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                {usuarios.length}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#8290A5]">
                {metricas?.kycPendentes ?? 0} KYCs pendentes
              </p>
            </div>
          </div>

          {disputasAbertas > 0 && (
            <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/30 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-bold">{disputasAbertas} disputa(s) aguardando mediação</p>
                  <p className="text-xs opacity-80">Analise as provas GPS e decida entre liberar ao agente ou estornar.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFiltroStatusMissao('EM_DISPUTA');
                  setTab('MISSOES');
                }}
                className="h-9 px-4 rounded-xl bg-red-500 text-white text-xs font-bold"
              >
                Abrir disputas
              </button>
            </div>
          )}
        </div>
      )}

      {/* ABA 2 — TARIFAS & SIMULADOR INTERNO (EXCLUSIVO ADMIN) */}
      {tab === 'TARIFAS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={salvarTarifas}
            className="lg:col-span-7 bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 space-y-5 shadow-sm"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
                Tarifas de Entrega & Comissões
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#8290A5] mt-0.5">
                Esses cálculos rodam apenas no servidor — o cliente vê somente o valor final.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  { key: 'taxaBaseEntrega', label: 'Taxa base de entrega (R$)', step: '0.1' },
                  { key: 'valorPorKm', label: 'Valor por km (R$)', step: '0.1' },
                  { key: 'entregaMinima', label: 'Entrega mínima (R$)', step: '0.1' },
                  { key: 'distanciaMaximaKm', label: 'Distância máxima (km)', step: '1' },
                  { key: 'margemEntregaPercent', label: 'Margem plataforma entrega (%)', step: '0.5' },
                  { key: 'taxaDestaqueUrgente', label: 'Taxa destaque urgente (R$)', step: '0.1' },
                  { key: 'comissaoPadraoPercent', label: 'Comissão serviço padrão (%)', step: '0.5' },
                  { key: 'comissaoElitePercent', label: 'Comissão Elite KYC (%)', step: '0.5' },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    step={field.step}
                    min="0"
                    value={config[field.key]}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
                    }
                    className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#091321] border border-slate-200 dark:border-white/10 text-sm font-bold text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] tabular-nums"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={salvandoConfig}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-sm transition-colors disabled:opacity-60"
            >
              {salvandoConfig ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar tarifas
            </button>
          </form>

          {/* Simulador Interno Exclusivo do Admin */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#0F2438] to-[#091321] border border-[#16C784]/30 rounded-3xl p-6 text-[#F5F8FC] space-y-5 shadow-xl">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#54F5B0]">
                Simulador Interno (Privado)
              </p>
              <h3 className="text-lg font-bold mt-0.5">Projeção por Missão</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-[#8290A5]">Recompensa (R$)</label>
                <input
                  type="number"
                  value={simRecompensa}
                  onChange={(e) => setSimRecompensa(Math.max(0, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl bg-[#091321] border border-white/15 text-sm font-bold text-white tabular-nums outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#8290A5]">Distância (km)</label>
                <input
                  type="number"
                  step="0.5"
                  value={simKm}
                  onChange={(e) => setSimKm(Math.max(0, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl bg-[#091321] border border-white/15 text-sm font-bold text-white tabular-nums outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={simUrgente} onChange={(e) => setSimUrgente(e.target.checked)} className="accent-[#16C784]" />
                Urgente (+R$ {config.taxaDestaqueUrgente.toFixed(2)})
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={simElite} onChange={(e) => setSimElite(e.target.checked)} className="accent-[#16C784]" />
                Agente Elite ({config.comissaoElitePercent}%)
              </label>
            </div>

            <div className="space-y-2 pt-4 border-t border-white/10 text-xs">
              <div className="flex justify-between text-[#C5D0DF]">
                <span>Entrega base (repasse km):</span>
                <span className="font-bold tabular-nums">R$ {simBaseEntrega.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#54F5B0]">
                <span>Margem entrega ({config.margemEntregaPercent}%):</span>
                <span className="font-bold tabular-nums">+ R$ {simMargemEntrega.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-white font-semibold">
                <span>Entrega cobrada do cliente:</span>
                <span className="tabular-nums">R$ {simValorEntregaCliente.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10 text-sm">
                <span className="font-bold">Total pago pelo cliente:</span>
                <span className="font-black text-white tabular-nums">R$ {simTotalCliente.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#8290A5]">Agente recebe:</span>
                <span className="font-bold text-sky-400 tabular-nums">R$ {simRecebeExecutor.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base pt-2 border-t border-[#16C784]/30">
                <span className="font-bold text-[#54F5B0]">Lucro da plataforma:</span>
                <span className="font-black text-[#16C784] tabular-nums">R$ {simLucroPlataforma.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3 — MISSÕES & DISPUTAS */}
      {tab === 'MISSOES' && (
        <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center gap-2">
            {['TODAS', 'EM_DISPUTA', 'ABERTA', 'EM_EXECUCAO', 'AGUARDANDO_APROVACAO', 'CONCLUIDA'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFiltroStatusMissao(st)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors',
                  filtroStatusMissao === st
                    ? 'bg-[#16C784] text-[#091321]'
                    : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-[#8290A5]'
                )}
              >
                {st.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          {missoesFiltradas.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500 dark:text-[#8290A5]">
              Nenhuma missão encontrada para esse filtro.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {missoesFiltradas.map((m) => (
                <div key={m.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.07] text-[10px] font-bold text-slate-600 dark:text-[#C5D0DF]">
                        {m.status.replace(/_/g, ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#16C784]/12 text-[#16C784] text-[10px] font-bold">
                        {m.tipoOperacao}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Cliente: {m.cliente?.nome} • Agente: {m.executor?.nome || '—'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC] truncate">{m.titulo}</p>
                    <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                      Recompensa: R$ {Number(m.valor || 0).toFixed(2)} • Entrega: R$ {Number(m.valorEntrega || 0).toFixed(2)} • Total: R$ {Number(m.valorTotalCobrado || m.valor || 0).toFixed(2)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/missoes/${m.id}`}
                      className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-[#F5F8FC] inline-flex items-center"
                    >
                      Abrir
                    </Link>
                    {['EM_DISPUTA', 'AGUARDANDO_APROVACAO', 'EM_EXECUCAO', 'ACEITA'].includes(m.status) && (
                      <>
                        {m.executorId && (
                          <button
                            type="button"
                            onClick={() => resolverDisputa(m.id, 'LIBERAR_EXECUTOR')}
                            className="h-9 px-3 rounded-xl bg-[#16C784] text-[#091321] text-xs font-bold"
                          >
                            Liberar Agente
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => resolverDisputa(m.id, 'ESTORNAR_CLIENTE')}
                          className="h-9 px-3 rounded-xl bg-red-500/15 border border-red-500/35 text-red-400 text-xs font-bold"
                        >
                          Estornar Cliente
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ABA 4 — USUÁRIOS */}
      {tab === 'USUARIOS' && (
        <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 dark:border-white/[0.06]">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={buscaUsuario}
                onChange={(e) => setBuscaUsuario(e.target.value)}
                placeholder="Buscar por nome ou e-mail..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#091321] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {usuariosFiltrados.map((u) => (
              <div key={u.id} className="p-4 px-5 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">{u.nome}</p>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.07] text-[10px] font-bold text-slate-600 dark:text-[#C5D0DF]">
                      {u.tipo}
                    </span>
                    {u.verificado && (
                      <span className="px-2 py-0.5 rounded-md bg-[#16C784]/15 text-[#16C784] text-[10px] font-bold">
                        Elite 5%
                      </span>
                    )}
                    {!u.ativo && (
                      <span className="px-2 py-0.5 rounded-md bg-red-500/15 text-red-400 text-[10px] font-bold">
                        Banido
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#8290A5]">{u.email}</p>
                </div>

                {u.tipo !== 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => alternarBanimento(u.id)}
                    className={clsx(
                      'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold border transition-colors',
                      u.ativo
                        ? 'border-red-500/35 text-red-400 hover:bg-red-500/15'
                        : 'border-[#16C784]/35 text-[#16C784] hover:bg-[#16C784]/15'
                    )}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    {u.ativo ? 'Banir' : 'Reativar'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 5 — FINANCEIRO & AUDITORIA */}
      {tab === 'FINANCEIRO' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
              Receita Retida (Pagamentos)
            </h2>
            {(!financeiro?.pagamentos || financeiro.pagamentos.length === 0) ? (
              <p className="text-xs text-slate-500 dark:text-[#8290A5]">Nenhum pagamento concluído ainda.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/[0.05] text-xs">
                {financeiro.pagamentos.map((p: any) => (
                  <li key={p.id} className="py-3 flex justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-[#F5F8FC] truncate">
                        {p.missao?.titulo || 'Missão'}
                      </p>
                      <p className="text-slate-500 dark:text-[#8290A5]">
                        Comissão: R$ {Number(p.taxaPlataforma || 0).toFixed(2)} • Entrega (20%): R$ {Number(p.margemEntrega || 0).toFixed(2)}
                      </p>
                    </div>
                    <span className="font-black text-[#16C784] tabular-nums shrink-0">
                      + R$ {Number(p.receitaTotalSistema || p.taxaPlataforma || 0).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
              Log de Auditoria Admin
            </h2>
            {(!financeiro?.logs || financeiro.logs.length === 0) ? (
              <p className="text-xs text-slate-500 dark:text-[#8290A5]">Nenhuma ação registrada ainda.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/[0.05] text-xs">
                {financeiro.logs.map((l: any) => (
                  <li key={l.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-[#F5F8FC]">{l.acao}</p>
                      <p className="text-slate-500 dark:text-[#8290A5]">
                        {l.alvoTipo || 'Sistema'} {l.alvoId ? `• ${String(l.alvoId).slice(0, 8)}` : ''}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 shrink-0">
                      <Clock className="h-3 w-3" />
                      {new Date(l.criadoEm).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
