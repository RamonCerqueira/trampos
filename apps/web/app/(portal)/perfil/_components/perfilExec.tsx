'use client';

import {
  Edit3,
  Save,
  Loader2,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Star,
  User,
  Award,
  Zap,
  TrendingUp,
  MessageCircle
} from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';

// Local Components
import { TrustRadial } from './TrustRadial';
import { SkillManager } from './SkillManager';
import { SecurityDataCard } from './SecurityDataCard';
import { PortfolioGallery } from './PortfolioGallery';
import { Botao } from '@/_components/Botao';

interface PerfilExecutorProps {
  user: any;
  isEditing: boolean;
  setIsEditing: (val: boolean) => void;
  onSave: (data: any) => void;
  onKycSubmit: (data: any) => Promise<void>;
  submittingKyc: boolean;
  isStranger?: boolean;
  activeTab: 'SOBRE' | 'SKILLS' | 'FOTOS' | 'REVIEWS';
}

export function PerfilExecutor({
  user, isEditing, setIsEditing, onSave, onKycSubmit, submittingKyc, isStranger = false, activeTab
}: PerfilExecutorProps) {
  const [localBio, setLocalBio] = useState(user.bio || '');

  // Métricas calculadas ou vindas do backend
  const missoesConcluidas = user.stats?.missoesConcluidas || 0;
  const taxaSucesso = user.stats?.sucesso || 100;
  const tempoResposta = "15m"; // Poderia ser dinâmico no futuro

  return (
    <div className="animate-in fade-in duration-500">
      {activeTab === 'SOBRE' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="space-y-8">
            <TrustRadial 
              score={user.reputacao || 5.0} 
              level={user.nivel || 1} 
              missions={missoesConcluidas} 
            />

            {isStranger && (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-[2.5rem] shadow-sm space-y-6">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Métricas Operacionais</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-2xl font-black text-emerald-500 tracking-tighter">{taxaSucesso}%</p>
                    <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest leading-none">Taxa de Sucesso</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-2xl font-black text-blue-500 tracking-tighter">{tempoResposta}</p>
                    <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest leading-none">Média Resposta</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-zinc-50 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center gap-3 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                    <ShieldCheck className={clsx("h-4 w-4", user.verificado ? "text-emerald-500" : "text-zinc-300")} />
                    {user.verificado ? 'Identidade Verificada' : 'Identidade em Análise'}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Operador Qualificado
                  </div>
                </div>
              </div>
            )}

          </div>
          <div className="lg:col-span-2 space-y-8">
            {isStranger && (
              <div className="bg-gradient-to-br from-zinc-900 to-black text-white p-12 rounded-[2.5rem] relative overflow-hidden group border border-white/5 shadow-2xl">
                <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-110 transition-transform duration-1000">
                  <Award className="h-48 w-48 text-emerald-500" />
                </div>
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="px-3 py-1 rounded-full bg-emerald-500 text-zinc-950 text-[9px] font-black uppercase tracking-widest">Nível {user.nivel || 1} Pro</div>
                    {user.verificado && (
                      <div className="px-3 py-1 rounded-full bg-white/10 text-white text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                        <Zap className="h-3 w-3 text-emerald-400" />
                        Verificado
                      </div>
                    )}
                  </div>
                  <h3 className="text-4xl font-black tracking-tighter uppercase leading-none">Especialista em Missões</h3>
                  <p className="text-zinc-400 font-medium leading-relaxed max-w-xl text-lg italic">
                    "{user.bio || 'Operador tático focado em eficiência e excelência na execução de missões premium.'}"
                  </p>
                </div>
              </div>
            )}

              <div className="bg-white dark:bg-zinc-900 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-sm">
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-6 uppercase tracking-tight">Biografia Profissional</h3>
                {isEditing ? (
                  <div className="space-y-4">
                    <textarea
                      className="w-full p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none font-medium text-zinc-600 dark:text-zinc-300"
                      rows={6}
                      value={localBio}
                      onChange={(e) => setLocalBio(e.target.value)}
                      placeholder="Fale um pouco sobre sua experiência..."
                    />
                    <Botao onClick={() => onSave({ bio: localBio })} variante="esmeralda" className="h-12 px-8">Salvar Bio</Botao>
                  </div>
                ) : (
                  <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium text-lg italic">
                    "{user.bio || 'Pronto para novas missões e desafios operacionais.'}"
                  </p>
                )}
              </div>

              <SecurityDataCard email={user.email} phone={user.telefone} isStranger={isStranger} />

            {!isStranger && !user.verificado && (
              <div className="bg-orange-500/5 border border-orange-500/20 p-10 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-orange-600 dark:text-orange-400 uppercase tracking-tight">Verificação de Elite</h3>
                  <p className="text-sm text-zinc-500 max-w-md">Envie seus documentos para desbloquear saques ilimitados e missões de alto valor.</p>
                </div>
                <button 
                  onClick={() => window.location.href = '/perfil/verificar'}
                  className="h-12 px-8 rounded-xl bg-orange-500 text-white font-bold text-xs uppercase tracking-widest shadow-lg flex items-center gap-2 hover:bg-orange-600 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Iniciar Verificação
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'SKILLS' && (
        <div className="max-w-4xl space-y-12">
          <SkillManager
            initialSkills={user.especialidades || []}
            isEditing={isEditing && !isStranger}
            onSave={(newSkills) => onSave({ especialidades: newSkills })}
          />
        </div>
      )}

      {activeTab === 'FOTOS' && (
        <PortfolioGallery images={user.portfolio || []} isEditing={isEditing && !isStranger} />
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
            <div className="py-20 text-center space-y-4">
               <TrendingUp className="h-12 w-12 text-zinc-200 mx-auto" />
               <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">Nenhuma avaliação recebida ainda.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
