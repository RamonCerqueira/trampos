'use client';

import { ShieldCheck, Award, Zap } from 'lucide-react';

interface TrustRadialProps {
  score: number;
  level: number;
  missions: number;
}

export function TrustRadial({ score, level, missions }: TrustRadialProps) {
  const percentage = (score / 5) * 100;

  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900 rounded-[2.5rem] p-8 shadow-sm group">
      <div className="flex flex-col items-center">
        {/* Progress Circle - Sleek Version */}
        <div className="relative h-32 w-32 flex items-center justify-center mb-10">
          <svg className="absolute inset-0 h-full w-full -rotate-90">
             <circle 
               cx="64" cy="64" r="58" 
               className="stroke-zinc-50 dark:stroke-zinc-900 fill-none" 
               strokeWidth="6" 
             />
             <circle 
               cx="64" cy="64" r="58" 
               className="stroke-emerald-500 fill-none transition-all duration-1000 ease-out" 
               strokeWidth="6" 
               strokeDasharray="364.4"
               strokeDashoffset={364.4 - (364.4 * percentage) / 100}
               strokeLinecap="round"
             />
          </svg>
          
          <div className="flex flex-col items-center">
             <span className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter leading-none">{score.toFixed(1)}</span>
             <span className="text-[8px] font-black text-zinc-400 uppercase tracking-[0.3em] mt-1">Trust Score</span>
          </div>
        </div>

        {/* Minimalist Stats List */}
        <div className="w-full space-y-6">
           <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3">
                 <div className="h-10 w-10 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-400 group-hover/item:text-emerald-500 transition-colors">
                    <Award className="h-5 w-5" />
                 </div>
                 <div className="flex flex-col">
                    <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-1">Nível de Conta</span>
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Expert {level}</span>
                 </div>
              </div>
           </div>

           <div className="h-px w-full bg-zinc-100 dark:bg-zinc-900"></div>

           <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3">
                 <div className="h-10 w-10 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-400 group-hover/item:text-amber-500 transition-colors">
                    <Zap className="h-5 w-5" />
                 </div>
                 <div className="flex flex-col">
                    <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-1">Total de Missões</span>
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{missions} Concluídas</span>
                 </div>
              </div>
           </div>
        </div>

        {/* Verification Footer */}
        <div className="mt-10 pt-6 border-t border-zinc-100 dark:border-zinc-900 w-full flex items-center justify-center gap-2 text-emerald-500 font-black text-[9px] uppercase tracking-[0.4em]">
           <ShieldCheck className="h-4 w-4" />
           Verificado
        </div>
      </div>
    </div>
  );
}
