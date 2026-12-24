'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  Star,
  MapPin,
  Award,
  CheckCircle2,
  Calendar,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { apiFetch } from '../../../_lib/api';

export default function PerfilPublicoPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const { id } = use(paramsPromise);
  const [perfil, setPerfil] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<any>(`/api/usuarios/${id}/publico`)
      .then(setPerfil)
      .catch((e) => setErro(e?.message ?? 'Perfil não encontrado.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Carregando perfil público...
        </p>
      </div>
    );
  }

  if (erro || !perfil) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <p className="text-lg font-bold text-slate-900 dark:text-[#F5F8FC]">
          {erro || 'Perfil não encontrado.'}
        </p>
        <Link
          href="/missoes"
          className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#16C784] text-[#091321] font-bold text-xs"
        >
          Voltar para missões
        </Link>
      </div>
    );
  }

  const initials = (perfil.nome || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p: string) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <Link
        href="/missoes"
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-[#8290A5] hover:text-[#16C784] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </Link>

      {/* Card Principal */}
      <div className="rounded-3xl bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] overflow-hidden shadow-sm dark:shadow-2xl dark:shadow-black/25">
        <div className="h-28 bg-gradient-to-r from-[#091321] via-[#0F2438] to-[#0B1E2E] relative">
          <div className="absolute -top-12 right-10 w-56 h-56 bg-[#16C784]/20 blur-[70px] rounded-full pointer-events-none" />
        </div>

        <div className="px-6 md:px-8 pb-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="h-24 w-24 rounded-2xl border-4 border-white dark:border-[#101D30] bg-[#091321] shadow-xl overflow-hidden flex items-center justify-center shrink-0">
                {perfil.fotoUrl ? (
                  <img src={perfil.fotoUrl} alt={perfil.nome} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-3xl font-black text-[#16C784]">{initials}</span>
                )}
              </div>

              <div className="space-y-1 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
                    {perfil.nome}
                  </h1>
                  {perfil.verificado && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#16C784]/15 border border-[#16C784]/35 text-[#16C784] text-[10px] font-bold uppercase tracking-wider">
                      <ShieldCheck className="h-3 w-3" />
                      Verificado
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-[#8290A5]">
                  <span className="font-semibold uppercase tracking-wider">
                    {perfil.tipo === 'EXECUTOR' ? 'AGENTE' : perfil.tipo}
                  </span>
                  {(perfil.cidade || perfil.estado) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#16C784]" />
                      {[perfil.cidade, perfil.estado].filter(Boolean).join(' - ')}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Desde {new Date(perfil.criadoEm).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {perfil.bio && (
            <p className="mt-5 text-sm text-slate-600 dark:text-[#C5D0DF] leading-relaxed">
              {perfil.bio}
            </p>
          )}

          {/* Métricas Públicas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-white/[0.06]">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#091321]/60 border border-slate-200/60 dark:border-white/[0.05] flex items-center gap-3">
              <Star className="h-5 w-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#8290A5]">Reputação</p>
                <p className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  {perfil.reputacao ? Number(perfil.reputacao).toFixed(1) : '5.0'} / 5.0
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#091321]/60 border border-slate-200/60 dark:border-white/[0.05] flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#16C784] shrink-0" />
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#8290A5]">Missões concluídas</p>
                <p className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  {perfil.stats?.missoesConcluidas ?? 0}
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#091321]/60 border border-slate-200/60 dark:border-white/[0.05] flex items-center gap-3">
              <Award className="h-5 w-5 text-sky-400 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#8290A5]">Nível</p>
                <p className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  Nível {perfil.nivel ?? 1}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Avaliações */}
      <div className="rounded-3xl bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-4 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC] flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#16C784]" />
          Avaliações recebidas ({perfil.avaliacoes?.length ?? 0})
        </h2>

        {!perfil.avaliacoes || perfil.avaliacoes.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-[#8290A5] py-6 text-center">
            Este usuário ainda não possui avaliações públicas.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {perfil.avaliacoes.map((av: any) => (
              <li key={av.id} className="py-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">
                    {av.avaliador?.nome || 'Usuário'}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400" />
                    {av.nota}.0
                  </span>
                </div>
                {av.comentario && (
                  <p className="text-xs text-slate-600 dark:text-[#C5D0DF] leading-relaxed">
                    {av.comentario}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
