'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
   X,
   TrendingUp,
   Zap,
   Target,
   Star,
   Clock,
   ShieldCheck,
   Award,
   ArrowUpRight,
   BarChart3
} from 'lucide-react';

import { clsx } from 'clsx';
import { Botao } from '@/_components/Botao';

interface Props {
   aberto: boolean;
   aoFechar: () => void;
   userType?: 'EXECUTOR' | 'CLIENTE';
}

export function ModalPerformance({ aberto, aoFechar, userType }: Props) {
   const isExecutor = userType === 'EXECUTOR';

   const dadosGrafico = [
      { mes: 'Jan', valor: 45, altura: '40%' },
      { mes: 'Fev', valor: 52, altura: '55%' },
      { mes: 'Mar', valor: 38, altura: '35%' },
      { mes: 'Abr', valor: 65, altura: '75%' },
      { mes: 'Mai', valor: 85, altura: '95%' },
   ];

   return (
      <AnimatePresence>
         {aberto && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
               <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={aoFechar}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm"
               />

               <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-zinc-950 border border-white/10 w-full max-w-5xl rounded-[3.5rem] shadow-2xl relative overflow-hidden flex flex-col md:flex-row h-[85vh] max-h-[900px]"
               >
                  {/* Left Column: Visuals & Branding */}
                  <div className="w-full md:w-2/5 bg-gradient-to-br from-emerald-600/20 to-zinc-950 p-12 flex flex-col justify-between relative overflow-hidden border-r border-white/5">
                     <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none" />

                     <div className="space-y-8 relative z-10">
                        <div className="h-16 w-16 rounded-2xl bg-emerald-500 flex items-center justify-center text-zinc-950 shadow-2xl shadow-emerald-500/20">
                           <BarChart3 className="h-8 w-8" />
                        </div>
                        <div className="space-y-2">
                           <h2 className="text-4xl font-black tracking-tighter uppercase leading-none">Dossiê de<br />Performance</h2>
                           <p className="text-[10px] font-bold text-emerald-500/60 uppercase tracking-[0.4em]">Análise Tática de Operações</p>
                        </div>
                        <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10 backdrop-blur-md space-y-4">
                           <div className="flex items-center gap-4 text-xs font-black uppercase tracking-widest text-emerald-500">
                              <Award className="h-5 w-5" />
                              Nível Elite Alcançado
                           </div>
                           <p className="text-[10px] text-zinc-400 font-bold leading-relaxed uppercase tracking-tight">
                              Você está no top 3% dos usuários da plataforma. Sua eficiência gerou um aumento de 24% na rentabilidade este trimestre.
                           </p>
                        </div>
                     </div>

                     <div className="relative z-10 space-y-2">
                        <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Sincronizado via Radar Tático</p>
                        <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">© 2026 MISSÃO CUMPRIDA GLOBAL</p>
                     </div>
                  </div>

                  {/* Right Column: Data & Stats */}
                  <div className="flex-1 p-12 overflow-y-auto space-y-12 custom-scrollbar">
                     <button
                        onClick={aoFechar}
                        className="absolute top-8 right-8 h-12 w-12 rounded-full bg-zinc-900 border border-white/5 flex items-center justify-center text-zinc-500 hover:text-white hover:bg-zinc-800 transition-all z-20"
                     >
                        <X className="h-6 w-6" />
                     </button>

                     {/* Metrics HUD */}
                     <div className="grid grid-cols-2 gap-6">
                        <div className="bg-zinc-900/50 p-8 rounded-[2.5rem] border border-white/5 space-y-2">
                           <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Total Líquido</p>
                           <div className="flex items-baseline gap-2">
                              <span className="text-sm font-black text-emerald-500">R$</span>
                              <h3 className="text-4xl font-black tracking-tighter leading-none">
                                 {isExecutor ? '4.850,00' : '12.400,00'}
                              </h3>
                           </div>
                        </div>
                        <div className="bg-zinc-900/50 p-8 rounded-[2.5rem] border border-white/5 space-y-2">
                           <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Missões Finalizadas</p>
                           <div className="flex items-baseline gap-2">
                              <h3 className="text-4xl font-black tracking-tighter leading-none">142</h3>
                              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">+8 este mês</span>
                           </div>
                        </div>
                     </div>

                     {/* Revenue Chart Section */}
                     <div className="space-y-6">
                        <div className="flex justify-between items-end">
                           <div className="space-y-1">
                              <h3 className="text-xl font-black tracking-tighter uppercase">Crescimento de Receita</h3>
                              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Evolução dos últimos 5 meses</p>
                           </div>
                           <div className="flex items-center gap-2 text-emerald-500 font-black text-sm">
                              <TrendingUp className="h-5 w-5" />
                              +15.4%
                           </div>
                        </div>
                        <div className="h-48 flex items-end justify-between gap-4 px-4 pt-8 border-b border-white/5 relative">
                           {dadosGrafico.map((d, i) => (
                              <div key={i} className="flex-1 flex flex-col items-center gap-3 group">
                                 <div className="relative w-full flex justify-center">
                                    <motion.div
                                       initial={{ height: 0 }}
                                       animate={{ height: d.altura }}
                                       transition={{ delay: i * 0.1, duration: 1, ease: "circOut" }}
                                       className="w-full max-w-[40px] bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-xl group-hover:brightness-125 transition-all shadow-lg shadow-emerald-500/10"
                                    />
                                    <div className="absolute -top-8 opacity-0 group-hover:opacity-100 transition-opacity bg-white text-zinc-950 px-2 py-1 rounded text-[9px] font-black uppercase">
                                       {d.valor}%
                                    </div>
                                 </div>
                                 <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">{d.mes}</span>
                              </div>
                           ))}
                        </div>
                     </div>

                     {/* Stats Breakdown */}
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-8">
                        <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5 space-y-6">
                           <div className="flex items-center gap-4">
                              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                                 <Target className="h-5 w-5" />
                              </div>
                              <h4 className="text-xs font-black uppercase tracking-widest">Taxa de Sucesso</h4>
                           </div>
                           <div className="flex items-center gap-6">
                              <div className="relative h-20 w-20 flex items-center justify-center">
                                 <svg className="h-full w-full -rotate-90">
                                    <circle cx="40" cy="40" r="35" className="stroke-zinc-800 fill-none" strokeWidth="8" />
                                    <motion.circle
                                       cx="40" cy="40" r="35"
                                       className="stroke-blue-500 fill-none"
                                       strokeWidth="8"
                                       strokeDasharray="220"
                                       initial={{ strokeDashoffset: 220 }}
                                       animate={{ strokeDashoffset: 220 - (220 * 0.98) }}
                                       transition={{ delay: 0.5, duration: 1.5 }}
                                    />
                                 </svg>
                                 <span className="absolute text-sm font-black tracking-tighter">98%</span>
                              </div>
                              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight leading-relaxed">
                                 Apenas 2 cancelamentos em 142 operações realizadas.
                              </p>
                           </div>
                        </div>

                        <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5 space-y-6">
                           <div className="flex items-center gap-4">
                              <div className="h-10 w-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                                 <Clock className="h-5 w-5" />
                              </div>
                              <h4 className="text-xs font-black uppercase tracking-widest">Tempo Médio</h4>
                           </div>
                           <div className="space-y-4 pt-2">
                              <div className="flex justify-between items-end">
                                 <h3 className="text-3xl font-black tracking-tighter">24 min</h3>
                                 <ArrowUpRight className="h-5 w-5 text-emerald-500" />
                              </div>
                              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight leading-relaxed">
                                 Sua resposta é 40% mais rápida que a média global.
                              </p>
                           </div>
                        </div>
                     </div>

                     <Botao onClick={aoFechar} variante="esmeralda" className="w-full h-16 rounded-3xl">
                        Exportar Relatório Detalhado (PDF)
                     </Botao>
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>
   );
}
