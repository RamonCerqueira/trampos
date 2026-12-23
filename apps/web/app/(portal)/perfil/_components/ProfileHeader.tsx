'use client';

import {
  User,
  Camera,
  ShieldCheck,
  Award,
  Star,
  MapPin,
  Palette,
  Check
} from 'lucide-react';
import { clsx } from 'clsx';
import { useState, useEffect } from 'react';

interface ProfileHeaderProps {
  user: any;
  isOwnProfile: boolean;
  isEditing?: boolean;
  onEditPhoto?: () => void;
  onEditBanner?: () => void;
  onStartChat?: () => void;
  onUpdateName?: (newName: string) => void;
  onUpdateBannerStyle?: (style: string, color: string) => void;
}

export function ProfileHeader({ 
  user, 
  isOwnProfile, 
  isEditing, 
  onEditPhoto, 
  onEditBanner, 
  onStartChat,
  onUpdateName,
  onUpdateBannerStyle
}: ProfileHeaderProps) {
  const [localName, setLocalName] = useState(user.nome || '');
  const [showBannerOptions, setShowBannerOptions] = useState(false);

  useEffect(() => {
    setLocalName(user.nome);
  }, [user.nome]);

  const bannerStyle = user.bannerStyle || 'default';
  const bannerColor = user.bannerColor || 'bg-zinc-950';

  return (
    <div className="relative group px-4 md:px-0">
      {/* Cover / Header Background */}
      <div className={clsx(
        "h-56 md:h-72 w-full rounded-[2.5rem] relative overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm transition-all duration-700",
        user.bannerUrl ? "bg-zinc-950" : bannerColor
      )}>
        {user.bannerUrl ? (
          <img src={user.bannerUrl} alt="Capa" className="h-full w-full object-cover opacity-60" />
        ) : (
          <>
            {bannerStyle === 'default' && <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-zinc-900/50" />}
            {bannerStyle === 'mesh' && <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20" />}
            {bannerStyle === 'dots' && <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/pinstriped-suit.png')] opacity-10" />}
            {bannerStyle === 'glass' && <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-[2px]" />}
          </>
        )}

        {isEditing && isOwnProfile && (
          <div className="absolute top-6 right-6 flex flex-col items-end gap-2 z-50">
            <button
              onClick={() => setShowBannerOptions(!showBannerOptions)}
              className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all flex items-center gap-2"
            >
              <Palette className="h-4 w-4" />
              Estilizar Capa
            </button>

            {showBannerOptions && (
              <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl w-64 animate-in slide-in-from-top-2">
                <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-3">Padrões e Cores</p>
                <div className="grid grid-cols-4 gap-2 mb-4">
                  {[
                    { style: 'default', color: 'bg-zinc-950', label: 'Padrão' },
                    { style: 'mesh', color: 'bg-emerald-950', label: 'Carbon' },
                    { style: 'dots', color: 'bg-blue-950', label: 'Dots' },
                    { style: 'glass', color: 'bg-slate-900', label: 'Glass' },
                  ].map((opt) => (
                    <button
                      key={opt.style}
                      onClick={() => onUpdateBannerStyle?.(opt.style, opt.color)}
                      className={clsx(
                        "h-10 w-full rounded-lg border-2 transition-all",
                        opt.color,
                        bannerStyle === opt.style ? "border-emerald-500 scale-110" : "border-transparent opacity-60"
                      )}
                    />
                  ))}
                </div>
                <button 
                  onClick={onEditBanner}
                  className="w-full py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[10px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all"
                >
                  Carregar Imagem
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Info Area */}
      <div className="flex flex-col md:flex-row items-center md:items-end gap-8 -mt-24 md:-mt-28 px-8 relative z-10 pb-4">
        <div className="relative">
          <div className="h-44 w-44 rounded-[2.5rem] border-[8px] border-white dark:border-zinc-950 bg-zinc-100 dark:bg-zinc-800 shadow-2xl overflow-hidden flex items-center justify-center relative">
            {user.fotoUrl ? (
              <img src={user.fotoUrl} alt={user.nome} className="h-full w-full object-cover" />
            ) : (
              <User className="h-20 w-20 text-zinc-300 dark:text-zinc-700" />
            )}
            <div className="absolute bottom-4 right-4 h-5 w-5 rounded-full bg-emerald-500 border-4 border-white dark:border-zinc-950 shadow-md"></div>
          </div>

          {isOwnProfile && isEditing && (
            <button
              onClick={onEditPhoto}
              className="absolute -bottom-2 -right-2 h-12 w-12 rounded-2xl bg-zinc-900 text-white flex items-center justify-center hover:bg-emerald-600 shadow-xl border border-white/10 transition-all z-20"
            >
              <Camera className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="flex-1 pb-4 text-center md:text-left space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            {isEditing ? (
              <div className="flex items-center gap-2 w-full max-w-md">
                <input
                  type="text"
                  value={localName}
                  onChange={(e) => {
                    setLocalName(e.target.value);
                    onUpdateName?.(e.target.value);
                  }}
                  placeholder="Nome completo para KYC"
                  className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter bg-zinc-100 dark:bg-zinc-800/50 border-b-2 border-emerald-500 outline-none px-3 py-1 rounded-t-xl w-full"
                />
              </div>
            ) : (
              <h1 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none drop-shadow-sm">
                {localName || user.nome}
              </h1>
            )}

            {user.verificado && !isEditing && (
              <div className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500 text-zinc-950 border border-emerald-400 shadow-lg shadow-emerald-500/20">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-widest">Verificado</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
            <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-sm font-bold">
              <MapPin className="h-4 w-4" />
              São Paulo, SP
            </div>
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700 hidden md:block"></span>
            <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-sm font-bold">
              <Award className="h-4 w-4 text-emerald-500" />
              Nível {user.nivel || 1}
            </div>
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700 hidden md:block"></span>
            <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
              {user.tipo === 'EXECUTOR' ? 'Especialista Freelancer' : 'Contratante Prime'}
            </div>
          </div>
        </div>

        {!isOwnProfile && (
          <div className="pb-6 flex gap-3">
            <button
              onClick={onStartChat}
              className="h-14 px-10 rounded-2xl bg-emerald-600 text-white font-black text-xs uppercase tracking-[0.2em] hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-500/20 active:scale-95"
            >
              Iniciar Chat
            </button>
            <button className="h-14 w-14 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-orange-500 flex items-center justify-center transition-all shadow-sm active:scale-95">
              <Star className="h-6 w-6" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
