'use client';

import { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Search, 
  Eye, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  Loader2,
  ExternalLink,
  ShieldAlert,
  Calendar
} from 'lucide-react';
import { apiFetch } from '../../../_lib/api';
import { Botao } from '../../../_components/Botao';
import { AlertaFeedback } from '../../../_components/AlertaFeedback';
import { clsx } from 'clsx';

export default function AdminKycPage() {
  const [pendentes, setPendentes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [motivo, setMotivo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string, tipo: 'sucesso' | 'erro' } | null>(null);

  useEffect(() => {
    loadPendentes();
  }, []);

  async function loadPendentes() {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>('/api/admin/verificacoes');
      setPendentes(data);
    } catch (e) {
      console.error('Erro ao carregar KYC:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleDecision = async (status: 'APPROVED' | 'REJECTED') => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/admin/verificacoes/${selectedUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, motivo })
      });
      setFeedback({ msg: `Usuário ${status === 'APPROVED' ? 'Aprovado' : 'Rejeitado'} com sucesso.`, tipo: 'sucesso' });
      setSelectedUser(null);
      setMotivo('');
      loadPendentes();
    } catch (e: any) {
      setFeedback({ msg: e.message, tipo: 'erro' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
        <p className="text-zinc-500 font-black text-[10px] uppercase tracking-[0.4em]">Carregando Fila de Auditoria...</p>
      </div>
    );
  }

  return (
    <div className="max-w-full space-y-12 pb-40">
      {/* Admin Header */}
      <div className="bg-zinc-900 p-12 rounded-[3.5rem] border border-white/5 relative overflow-hidden shadow-2xl">
         <div className="absolute top-0 right-0 p-12 opacity-5">
            <ShieldAlert className="h-48 w-48 text-red-500" />
         </div>
         <div className="space-y-4 relative z-10">
            <h1 className="text-5xl font-black tracking-tighter uppercase leading-none">Backoffice: KYC</h1>
            <p className="text-zinc-500 font-medium max-w-md">Painel de auditoria de identidade. Revise documentos e selfies com rigor tático.</p>
         </div>
      </div>

      {feedback && <AlertaFeedback mensagem={feedback.msg} tipo={feedback.tipo} aoFechar={() => setFeedback(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* List of Pending */}
        <div className="lg:col-span-4 space-y-4">
           <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500 px-4">Fila de Espera ({pendentes.length})</h3>
           {pendentes.length === 0 ? (
             <div className="p-12 text-center bg-zinc-50 dark:bg-zinc-900/50 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800">
                <CheckCircle className="h-10 w-10 text-emerald-500 mx-auto mb-4" />
                <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">Tudo Limpo!</p>
             </div>
           ) : (
             <div className="space-y-3">
                {pendentes.map(p => (
                   <button 
                    key={p.id}
                    onClick={() => setSelectedUser(p)}
                    className={clsx(
                      "w-full p-6 rounded-3xl border text-left transition-all flex items-center justify-between group",
                      selectedUser?.id === p.id 
                        ? "bg-white dark:bg-zinc-800 border-emerald-500 shadow-lg" 
                        : "bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700"
                    )}
                   >
                      <div className="space-y-1">
                         <p className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-tight">{p.nome}</p>
                         <p className="text-[10px] text-zinc-500 font-medium">{p.email}</p>
                      </div>
                      <div className="h-10 w-10 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
                         <Eye className="h-4 w-4 group-hover:text-white" />
                      </div>
                   </button>
                ))}
             </div>
           )}
        </div>

        {/* Auditor View */}
        <div className="lg:col-span-8">
           {selectedUser ? (
              <div className="bg-white dark:bg-zinc-950 rounded-[3.5rem] border border-zinc-100 dark:border-zinc-900 shadow-2xl overflow-hidden animate-in slide-in-from-right-10 duration-500">
                 <div className="p-10 border-b border-zinc-50 dark:border-zinc-900 flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/30">
                    <div className="space-y-1">
                       <h2 className="text-2xl font-black uppercase tracking-tighter">{selectedUser.nome}</h2>
                       <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Protocolo: #{selectedUser.id.slice(0,8)}</p>
                    </div>
                    <div className="px-4 py-2 bg-orange-500/10 text-orange-500 rounded-xl text-[10px] font-black uppercase tracking-widest border border-orange-500/20 flex items-center gap-2">
                       <Clock className="h-3 w-3" /> Pendente
                    </div>
                 </div>

                 <div className="p-10 grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Documento de Identidade</h4>
                       <div className="aspect-video rounded-[2rem] border-4 border-white dark:border-zinc-800 shadow-2xl overflow-hidden relative group">
                          <img src={selectedUser.documentoUrl} className="w-full h-full object-cover" alt="Documento" />
                          <a href={selectedUser.documentoUrl} target="_blank" className="absolute inset-0 bg-zinc-950/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                             <ExternalLink className="h-8 w-8 text-white" />
                          </a>
                       </div>
                    </div>
                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Selfie do Usuário</h4>
                       <div className="aspect-square rounded-[2rem] border-4 border-white dark:border-zinc-800 shadow-2xl overflow-hidden relative group">
                          <img src={selectedUser.selfieUrl} className="w-full h-full object-cover" alt="Selfie" />
                          <a href={selectedUser.selfieUrl} target="_blank" className="absolute inset-0 bg-zinc-950/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                             <ExternalLink className="h-8 w-8 text-white" />
                          </a>
                       </div>
                    </div>
                 </div>

                 <div className="p-10 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-100 dark:border-zinc-800 space-y-8">
                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Motivo da Decisão (Obrigatório se Rejeitar)</h4>
                       <textarea 
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        placeholder="Ex: Foto do documento está ilegível ou selfie não condiz com o documento..."
                        className="w-full p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium text-sm"
                        rows={3}
                       />
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                       <Botao 
                        onClick={() => handleDecision('REJECTED')}
                        loading={submitting}
                        variante="perigo" 
                        className="h-16 rounded-2xl gap-3 text-xs"
                       >
                          <XCircle className="h-5 w-5" /> Rejeitar Documentação
                       </Botao>
                       <Botao 
                        onClick={() => handleDecision('APPROVED')}
                        loading={submitting}
                        variante="esmeralda" 
                        className="h-16 rounded-2xl gap-3 text-xs"
                       >
                          <CheckCircle className="h-5 w-5" /> Aprovar Identidade
                       </Botao>
                    </div>
                 </div>
              </div>
           ) : (
              <div className="h-[600px] flex flex-col items-center justify-center text-center space-y-8 bg-white dark:bg-zinc-950/50 rounded-[3.5rem] border-2 border-dashed border-zinc-200 dark:border-zinc-800">
                 <div className="h-28 w-28 bg-zinc-50 dark:bg-zinc-900 rounded-[2.5rem] flex items-center justify-center shadow-xl">
                    <ShieldCheck className="h-12 w-12 text-zinc-200" />
                 </div>
                 <div className="space-y-2">
                    <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase">Auditando Segurança</h3>
                    <p className="text-zinc-400 max-w-xs mx-auto font-medium text-sm">Selecione um operador na fila para iniciar o processo de validação de documentos.</p>
                 </div>
              </div>
           )}
        </div>
      </div>
    </div>
  );
}
