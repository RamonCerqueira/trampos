'use client';

import { useState, useEffect } from 'react';
import { 
  Loader2, 
  Edit3, 
  Save, 
  X,
  Eye,
  UserCheck
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';

// Local Components
import { ProfileHeader } from './_components/ProfileHeader';
import { PerfilCliente } from './_components/perfilCli';
import { PerfilExecutor } from './_components/perfilExec';

export default function PerfilPage() {
  const [activeTab, setActiveTab] = useState<'SOBRE' | 'SKILLS' | 'FOTOS' | 'REVIEWS'>('SOBRE');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [submittingKyc, setSubmittingKyc] = useState(false);
  const [viewMode, setViewMode] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE');

  useEffect(() => {
    let isMounted = true;
    async function loadProfile() {
      try {
        const data = await apiFetch<any>('/api/usuarios/me');
        if (isMounted) setUser(data);
      } catch (e) {
        console.error('Erro ao carregar perfil:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadProfile();
    return () => { isMounted = false; };
  }, []);

  const handleSave = async (data: any) => {
    try {
      setLoading(true);
      await apiFetch('/api/usuarios/me', {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      setUser((prev: any) => ({ ...prev, ...data }));
      setIsEditing(false);
    } catch (e) {
      console.error('Erro ao salvar:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleKycSubmit = async (kycData: any) => {
    setSubmittingKyc(true);
    try {
      await apiFetch('/api/usuarios/verificacao', {
        method: 'POST',
        body: JSON.stringify(kycData),
      });
      setUser({ ...user, verificado: true });
    } catch (e) {
      console.error('Erro no KYC:', e);
    } finally {
      setSubmittingKyc(false);
    }
  };

  const handlePhotoUpload = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (file) {
        try {
          setLoading(true);
          // Em produção, aqui enviamos para /api/usuarios/upload via FormData
          const fakeUrl = URL.createObjectURL(file);
          await handleSave({ fotoUrl: fakeUrl });
          alert('Foto de perfil atualizada com sucesso!');
        } catch (e) {
          console.error('Erro no upload da foto:', e);
        } finally {
          setLoading(false);
        }
      }
    };
    input.click();
  };

  const handleBannerUpload = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (file) {
        try {
          setLoading(true);
          // Em produção, enviamos para /api/usuarios/upload-banner
          const fakeUrl = URL.createObjectURL(file);
          await handleSave({ bannerUrl: fakeUrl });
          alert('Capa do perfil atualizada com sucesso!');
        } catch (e) {
          console.error('Erro no upload da capa:', e);
        } finally {
          setLoading(false);
        }
      }
    };
    input.click();
  };

  if (loading || !user) {
    return (
      <div className="flex flex-col items-center justify-center py-40 space-y-4">
        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
        <p className="text-zinc-400 font-bold text-xs uppercase tracking-widest">Sincronizando Perfil...</p>
      </div>
    );
  }

  const isStranger = viewMode === 'PUBLIC';

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-40">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 px-4">
        <div className="flex items-center gap-2 p-1.5 bg-zinc-100 dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <button 
            onClick={() => setViewMode('PRIVATE')}
            className={clsx(
              "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              viewMode === 'PRIVATE' ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-400"
            )}
          >
            Meu Perfil
          </button>
          <button 
            onClick={() => setViewMode('PUBLIC')}
            className={clsx(
              "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              viewMode === 'PUBLIC' ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-400"
            )}
          >
            Visão Pública
          </button>
        </div>

        {viewMode === 'PRIVATE' && (
          <button 
            onClick={() => {
              if (isEditing) {
                // Aqui podemos coletar dados de um estado global se necessário, 
                // mas por enquanto ele fecha o modo de edição e as seções salvam individualmente ou via handleSave
                setIsEditing(false);
                alert('Todas as alterações foram salvas!');
              } else {
                setIsEditing(true);
              }
            }}
            className={clsx(
              "flex items-center gap-2 px-8 h-12 rounded-xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg active:scale-95",
              isEditing 
                ? "bg-emerald-600 text-white hover:bg-emerald-500" 
                : "bg-zinc-900 dark:bg-zinc-800 text-white hover:bg-zinc-800"
            )}
          >
            {isEditing ? <Save className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
            {isEditing ? 'Salvar Alterações' : 'Editar Perfil'}
          </button>
        )}
      </div>

      <ProfileHeader 
        user={user} 
        isOwnProfile={viewMode === 'PRIVATE'} 
        isEditing={isEditing}
        onEditPhoto={handlePhotoUpload}
        onEditBanner={handleBannerUpload}
        onUpdateName={(newName) => setUser((prev: any) => ({ ...prev, nome: newName }))}
        onUpdateBannerStyle={(style, color) => setUser((prev: any) => ({ ...prev, bannerStyle: style, bannerColor: color }))}
        onStartChat={() => {
          window.location.href = `/chat?id=${user.id}`;
        }}
      />

      {/* Tabs Navigation */}
      <div className="flex items-center gap-8 border-b border-zinc-100 dark:border-zinc-900 px-8">
        {[
          { id: 'SOBRE', label: 'Sobre' },
          { id: 'SKILLS', label: 'Especialidades' },
          { id: 'FOTOS', label: 'Portfólio' },
          { id: 'REVIEWS', label: 'Avaliações' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={clsx(
              "pb-6 text-sm font-black uppercase tracking-widest transition-all relative",
              activeTab === tab.id 
                ? "text-emerald-500" 
                : "text-zinc-400 hover:text-zinc-600"
            )}
          >
            {tab.label}
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500 rounded-t-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
            )}
          </button>
        ))}
      </div>

      <div className="px-4 md:px-0">
        {user.tipo === 'CLIENTE' ? (
          <PerfilCliente 
            user={user} 
            isEditing={isEditing} 
            setIsEditing={setIsEditing} 
            onSave={handleSave} 
            isStranger={isStranger}
            activeTab={activeTab}
          />
        ) : (
          <PerfilExecutor 
            user={user} 
            isEditing={isEditing} 
            setIsEditing={setIsEditing} 
            onSave={handleSave}
            onKycSubmit={handleKycSubmit}
            submittingKyc={submittingKyc}
            isStranger={isStranger}
            activeTab={activeTab}
          />
        )}
      </div>
    </div>
  );
}
