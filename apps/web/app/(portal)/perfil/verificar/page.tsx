'use client';

import { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Upload, 
  Camera, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft,
  Loader2,
  FileText,
  UserCheck,
  ShieldAlert
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../_lib/api';
import { Botao } from '../../../_components/Botao';
import { AlertaFeedback } from '../../../_components/AlertaFeedback';
import { clsx } from 'clsx';

export default function VerificacaoKycPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Form State
  const [tipoDocumento, setTipoDocumento] = useState('CNH');
  const [documentoUrl, setDocumentoUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');

  useEffect(() => {
    async function loadUser() {
      try {
        const data = await apiFetch<any>('/api/usuarios/me');
        setUser(data);
        if (data.verificacaoStatus === 'PENDING') {
           // Se já estiver pendente, apenas mostrar status
        }
      } catch (e) {
        setErro('Falha ao sincronizar dados do perfil.');
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, []);

  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadingSelfie, setUploadingSelfie] = useState(false);

  const handleUpload = async (type: 'DOC' | 'SELFIE') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (file) {
        if (type === 'DOC') setUploadingDoc(true);
        else setUploadingSelfie(true);
        
        try {
          const formData = new FormData();
          formData.append('file', file);
          
          const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          });
          if (!res.ok) {
            throw new Error('Falha no upload da imagem.');
          }
          const { url } = await res.json();
          if (type === 'DOC') setDocumentoUrl(url);
          else setSelfieUrl(url);
          
          setSucesso(`${type === 'DOC' ? 'Documento' : 'Selfie'} carregada com sucesso!`);
        } catch (err) {
          setErro('Falha no upload da imagem. Tente novamente.');
        } finally {
          setUploadingDoc(false);
          setUploadingSelfie(false);
        }
      }
    };
    input.click();
  };

  const handleSubmit = async () => {
    if (!documentoUrl || !selfieUrl) {
      setErro('Por favor, envie tanto o documento quanto a selfie.');
      return;
    }

    setSubmitting(true);
    setErro(null);
    try {
      await apiFetch('/api/usuarios/verificacao', {
        method: 'POST',
        body: JSON.stringify({
          tipoDocumento,
          documentoUrl,
          selfieUrl
        })
      });
      setSucesso('Documentos enviados para análise tática!');
      setTimeout(() => router.push('/perfil'), 2000);
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
        <p className="text-zinc-500 font-black text-[10px] uppercase tracking-[0.4em]">Iniciando Protocolo de Segurança...</p>
      </div>
    );
  }

  if (user?.verificacaoStatus === 'PENDING') {
    return (
      <div className="max-w-4xl mx-auto py-20 px-6 text-center space-y-12 animate-in fade-in duration-1000">
        <div className="relative">
          <div className="h-40 w-40 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto border border-blue-500/20">
             <Loader2 className="h-20 w-20 text-blue-500 animate-spin" />
          </div>
          <div className="absolute inset-0 bg-blue-500/5 blur-[80px] rounded-full"></div>
        </div>
        <div className="space-y-4">
          <h2 className="text-4xl font-black tracking-tighter uppercase">Análise em Andamento</h2>
          <p className="text-zinc-500 max-w-md mx-auto font-medium leading-relaxed">
            Nossos moderadores de elite estão conferindo seus documentos. Tempo estimado: <span className="text-blue-500 font-bold">24 horas úteis</span>.
          </p>
        </div>
        <Botao onClick={() => router.push('/painel')} variante="glass" className="h-16 px-12 rounded-2xl">Voltar ao Painel</Botao>
      </div>
    );
  }

  if (user?.verificado) {
    return (
      <div className="max-w-4xl mx-auto py-20 px-6 text-center space-y-12 animate-in zoom-in-95 duration-1000">
        <div className="relative">
          <div className="h-40 w-40 bg-emerald-500 rounded-[2.5rem] flex items-center justify-center mx-auto rotate-12 shadow-2xl shadow-emerald-500/40">
             <ShieldCheck className="h-20 w-20 text-zinc-950" />
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-4xl font-black tracking-tighter uppercase text-emerald-500">Acesso Elite Ativado</h2>
          <p className="text-zinc-500 max-w-md mx-auto font-medium">Você já possui verificação total. Seus limites foram removidos.</p>
        </div>
        <Botao onClick={() => router.push('/perfil')} variante="esmeralda" className="h-16 px-12 rounded-2xl">Ver Meu Perfil</Botao>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-12 px-6 space-y-12 pb-40 relative">
      {/* HUD Header */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-8 bg-zinc-50 dark:bg-zinc-900/50 backdrop-blur-2xl p-12 rounded-[3.5rem] border border-zinc-200/50 dark:border-white/5 relative overflow-hidden shadow-2xl shadow-zinc-200/50 dark:shadow-none">
         <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
            <UserCheck className="h-48 w-48 text-emerald-500" />
         </div>
         <div className="space-y-4 relative z-10 text-center md:text-left">
            <button onClick={() => router.back()} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500 hover:text-emerald-500 transition-colors mb-4">
              <ArrowLeft className="h-4 w-4" /> Voltar
            </button>
            <h1 className="text-5xl font-black tracking-tighter uppercase leading-none text-zinc-900 dark:text-white">Central de Verificação</h1>
            <p className="text-zinc-500 font-medium max-w-md">Envie seus documentos para desbloquear o status de **Elite** e garantir pagamentos instantâneos.</p>
         </div>
         <div className="flex gap-4">
            <div className="bg-emerald-500/10 p-6 rounded-3xl border border-emerald-500/20 text-center min-w-[140px]">
               <p className="text-3xl font-black text-emerald-500 leading-none">100%</p>
               <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-2">Seguro</p>
            </div>
         </div>
      </div>

      <div className="relative">
         {erro && <AlertaFeedback mensagem={erro} tipo="erro" aoFechar={() => setErro(null)} />}
         {sucesso && <AlertaFeedback mensagem={sucesso} tipo="sucesso" aoFechar={() => setSucesso(null)} />}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Step 1: Document */}
        <div className="lg:col-span-7 space-y-8">
           <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 space-y-10 shadow-2xl shadow-zinc-200/50 dark:shadow-none">
              <div className="flex items-center gap-5">
                 <div className="h-14 w-14 rounded-2xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-white">
                    <FileText className="h-7 w-7" />
                 </div>
                 <div className="space-y-1">
                    <h3 className="text-xl font-black uppercase tracking-tight text-zinc-900 dark:text-white">Documento Oficial</h3>
                    <p className="text-xs text-zinc-500 font-medium">RG ou CNH (Frente e Verso)</p>
                 </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {['RG', 'CNH', 'PASSAPORTE'].map(t => (
                  <button 
                    key={t}
                    onClick={() => setTipoDocumento(t)}
                    className={clsx(
                      "py-4 rounded-xl border-2 font-black text-[10px] uppercase tracking-widest transition-all",
                      tipoDocumento === t ? "border-emerald-500 bg-emerald-500/5 text-emerald-500" : "border-zinc-100 dark:border-zinc-800 text-zinc-400"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div 
                onClick={() => !uploadingDoc && handleUpload('DOC')}
                className={clsx(
                  "aspect-video rounded-[2.5rem] border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group",
                  documentoUrl ? "border-emerald-500/50" : "border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/30",
                  uploadingDoc && "opacity-50 cursor-wait"
                )}
              >
                {uploadingDoc ? (
                   <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
                ) : documentoUrl ? (
                  <>
                    <img src={documentoUrl} className="w-full h-full object-cover opacity-60" alt="Documento" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/40 dark:bg-zinc-950/40 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Upload className="h-10 w-10 text-zinc-900 dark:text-white mb-2" />
                       <p className="text-xs font-black text-zinc-900 dark:text-white uppercase">Trocar Imagem</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-4">
                     <div className="h-16 w-16 bg-zinc-50 dark:bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto">
                        <Upload className="h-8 w-8 text-zinc-400" />
                     </div>
                     <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Clique para subir seu documento</p>
                  </div>
                )}
              </div>
           </div>
        </div>

        {/* Step 2: Selfie */}
        <div className="lg:col-span-5 space-y-8">
           <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 space-y-10 shadow-2xl shadow-zinc-200/50 dark:shadow-none">
              <div className="flex items-center gap-5">
                 <div className="h-14 w-14 rounded-2xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-white">
                    <Camera className="h-7 w-7" />
                 </div>
                 <div className="space-y-1">
                    <h3 className="text-xl font-black uppercase tracking-tight text-zinc-900 dark:text-white">Sua Selfie</h3>
                    <p className="text-xs text-zinc-500 font-medium">Rosto visível e sem acessórios</p>
                 </div>
              </div>

              <div 
                onClick={() => !uploadingSelfie && handleUpload('SELFIE')}
                className={clsx(
                  "aspect-square rounded-[3rem] border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group",
                  selfieUrl ? "border-emerald-500/50" : "border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/30",
                  uploadingSelfie && "opacity-50 cursor-wait"
                )}
              >
                 {uploadingSelfie ? (
                    <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
                 ) : selfieUrl ? (
                  <>
                    <img src={selfieUrl} className="w-full h-full object-cover opacity-60" alt="Selfie" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/40 dark:bg-zinc-950/40 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Camera className="h-10 w-10 text-zinc-900 dark:text-white mb-2" />
                       <p className="text-xs font-black text-zinc-900 dark:text-white uppercase">Nova Selfie</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-4">
                     <div className="h-16 w-16 bg-zinc-50 dark:bg-zinc-800 rounded-3xl flex items-center justify-center mx-auto">
                        <Camera className="h-8 w-8 text-zinc-400" />
                     </div>
                     <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Capturar ou Subir Foto</p>
                  </div>
                )}
              </div>
           </div>
        </div>
      </div>

      {/* Safety Info & Action */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center bg-zinc-50 dark:bg-zinc-900/80 p-10 rounded-[3rem] border border-zinc-200/50 dark:border-white/5 shadow-2xl">
         <div className="md:col-span-2 flex items-center gap-6">
            <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 flex-shrink-0">
               <ShieldCheck className="h-8 w-8" />
            </div>
            <div className="space-y-1">
               <h4 className="text-sm font-black uppercase tracking-widest text-zinc-900 dark:text-white">Compromisso com Privacidade</h4>
               <p className="text-xs text-zinc-500 font-medium">Seus dados são criptografados e usados exclusivamente para fins de verificação de identidade em conformidade com a LGPD.</p>
            </div>
         </div>
         <Botao 
          onClick={handleSubmit}
          loading={submitting}
          disabled={!documentoUrl || !selfieUrl}
          variante="esmeralda" 
          className="h-20 rounded-3xl text-sm gap-3 w-full"
         >
            <CheckCircle2 className="h-6 w-6" />
            Submeter para Auditoria
         </Botao>
      </div>
    </div>
  );
}
