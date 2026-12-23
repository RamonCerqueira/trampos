'use client';

import {
  Edit3,
  Save,
  Package,
  Wallet,
  ShieldCheck,
  Star,
  Activity,
  User,
  Heart,
  Calendar
} from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';

// Local Components
import { TrustRadial } from './TrustRadial';
import { SecurityDataCard } from './SecurityDataCard';
import { Botao } from '@/_components/Botao';

interface PerfilClienteProps {
  user: any;
  isEditing: boolean;
  setIsEditing: (val: boolean) => void;
  onSave: (data: any) => void;
  isStranger?: boolean;
  activeTab: 'SOBRE' | 'SKILLS' | 'FOTOS' | 'REVIEWS';
}

export function PerfilCliente({ user, isEditing, setIsEditing, onSave, isStranger = false, activeTab }: PerfilClienteProps) {
  const [localBio, setLocalBio] = useState(user.bio || '');

  const missoesContratadas = user.stats?.missoesContratadas || 0;
  const totalInvestido = user.stats?.investido || 0;

  return (
    <div className="animate-in fade-in duration-500">
      {activeTab === 'SOBRE' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="space-y-8">
            <TrustRadial 
              score={user.reputacao || 5.0} 
              level={user.nivel || 1} 
              missions={missoesContratadas} 
            />
            
            {isStranger && (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-[2.5rem] shadow-sm space-y-6">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Score do Contratante</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-2xl font-black text-emerald-500 tracking-tighter">100%</p>
                    <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest leading-none">Pagamento</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-2xl font-black text-blue-500 tracking-tighter">R$ {totalInvestido.toLocaleString('pt-BR')}</p>
                    <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest leading-none">Investido</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-zinc-50 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center gap-3 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    Pagador Verificado
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                    <Heart className="h-4 w-4 text-pink-500" />
                    Parceiro Prioritário
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-8">
            {isStranger && (
              <div className="bg-gradient-to-br from-emerald-600 to-emerald-900 text-white p-12 rounded-[2.5rem] relative overflow-hidden group border border-white/10 shadow-2xl">
                <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-110 transition-transform duration-1000">
                  <Wallet className="h-48 w-48" />
                </div>
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="px-3 py-1 rounded-full bg-zinc-950 text-white text-[9px] font-black uppercase tracking-widest">
                      {totalInvestido > 1000 ? 'Platinum Partner' : 'Standard Member'}
                    </div>
                    <div className="px-3 py-1 rounded-full bg-white/20 text-white text-[9px] font-black uppercase tracking-widest">Safe Payer</div>
                  </div>
                  <h3 className="text-4xl font-black tracking-tighter uppercase leading-none">Contratante Verificado</h3>
                  <p className="text-emerald-50 font-medium leading-relaxed max-w-xl text-lg italic">
                    "{user.bio || 'Histórico transparente de contratações e pagamentos no ecossistema Missão Cumprida.'}"
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white dark:bg-zinc-900 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-sm">
              <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-6 uppercase tracking-tight">Sobre o Contratante</h3>
              {isEditing ? (
                <div className="space-y-4">
                  <textarea
                    className="w-full p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none font-medium text-zinc-600 dark:text-zinc-300"
                    rows={6}
                    value={localBio}
                    onChange={(e) => setLocalBio(e.target.value)}
                    placeholder="Compartilhe suas necessidades e histórico..."
                  />
                  <Botao onClick={() => onSave({ bio: localBio })} variante="esmeralda" className="h-12 px-8">Salvar Bio</Botao>
                </div>
              ) : (
                <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium text-lg italic">
                  "{user.bio || 'Pronto para contratar especialistas de elite para novas missões.'}"
                </p>
              )}
            </div>

            <SecurityDataCard email={user.email} phone={user.telefone} isStranger={isStranger} />

            <div className="bg-emerald-500 p-10 rounded-[3rem] text-zinc-950 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl shadow-emerald-500/20">
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-950/60">Status da Conta</p>
                <h3 className="text-3xl font-black tracking-tighter uppercase leading-none">
                  {user.verificado ? 'Cliente Prime' : 'Cliente Verificado'}
                </h3>
              </div>
              <div className="flex gap-4">
                <div className="px-8 py-5 bg-zinc-950/10 rounded-3xl text-center min-w-[140px]">
                  <p className="text-3xl font-black tracking-tighter">R$ {totalInvestido.toLocaleString('pt-BR')}</p>
                  <p className="text-[9px] font-bold uppercase tracking-widest mt-1">Investido</p>
                </div>
                <div className="px-8 py-5 bg-zinc-950/10 rounded-3xl text-center min-w-[140px]">
                  <p className="text-3xl font-black tracking-tighter">{missoesContratadas}</p>
                  <p className="text-[9px] font-bold uppercase tracking-widest mt-1">Missões</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {(activeTab === 'SKILLS' || activeTab === 'FOTOS') && (
        <div className="py-20 flex flex-col items-center justify-center text-center space-y-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-[3rem] border-2 border-dashed border-zinc-100 dark:border-zinc-800">
          <Calendar className="h-12 w-12 text-zinc-200" />
          <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">Aguardando novos lançamentos de portfólio.</p>
        </div>
      )}

      {activeTab === 'REVIEWS' && (
        <div className="space-y-6">
          {user.reviews?.length > 0 ? user.reviews.map((rev: any, i: number) => (
            <div key={i} className="p-8 bg-white dark:bg-zinc-900 rounded-[2rem] border border-zinc-100 dark:border-zinc-800 shadow-sm flex gap-6">
              <div className="h-14 w-14 rounded-full bg-zinc-100 dark:bg-zinc-800 flex-shrink-0 flex items-center justify-center">
                <User className="h-6 w-6 text-zinc-400" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map(s => <Star key={s} className={clsx("h-3 w-3", s <= rev.nota ? "text-orange-400 fill-orange-400" : "text-zinc-200")} />)}
                  </div>
                  <span className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-widest">{rev.autor}</span>
                  <span className="text-[10px] text-zinc-400 font-medium tracking-widest">Há {rev.tempo}</span>
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm font-medium italic">
                  "{rev.comentario}"
                </p>
              </div>
            </div>
          )) : (
            <div className="py-20 text-center space-y-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-[3rem] border-2 border-dashed border-zinc-100 dark:border-zinc-800">
               <Star className="h-12 w-12 text-zinc-200 mx-auto" />
               <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">Histórico de avaliações limpo.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
