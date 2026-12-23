'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  ShieldAlert,
  Search,
  CheckCircle2,
  TrendingUp,
  UserMinus,
  ShieldCheck,
  Wallet,
  Loader2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';

interface MetricasAdmin {
  usuarios: { total: number; ativos: number; verificados: number; kycPendentes: number };
  missoes: { abertas: number; concluidas: number; emDisputa: number };
  denunciasAbertas: number;
  financeiro: {
    pagamentosLiquidados: number;
    gmvTotal: number;
    receitaComissoes: number;
    valorRepassadoExecutores: number;
  };
}

export default function AdminPage() {
  const [metricas, setMetricas] = useState<MetricasAdmin | null>(null);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banningId, setBanningId] = useState<string | null>(null);

  const carregarDados = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, u] = await Promise.all([
        apiFetch<MetricasAdmin>('/api/admin/metricas'),
        apiFetch<any[]>('/api/admin/usuarios'),
      ]);
      setMetricas(m);
      setUsuarios(Array.isArray(u) ? u : []);
    } catch (err: any) {
      setError(err?.message ?? 'Não foi possível carregar os dados administrativos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const handleBanir = async (id: string) => {
    setBanningId(id);
    try {
      await apiFetch(`/api/admin/usuarios/${id}/banir`, { method: 'POST' });
      await carregarDados();
    } catch (err: any) {
      setError(err?.message ?? 'Erro ao suspender usuário.');
    } finally {
      setBanningId(null);
    }
  };

  const usuariosFiltrados = usuarios.filter((u) => {
    const q = busca.trim().toLowerCase();
    if (!q) return true;
    return (
      String(u.nome ?? '').toLowerCase().includes(q) ||
      String(u.email ?? '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-4">
        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
        <p className="text-xs font-black uppercase tracking-widest text-zinc-400">
          Carregando Métricas Administrativas...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20">
      {/* Admin Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-zinc-950 p-10 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500 rounded-full -mr-32 -mt-32 opacity-20 blur-3xl" />

        <div className="relative z-10 space-y-2">
          <h1 className="text-3xl font-black tracking-tight uppercase">Painel Administrativo</h1>
          <p className="text-zinc-400 font-medium text-sm">
            Métricas financeiras reais, moderação KYC e gestão de usuários.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-6">
          <div className="text-right border-r border-white/10 pr-6">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">GMV Total</p>
            <p className="text-2xl font-black">
              R$ {(metricas?.financeiro.gmvTotal ?? 0).toFixed(2)}
            </p>
          </div>
          <div className="text-right border-r border-white/10 pr-6">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
              Receita Comissões
            </p>
            <p className="text-2xl font-black text-emerald-400">
              R$ {(metricas?.financeiro.receitaComissoes ?? 0).toFixed(2)}
            </p>
          </div>
          <Link
            href="/admin/kyc"
            className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-emerald-500 text-zinc-950 font-black text-xs uppercase tracking-widest hover:bg-emerald-400 transition-colors"
          >
            <ShieldCheck className="h-4 w-4" />
            Fila KYC ({metricas?.usuarios.kycPendentes ?? 0})
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-bold border border-red-100 dark:border-red-500/20">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPIs Reais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <AdminStatCard
          title="Usuários Ativos"
          value={`${metricas?.usuarios.ativos ?? 0} / ${metricas?.usuarios.total ?? 0}`}
          subtitle={`${metricas?.usuarios.verificados ?? 0} verificados KYC`}
          icon={Users}
          color="blue"
        />
        <AdminStatCard
          title="Missões Concluídas"
          value={String(metricas?.missoes.concluidas ?? 0)}
          subtitle={`${metricas?.missoes.abertas ?? 0} abertas agora`}
          icon={CheckCircle2}
          color="emerald"
        />
        <AdminStatCard
          title="Disputas / Denúncias"
          value={`${metricas?.missoes.emDisputa ?? 0} / ${metricas?.denunciasAbertas ?? 0}`}
          subtitle="Em aberto para mediação"
          icon={ShieldAlert}
          color="red"
        />
        <AdminStatCard
          title="Repassado a Executores"
          value={`R$ ${(metricas?.financeiro.valorRepassadoExecutores ?? 0).toFixed(2)}`}
          subtitle={`${metricas?.financeiro.pagamentosLiquidados ?? 0} pagamentos`}
          icon={Wallet}
          color="emerald"
        />
      </div>

      {/* Gestão de Usuários */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-xl font-black text-zinc-900 dark:text-white flex items-center gap-2 uppercase tracking-tight">
            <Users className="h-5 w-5 text-emerald-500" />
            Gerenciar Usuários ({usuariosFiltrados.length})
          </h2>
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome ou e-mail..."
              className="h-11 pl-10 pr-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 outline-none focus:border-emerald-500 text-sm w-72 dark:text-white"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50">
                  <th className="px-8 py-5 text-xs font-bold text-zinc-400 uppercase tracking-widest">Usuário</th>
                  <th className="px-8 py-5 text-xs font-bold text-zinc-400 uppercase tracking-widest">Tipo</th>
                  <th className="px-8 py-5 text-xs font-bold text-zinc-400 uppercase tracking-widest">Reputação</th>
                  <th className="px-8 py-5 text-xs font-bold text-zinc-400 uppercase tracking-widest">Status</th>
                  <th className="px-8 py-5 text-xs font-bold text-zinc-400 uppercase tracking-widest text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {usuariosFiltrados.map((u) => (
                  <tr key={u.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-all">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 font-bold text-sm">
                          {String(u.nome ?? 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                            {u.nome}
                            {u.verificado && <ShieldCheck className="h-4 w-4 text-emerald-500" />}
                          </p>
                          <p className="text-xs text-zinc-400 font-medium">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <span
                        className={clsx(
                          'px-2.5 py-1 rounded-lg text-[10px] font-bold border',
                          u.tipo === 'EXECUTOR'
                            ? 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-500/10 dark:border-purple-500/20'
                            : 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-500/10 dark:border-blue-500/20'
                        )}
                      >
                        {u.tipo}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-1.5 font-bold text-sm text-zinc-700 dark:text-zinc-300">
                        <TrendingUp className="h-4 w-4 text-amber-500" />
                        {Number(u.reputacao ?? 0).toFixed(1)}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <span
                        className={clsx(
                          'px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase',
                          u.ativo
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10'
                            : 'bg-red-50 text-red-600 dark:bg-red-500/10'
                        )}
                      >
                        {u.ativo ? 'ATIVO' : 'SUSPENSO'}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-center">
                      {u.ativo && u.tipo !== 'ADMIN' ? (
                        <button
                          type="button"
                          disabled={banningId === u.id}
                          onClick={() => handleBanir(u.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 text-xs font-bold hover:bg-red-100 transition-colors disabled:opacity-50"
                        >
                          {banningId === u.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserMinus className="h-3.5 w-3.5" />
                          )}
                          Suspender
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {usuariosFiltrados.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-8 py-12 text-center text-sm text-zinc-400">
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: any;
  color: 'blue' | 'emerald' | 'red';
}) {
  const colorMap = {
    blue: 'bg-blue-500/10 text-blue-500',
    emerald: 'bg-emerald-500/10 text-emerald-500',
    red: 'bg-red-500/10 text-red-500',
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-7 rounded-[2rem] shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className={clsx('h-12 w-12 rounded-2xl flex items-center justify-center', colorMap[color])}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <div>
        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{title}</p>
        <p className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight mt-1">{value}</p>
        <p className="text-xs text-zinc-400 font-medium mt-1">{subtitle}</p>
      </div>
    </div>
  );
}
