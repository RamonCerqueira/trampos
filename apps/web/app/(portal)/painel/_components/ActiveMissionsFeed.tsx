'use client';

import { Activity, ChevronRight, MapPin, Clock, Zap, Plus } from 'lucide-react';
import { clsx } from 'clsx';
import Link from 'next/link';

interface Mission {
  id: string;
  titulo: string;
  status: 'ABERTA' | 'ACEITA' | 'EM_EXECUCAO' | 'AGUARDANDO_APROVACAO' | 'EM_DISPUTA' | 'CONCLUIDA' | 'CANCELADA';
  valor: number;
  executorId?: string;
  clienteId: string;
  prazo?: string;
  endereco?: string;
  urgente?: boolean;
  criadoEm: string;
}

interface Props {
  missions: Mission[];
  userType?: string;
}

export function ActiveMissionsFeed({ missions, userType }: Props) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-[#F5F8FC] tracking-tight flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-[#16C784]" />
            {userType === 'EXECUTOR' ? 'Minhas Operações' : 'Missões Ativas'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8290A5] mt-0.5">
            {userType === 'EXECUTOR'
              ? 'Acompanhamento das suas tarefas em execução'
              : 'Monitoramento das operações em andamento'}
          </p>
        </div>
        <Link
          href="/missoes"
          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-[#8290A5] hover:text-[#16C784] hover:border-[#16C784]/40 transition-colors"
        >
          Ver todas
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {missions.length > 0 ? (
          missions.map((m) => {
            const deadline = m.prazo ? new Date(m.prazo).getTime() : 0;
            const start = new Date(m.criadoEm).getTime();
            const now = Date.now();
            const total = deadline - start;
            const elapsed = now - start;
            const progress = total > 0 ? Math.min(100, Math.max(0, (elapsed / total) * 100)) : 0;

            return (
              <Link
                key={m.id}
                href={`/missoes/${m.id}`}
                className="group block bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] p-6 rounded-2xl hover:border-[#16C784]/40 hover:shadow-xl hover:shadow-black/10 transition-all relative overflow-hidden"
              >
                <div className="absolute bottom-0 left-0 h-1 bg-slate-100 dark:bg-white/[0.06] w-full">
                  <div
                    className="h-full bg-[#16C784] transition-all duration-700"
                    style={{ width: `${m.status === 'ABERTA' ? 0 : progress}%` }}
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex-1 space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={clsx(
                          'px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border',
                          m.status === 'EM_EXECUCAO' && 'bg-[#16C784]/12 text-[#16C784] border-[#16C784]/25',
                          m.status === 'ABERTA' && 'bg-sky-500/12 text-sky-400 border-sky-500/25',
                          m.status === 'ACEITA' && 'bg-amber-500/12 text-amber-400 border-amber-500/25',
                          m.status === 'AGUARDANDO_APROVACAO' && 'bg-purple-500/12 text-purple-400 border-purple-500/25'
                        )}
                      >
                        {m.status.replace(/_/g, ' ')}
                      </span>
                      {m.urgente && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-red-500/12 text-red-400 border border-red-500/25 text-[10px] font-bold uppercase tracking-wider">
                          <Zap className="h-3 w-3" /> Urgente
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-[#F5F8FC] group-hover:text-[#16C784] transition-colors truncate">
                        {m.titulo}
                      </h3>
                      <div className="flex flex-wrap items-center gap-4 mt-1.5 text-slate-500 dark:text-[#8290A5]">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          <MapPin className="h-3.5 w-3.5 text-[#16C784]" />
                          {m.endereco || 'Remoto'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          <Clock className="h-3.5 w-3.5" />
                          {new Date(m.criadoEm).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 sm:border-l border-slate-200/70 dark:border-white/[0.07] sm:pl-6">
                    <div className="sm:text-right">
                      <p className="text-[10px] font-bold text-slate-400 dark:text-[#8290A5] uppercase tracking-wider">
                        Valor
                      </p>
                      <p className="text-2xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight tabular-nums">
                        <span className="text-xs font-bold text-[#16C784] mr-1">R$</span>
                        {m.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center text-slate-600 dark:text-[#F5F8FC] group-hover:bg-[#16C784] group-hover:text-[#091321] transition-colors">
                      <ChevronRight className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })
        ) : (
          <div className="py-16 px-6 text-center space-y-4 bg-white dark:bg-[#101D30]/50 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl">
            <div className="h-14 w-14 rounded-2xl bg-[#16C784]/10 border border-[#16C784]/20 flex items-center justify-center mx-auto text-[#16C784]">
              <Zap className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
                Nenhuma missão ativa no momento
              </p>
              <p className="text-xs text-slate-500 dark:text-[#8290A5] max-w-sm mx-auto">
                {userType === 'EXECUTOR'
                  ? 'Explore o radar de oportunidades para aceitar sua próxima missão.'
                  : 'Publique uma missão com pagamento protegido em Escrow para encontrar um executor.'}
              </p>
            </div>
            <div className="pt-2">
              <Link
                href={userType === 'EXECUTOR' ? '/missoes' : '/missoes/criar'}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-xs transition-colors"
              >
                <Plus className="h-4 w-4" />
                {userType === 'EXECUTOR' ? 'Explorar Missões' : 'Criar Nova Missão'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
