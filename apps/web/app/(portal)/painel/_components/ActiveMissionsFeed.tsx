'use client';

import { Activity, ChevronRight, MapPin, Clock, ShieldCheck, Zap, User, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import Link from 'next/link';

interface Mission {
  id: string;
  titulo: string;
  status: 'ABERTA' | 'ACEITA' | 'EM_EXECUCAO' | 'CONCLUIDA' | 'CANCELADA';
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
  userType?: 'EXECUTOR' | 'CLIENTE';
}

export function ActiveMissionsFeed({ missions, userType }: Props) {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between px-6">
        <div className="space-y-1">
           <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase flex items-center gap-4">
             <Activity className="h-7 w-7 text-emerald-500" />
             {userType === 'EXECUTOR' ? 'Minhas Operações' : 'Missões em Foco'}
           </h2>
           <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.3em]">
             {userType === 'EXECUTOR' ? 'Acompanhamento de Suas Tarefas' : 'Monitoramento de Operações Ativas'}
           </p>
        </div>
        <Link href="/missoes" className="px-6 py-2 rounded-full border border-zinc-100 dark:border-zinc-800 text-[9px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-widest hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all">
          Gerenciar Todas
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {missions.length > 0 ? missions.map((m) => {
          // Calculate progress if mission is in execution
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
              className="group block bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900 p-8 rounded-[3rem] hover:border-emerald-500/30 hover:shadow-2xl hover:shadow-emerald-500/5 transition-all relative overflow-hidden"
            >
               {/* Progress Bar Bottom */}
               <div className="absolute bottom-0 left-0 h-1.5 bg-zinc-100 dark:bg-zinc-900 w-full">
                  <div 
                    className={clsx(
                      "h-full transition-all duration-1000",
                      m.status === 'CONCLUIDA' ? 'bg-emerald-500' : 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                    )}
                    style={{ width: `${m.status === 'ABERTA' ? 0 : progress}%` }}
                  />
               </div>

               <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                  <div className="flex-1 space-y-4">
                     <div className="flex flex-wrap items-center gap-3">
                        <span className={clsx(
                          "px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] border",
                          m.status === 'EM_EXECUCAO' && "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
                          m.status === 'ABERTA' && "bg-blue-500/10 text-blue-500 border-blue-500/20",
                          m.status === 'ACEITA' && "bg-amber-500/10 text-amber-500 border-amber-500/20"
                        )}>
                          {m.status.replace('_', ' ')}
                        </span>
                        {m.urgente && (
                          <span className="flex items-center gap-1 px-3 py-1 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20 text-[9px] font-black uppercase tracking-[0.2em] animate-pulse">
                            <Zap className="h-3 w-3" /> Crítico
                          </span>
                        )}
                     </div>

                     <div className="space-y-1">
                        <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase group-hover:text-emerald-500 transition-colors leading-none">
                          {m.titulo}
                        </h3>
                        <div className="flex flex-wrap items-center gap-6 text-zinc-500 dark:text-zinc-500">
                           <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                              <MapPin className="h-4 w-4 text-emerald-500" />
                              {m.endereco || 'Remoto'}
                           </div>
                           <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                              <Clock className="h-4 w-4" />
                              {new Date(m.criadoEm).toLocaleDateString()}
                           </div>
                        </div>
                     </div>
                  </div>

                  <div className="flex items-center gap-8 md:border-l border-zinc-100 dark:border-zinc-900 md:pl-8">
                     <div className="space-y-1">
                        <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest text-right">Remuneração</p>
                        <div className="flex items-baseline gap-1">
                           <span className="text-xs font-black text-emerald-500">R$</span>
                           <p className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter">
                             {m.valor.toFixed(2)}
                           </p>
                        </div>
                     </div>

                     <div className="h-14 w-14 rounded-2xl bg-zinc-900 dark:bg-white flex items-center justify-center text-white dark:text-zinc-950 group-hover:bg-emerald-500 group-hover:text-zinc-950 transition-all shadow-xl">
                        <ChevronRight className="h-6 w-6 group-hover:translate-x-1 transition-transform" />
                     </div>
                  </div>
               </div>
            </Link>
          );
        }) : (
          <div className="py-24 text-center space-y-6 border-2 border-dashed border-zinc-100 dark:border-zinc-900 rounded-[3.5rem] opacity-40">
             <div className="h-20 w-20 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center mx-auto">
                <Zap className="h-10 w-10 text-zinc-400" />
             </div>
             <div className="space-y-1">
                <p className="text-sm font-black uppercase tracking-tighter">Nenhuma Operação no Radar</p>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                   {userType === 'EXECUTOR' ? 'Aguarde novas missões na sua região.' : 'Crie uma nova missão para começar.'}
                </p>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
