'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  ExternalLink,
  AlertCircle,
  Search,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../../_lib/api';

export default function AdminKycPage() {
  const [pendentes, setPendentes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [motivo, setMotivo] = useState('');
  const [busca, setBusca] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string; tipo: 'ok' | 'erro' } | null>(null);

  useEffect(() => {
    loadPendentes();
  }, []);

  async function loadPendentes() {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>('/api/admin/verificacoes');
      const lista = Array.isArray(data) ? data : [];
      setPendentes(lista);
      if (lista.length > 0 && !selectedUser) {
        setSelectedUser(lista[0]);
      }
    } catch (e) {
      console.error('Erro ao carregar KYC:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleDecision = async (status: 'APPROVED' | 'REJECTED') => {
    if (!selectedUser) return;
    if (status === 'REJECTED' && motivo.trim().length < 5) {
      setFeedback({ msg: 'Informe o motivo da rejeição (mínimo 5 caracteres).', tipo: 'erro' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/verificacoes/${selectedUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, motivo: motivo.trim() || undefined }),
      });
      setFeedback({
        msg:
          status === 'APPROVED'
            ? `Identidade de ${selectedUser.nome} aprovada — taxa Elite 5% ativada.`
            : `Documentação de ${selectedUser.nome} rejeitada.`,
        tipo: 'ok',
      });
      setSelectedUser(null);
      setMotivo('');
      await loadPendentes();
    } catch (e: any) {
      setFeedback({ msg: e?.message ?? 'Erro ao processar verificação.', tipo: 'erro' });
    } finally {
      setSubmitting(false);
    }
  };

  const filtrados = pendentes.filter((p) => {
    const q = busca.trim().toLowerCase();
    if (!q) return true;
    return p.nome?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-slate-400 dark:text-[#8290A5] font-semibold text-xs uppercase tracking-[0.2em]">
          Carregando fila de KYC...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="h-10 w-10 rounded-xl bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-[#8290A5] hover:text-[#16C784] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              Auditoria de Identidade
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
              Gestão de KYC
            </h1>
          </div>
        </div>

        <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-[#F5F8FC] self-start sm:self-auto">
          <Clock className="h-4 w-4 text-amber-400" />
          {pendentes.length} {pendentes.length === 1 ? 'pendente' : 'pendentes'}
        </span>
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
          {feedback.tipo === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Grid Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Fila à esquerda */}
        <div className="lg:col-span-4 bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 dark:border-white/[0.06] space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-[#8290A5]">
              Fila de Espera ({filtrados.length})
            </h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome ou e-mail..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#091321] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
              />
            </div>
          </div>

          {filtrados.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CheckCircle2 className="h-9 w-9 text-[#16C784] mx-auto" />
              <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">Fila limpa!</p>
              <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                Nenhuma verificação aguardando análise.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/[0.05] max-h-[540px] overflow-y-auto">
              {filtrados.map((p) => {
                const active = selectedUser?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedUser(p);
                      setMotivo('');
                    }}
                    className={clsx(
                      'w-full p-4 text-left flex items-center justify-between gap-3 transition-colors',
                      active
                        ? 'bg-[#16C784]/12 border-l-2 border-[#16C784]'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC] truncate">
                        {p.nome}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#8290A5] truncate">{p.email}</p>
                    </div>
                    <Eye
                      className={clsx(
                        'h-4 w-4 shrink-0',
                        active ? 'text-[#16C784]' : 'text-slate-400 dark:text-[#8290A5]'
                      )}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Painel de Análise à direita */}
        <div className="lg:col-span-8">
          {selectedUser ? (
            <div className="bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/25">
              <div className="px-6 py-5 border-b border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-[#091321]/50">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-[#F5F8FC]">
                    {selectedUser.nome}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                    {selectedUser.email} • Protocolo #{String(selectedUser.id).slice(0, 8)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[11px] font-bold">
                  <Clock className="h-3.5 w-3.5" />
                  Em análise
                </span>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#8290A5]">
                    Documento de Identidade
                  </p>
                  <div className="aspect-video rounded-2xl bg-[#091321] border border-slate-200 dark:border-white/10 overflow-hidden relative group">
                    {selectedUser.documentoUrl ? (
                      <>
                        <img
                          src={selectedUser.documentoUrl}
                          className="w-full h-full object-cover"
                          alt="Documento"
                        />
                        <a
                          href={selectedUser.documentoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute inset-0 bg-[#091321]/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-bold gap-2"
                        >
                          <ExternalLink className="h-5 w-5" />
                          Abrir em tela cheia
                        </a>
                      </>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400">
                        Documento não enviado
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#8290A5]">
                    Selfie de Confirmação
                  </p>
                  <div className="aspect-video rounded-2xl bg-[#091321] border border-slate-200 dark:border-white/10 overflow-hidden relative group">
                    {selectedUser.selfieUrl ? (
                      <>
                        <img
                          src={selectedUser.selfieUrl}
                          className="w-full h-full object-cover"
                          alt="Selfie"
                        />
                        <a
                          href={selectedUser.selfieUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute inset-0 bg-[#091321]/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-bold gap-2"
                        >
                          <ExternalLink className="h-5 w-5" />
                          Abrir em tela cheia
                        </a>
                      </>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400">
                        Selfie não enviada
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 dark:border-white/[0.06] bg-slate-50/50 dark:bg-[#091321]/40 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                    Motivo / observação (obrigatório para rejeitar)
                  </label>
                  <textarea
                    rows={3}
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Ex.: Foto do documento ilegível ou rosto encoberto na selfie..."
                    className="w-full p-3.5 rounded-xl bg-white dark:bg-[#101D30] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('REJECTED')}
                    className="h-11 rounded-xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/35 text-red-400 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                    Rejeitar documentação
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('APPROVED')}
                    className="h-11 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-xs inline-flex items-center justify-center gap-2 shadow-lg shadow-[#16C784]/20 transition-colors disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Aprovar e ativar Elite 5%
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="min-h-[420px] flex flex-col items-center justify-center text-center p-10 bg-white dark:bg-[#101D30]/50 rounded-3xl border border-dashed border-slate-300 dark:border-white/10 space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-[#16C784]/12 border border-[#16C784]/25 flex items-center justify-center text-[#16C784]">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
                Selecione uma solicitação
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#8290A5] max-w-xs">
                Escolha um usuário na fila à esquerda para revisar o documento e a selfie.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
