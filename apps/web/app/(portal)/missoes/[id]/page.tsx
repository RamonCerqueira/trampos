'use client';

import { useState, useEffect, use } from 'react';
import {
  MapPin,
  Clock,
  ShieldCheck,
  Zap,
  ArrowLeft,
  MessageCircle,
  CheckCircle,
  AlertTriangle,
  Navigation,
  Target,
  Loader2,
  X,
  Play,
  Camera,
  Upload,
  Eye,
  FileCheck
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../_lib/api';
import { useSocket } from '../../../_hooks/useSocket';
import { Botao } from '../../../_components/Botao';
import { AlertaFeedback } from '../../../_components/AlertaFeedback';
import { clsx } from 'clsx';
import type { LatLng, PerfilRota } from '../../../_components/mapa/types';
import { perfilParaOsrm } from '../../../_components/mapa/types';

const MissionTrackingMap = dynamic(
  () => import('../../../_components/mapa/MissionTrackingMap').then((m) => m.MissionTrackingMap),
  { ssr: false, loading: () => <div className="h-[400px] rounded-3xl bg-[#101D30] animate-pulse" /> }
);

export default function DetalhesMissaoPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const router = useRouter();

  const [missao, setMissao] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [provas, setProvas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [totalDuration, setTotalDuration] = useState<number>(0);
  const [executorPos, setExecutorPos] = useState<LatLng | null>(null);
  const [perfilRota, setPerfilRota] = useState<PerfilRota>('driving');
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [chegadaEm, setChegadaEm] = useState<string | null>(null);
  const socket = useSocket();

  // Load Data
  useEffect(() => {
    async function loadData() {
      try {
        const [mdata, udata, pdata] = await Promise.all([
          apiFetch<any>(`/api/missoes/${params.id}`),
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any[]>(`/api/missoes/${params.id}/provas`)
        ]);
        
        setMissao({...mdata.props,...mdata});
        setUser(udata);
        setProvas(pdata);
        setChegadaEm(mdata.chegadaExecutorEm ?? null);
        if (udata?.modoTransporte) {
          setPerfilRota(perfilParaOsrm(udata.modoTransporte));
        }
        if (typeof udata?.latitude === 'number' && typeof udata?.longitude === 'number' && udata.id === mdata.executorId) {
          setExecutorPos({ latitude: udata.latitude, longitude: udata.longitude });
        }

        if (mdata.prazo) {
          const deadline = new Date(mdata.prazo).getTime();
          const start = new Date(mdata.criadoEm).getTime();
          const now = Date.now();

          setTotalDuration(deadline - start);
          setTimeLeft(Math.max(0, Math.floor((deadline - now) / 1000)));
        }
      } catch (e: any) {
        setErro('Falha ao sincronizar radar tático.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [params.id]);

  // Real-time Countdown
  useEffect(() => {
    if (!missao || timeLeft <= 0 || missao.status === 'CONCLUIDA') return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [missao, timeLeft]);

  // Rastreamento GPS ao vivo via Socket.IO (Cliente + Executor)
  useEffect(() => {
    if (!socket || !missao || !user) return;
    const isParticipante =
      user.id === missao.clienteId || user.id === missao.executorId || user.tipo === 'ADMIN';
    if (!isParticipante) return;

    socket.emit('entrar_missao', missao.id);

    const onPosicao = (dados: { missaoId: string; latitude: number; longitude: number }) => {
      if (dados.missaoId === missao.id) {
        setExecutorPos({ latitude: dados.latitude, longitude: dados.longitude });
      }
    };
    const onCheckin = (dados: { missaoId: string; chegadaExecutorEm: string }) => {
      if (dados.missaoId === missao.id) {
        setChegadaEm(dados.chegadaExecutorEm);
        setSucesso('Agente confirmou chegada ao local via GPS!');
      }
    };

    socket.on('posicao_executor', onPosicao);
    socket.on('checkin_executor', onCheckin);

    return () => {
      socket.emit('sair_missao', missao.id);
      socket.off('posicao_executor', onPosicao);
      socket.off('checkin_executor', onCheckin);
    };
  }, [socket, missao, user]);

  // Transmissão GPS do Executor enquanto a missão está ACEITA / EM_EXECUCAO
  useEffect(() => {
    if (!socket || !missao || !user) return;
    if (user.id !== missao.executorId) return;
    if (!['ACEITA', 'EM_EXECUCAO'].includes(missao.status)) return;
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const coords: LatLng = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setExecutorPos(coords);
        socket.emit('atualizar_posicao_missao', {
          missaoId: missao.id,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [socket, missao, user]);

  const handleCheckin = async () => {
    if (!navigator.geolocation) {
      setErro('Seu navegador não suporta GPS.');
      return;
    }
    setCheckinLoading(true);
    setErro(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await apiFetch<{ chegadaExecutorEm: string; distanciaMetros: number }>(
            `/api/missoes/${params.id}/checkin`,
            {
              method: 'POST',
              body: JSON.stringify({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              }),
            }
          );
          setChegadaEm(res.chegadaExecutorEm);
          setSucesso(`Chegada confirmada (${res.distanciaMetros}m do local)!`);
          const updated = await apiFetch<any>(`/api/missoes/${params.id}`);
          setMissao(updated);
        } catch (e: any) {
          setErro(e?.message ?? 'Não foi possível confirmar a chegada.');
        } finally {
          setCheckinLoading(false);
        }
      },
      () => {
        setErro('Ative a permissão de localização para fazer check-in.');
        setCheckinLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleUploadProva = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (file) {
        setUploading(true);
        try {
          const formData = new FormData();
          formData.append('file', file);
          
          const uploadRes = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          });
          if (!uploadRes.ok) {
            throw new Error('Falha no upload da evidência.');
          }
          const { url } = await uploadRes.json();

          // Tenta anexar coordenadas GPS à evidência (antifraude)
          const coordsProva = await new Promise<LatLng | null>((resolve) => {
            if (!navigator.geolocation) return resolve(executorPos);
            navigator.geolocation.getCurrentPosition(
              (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
              () => resolve(executorPos),
              { enableHighAccuracy: true, timeout: 5000 }
            );
          });

          const novaProva = await apiFetch(`/api/missoes/${params.id}/provas`, {
            method: 'POST',
            body: JSON.stringify({
              url,
              tipo: 'FOTO',
              comentario: 'Prova de conclusão.',
              ...(coordsProva ? { latitude: coordsProva.latitude, longitude: coordsProva.longitude } : {}),
            })
          });

          setProvas(prev => [novaProva, ...prev]);
          setSucesso('Evidência capturada com sucesso!');
        } catch (err) {
          setErro('Falha no upload da prova.');
        } finally {
          setUploading(false);
        }
      }
    };
    input.click();
  };

  const handleAceitar = async () => {
    setLoading(true); setErro(null);
    try {
      await apiFetch(`/api/missoes/${params.id}/aceitar`, { method: 'POST' });
      setSucesso('Missão aceita! Inicie o deslocamento imediato.');
      const updated = await apiFetch<any>(`/api/missoes/${params.id}`);
      setMissao(updated);
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizar = async () => {
    if (provas.length === 0) {
      setErro('É obrigatório enviar pelo menos uma prova visual do serviço.');
      return;
    }

    setLoading(true); setErro(null);
    try {
      await apiFetch(`/api/missoes/${params.id}/concluir`, { method: 'POST' });
      setSucesso('Operação concluída! Aguardando aprovação do cliente.');
      const updated = await apiFetch<any>(`/api/missoes/${params.id}`);
      setMissao(updated);
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLiberarPagamento = async () => {
    setLoading(true);
    try {
      await apiFetch(`/api/missoes/${params.id}/pagar`, { method: 'POST' });
      setSucesso('Pagamento liberado! Missão encerrada com sucesso.');
      setTimeout(() => router.push('/painel'), 2000);
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading && !missao) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-12 w-12 text-emerald-500 animate-spin" />
        <p className="text-zinc-500 font-black text-[10px] uppercase tracking-[0.4em]">Sincronizando Radar...</p>
      </div>
    );
  }

  const progress = totalDuration > 0 ? Math.min(100, Math.max(0, ((totalDuration - (timeLeft * 1000)) / totalDuration) * 100)) : 0;
  const isExecutor = user?.tipo === 'EXECUTOR';
  const isOwner = user?.id === missao.clienteId;
  const isAssigned = user?.id === missao.executorId;

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white pb-40 relative transition-colors duration-500">
      <div className="fixed inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] dark:opacity-[0.05] pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-b from-emerald-500/5 via-transparent to-transparent pointer-events-none" />

      <div className="max-w-5xl mx-auto pt-8 px-6 relative z-10">

        {erro && <AlertaFeedback mensagem={erro} tipo="erro" aoFechar={() => setErro(null)} />}
        {sucesso && <AlertaFeedback mensagem={sucesso} tipo="sucesso" aoFechar={() => setSucesso(null)} />}

        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500 hover:text-emerald-500 transition-colors mb-12 group"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Voltar ao Painel
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className={clsx(
                "px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border",
                missao.status === 'EM_EXECUCAO' ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : 
                missao.status === 'CONCLUIDA' ? "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" :
                missao.status === 'AGUARDANDO_APROVACAO' ? "bg-orange-500/10 text-orange-500 border-orange-500/20" :
                "bg-blue-500/10 text-blue-500 border-blue-500/20"
              )}>
                {missao.status.replace('_', ' ')}
              </span>
              <span className="px-4 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-white/5 text-[10px] font-black uppercase tracking-widest">
                ID: #{missao.id.slice(0, 8)}
              </span>
            </div>
            <h1 className="text-5xl font-black tracking-tighter uppercase leading-none break-words">
              {missao.titulo}
            </h1>
              <div className="flex flex-wrap gap-3 text-sm text-emerald-700 dark:text-emerald-300">
              {missao.clienteId&&<a className="underline" href={'/perfil/'+missao.clienteId}>Contratante · {missao.cliente?.nome}</a>}
              {missao.executorId&&<a className="underline" href={'/perfil/'+missao.executorId}>Agente · {missao.executor?.nome}</a>}
              <a className="underline" href={'/suporte?novo=1&categoria=Missões&ref='+missao.id}>Pedir ajuda</a></div>
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-500">
                <MapPin className="h-5 w-5 text-emerald-500" />
                {missao.endereco || 'Localização Remota'}
              </div>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-500">
                <ShieldCheck className="h-5 w-5 text-blue-500" />
                Pagamento Garantido
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-zinc-50 dark:bg-zinc-900/50 backdrop-blur-2xl p-8 rounded-[3rem] border border-zinc-200 dark:border-white/5 flex flex-col items-center justify-center text-center space-y-2 shadow-2xl shadow-zinc-200/50 dark:shadow-none">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">Remuneração</p>
            <p className="text-5xl font-black tracking-tighter text-emerald-500 leading-none">R$ {missao.valor.toFixed(2)}</p>
            <p className="text-[9px] font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-widest">{missao.urgente ? 'Urgência Nível 1' : 'Tarifa Padrão'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Mapa GPS ao Vivo + Melhor Rota (Leaflet + OSRM) */}
          <div className="space-y-4">
            <MissionTrackingMap
              destino={
                typeof missao.latitude === 'number' && typeof missao.longitude === 'number'
                  ? { latitude: missao.latitude, longitude: missao.longitude }
                  : null
              }
              origem={
                typeof missao.origemLatitude === 'number' && typeof missao.origemLongitude === 'number'
                  ? { latitude: missao.origemLatitude, longitude: missao.origemLongitude }
                  : null
              }
              executorPos={executorPos}
              perfilRota={perfilRota}
              onChangePerfil={setPerfilRota}
              emDeslocamentoAoVivo={['ACEITA', 'EM_EXECUCAO'].includes(missao.status)}
              chegadaConfirmadaEm={chegadaEm}
              podeFazerCheckin={isAssigned && ['ACEITA', 'EM_EXECUCAO'].includes(missao.status)}
              onCheckin={handleCheckin}
              checkinLoading={checkinLoading}
              heightClass="h-[380px]"
            />
            <div className="p-5 bg-white dark:bg-[#101D30]/85 rounded-2xl border border-slate-200/80 dark:border-white/[0.07] space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#16C784]/15 text-[#16C784] text-[10px] font-bold uppercase tracking-wider">
                  {missao.tipoOperacao === 'LEVA_E_TRAZ'
                    ? 'Busca e Entrega'
                    : missao.tipoOperacao === 'COMPRA'
                      ? 'Compras e Entrega'
                      : 'Serviço no Local'}
                </span>
                {missao.porteItem && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-[#C5D0DF] text-[10px] font-bold uppercase">
                    Porte: {missao.porteItem}
                  </span>
                )}
                {missao.lojaPreferida && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/12 text-sky-400 text-[10px] font-bold">
                    Loja: {missao.lojaPreferida}
                  </span>
                )}
                {typeof missao.valorEstimadoItens === 'number' && missao.valorEstimadoItens > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/12 text-amber-400 text-[10px] font-bold">
                    Orçamento produtos: R$ {missao.valorEstimadoItens.toFixed(2).replace('.', ',')}
                  </span>
                )}
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-[#8290A5]">
                  Instruções da Missão
                </p>
                <p className="text-sm font-medium text-slate-800 dark:text-[#F5F8FC] mt-1 leading-relaxed">
                  {missao.descricao || 'Sem instruções adicionais.'}
                </p>
              </div>

              {missao.origemEndereco && (
                <div className="p-3.5 rounded-xl bg-sky-500/[0.07] border border-sky-500/25 text-xs space-y-1">
                  <p className="font-bold text-sky-400 uppercase tracking-wider text-[10px]">
                    Ponto A — Retirada
                  </p>
                  <p className="text-slate-800 dark:text-[#F5F8FC] font-medium">{missao.origemEndereco}</p>
                  {(missao.contatoColetaNome || missao.contatoColetaTel) && (isAssigned || isOwner) && (
                    <p className="text-slate-500 dark:text-[#8290A5]">
                      Contato: {missao.contatoColetaNome || '—'} {missao.contatoColetaTel ? `• ${missao.contatoColetaTel}` : ''}
                    </p>
                  )}
                </div>
              )}

              {Array.isArray(missao.itensLista) && missao.itensLista.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#16C784]">
                    Lista de Itens ({missao.itensLista.length})
                  </p>
                  <ul className="space-y-1.5">
                    {missao.itensLista.map((item: any, idx: number) => (
                      <li
                        key={item.id || idx}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#091321]/60 border border-slate-200/60 dark:border-white/[0.06] text-xs"
                      >
                        <span className="font-semibold text-slate-800 dark:text-[#F5F8FC]">
                          {item.nome}
                        </span>
                        {item.qtd && (
                          <span className="text-[#16C784] font-bold shrink-0">{item.qtd}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-8">
            {/* Timeline HUD */}
            <div className={clsx(
              "flex-1 p-10 rounded-[3.5rem] border flex flex-col items-center justify-center text-center space-y-6 transition-all duration-700 shadow-2xl shadow-zinc-200/50 dark:shadow-none",
              timeLeft < 600 && missao.status === 'EM_EXECUCAO' ? "bg-red-500/10 border-red-500/20" : "bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-white/5"
            )}>
              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-[0.4em] text-zinc-400 dark:text-zinc-500">Janela de Operação</p>
                <h2 className={clsx(
                  "text-8xl font-black tracking-tighter leading-none transition-colors",
                  timeLeft < 600 && missao.status === 'EM_EXECUCAO' ? "text-red-500" : "text-zinc-900 dark:text-white"
                )}>
                  {missao.status === 'CONCLUIDA' ? '00:00:00' : formatTime(timeLeft)}
                </h2>
              </div>
              <div className="w-full space-y-3 pt-6">
                <div className="h-3 w-full bg-zinc-200 dark:bg-zinc-950 rounded-full overflow-hidden border border-zinc-300 dark:border-white/5">
                  <div
                    className={clsx(
                      "h-full transition-all duration-1000",
                      missao.status === 'CONCLUIDA' ? "bg-zinc-300 dark:bg-zinc-800" : (timeLeft < 600 ? "bg-red-500" : "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]")
                    )}
                    style={{ width: `${missao.status === 'CONCLUIDA' ? 100 : progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Evidence HUD (The New Excellence Feature) */}
            <div className="p-10 rounded-[3.5rem] bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 space-y-6 shadow-2xl shadow-zinc-200/50 dark:shadow-none">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <Camera className="h-5 w-5 text-emerald-500" />
                     <h3 className="text-sm font-black uppercase tracking-widest">Evidências</h3>
                  </div>
                  {missao.status === 'EM_EXECUCAO' && isAssigned && (
                    <button 
                      onClick={handleUploadProva}
                      disabled={uploading}
                      className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all"
                    >
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    </button>
                  )}
               </div>

               {provas.length === 0 ? (
                 <div className="py-8 text-center space-y-2 border-2 border-dashed border-zinc-800 rounded-[2rem]">
                    <FileCheck className="h-8 w-8 text-zinc-700 mx-auto" />
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Nenhuma prova enviada</p>
                 </div>
               ) : (
                 <div className="grid grid-cols-4 gap-3">
                    {provas.map((p, i) => (
                      <div key={i} className="aspect-square rounded-2xl border border-white/10 overflow-hidden relative group cursor-pointer">
                         <img src={p.url} className="w-full h-full object-cover" />
                         <div className="absolute inset-0 bg-zinc-950/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Eye className="h-4 w-4 text-white" />
                         </div>
                      </div>
                    ))}
                 </div>
               )}
            </div>
          </div>
        </div>

        {missao.status==='ACEITA'&&isAssigned&&<Botao variante="esmeralda" loading={loading} onClick={async()=>{setLoading(true);try{await apiFetch('/api/missoes/'+params.id+'/iniciar',{method:'POST'});location.reload()}catch(e){setErro((e as Error).message);setLoading(false)}}}>Iniciar missão</Botao>}
{/* Action Hub */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {missao.exclusivaParaId&&['ABERTA','DISPONIVEL'].includes(missao.status)&&<button onClick={async()=>{if(!confirm("Cancelar a proposta e devolver a reserva ao contratante?"))return;try{await apiFetch('/api/missoes/'+params.id+'/cancelar',{method:'POST'});location.href='/missoes'}catch(e){setErro((e as Error).message)}}}>{isExecutor?'Recusar proposta':'Cancelar proposta'}</button>}
          {['ABERTA','DISPONIVEL'].includes(missao.status) && isExecutor && (
             <Botao onClick={handleAceitar} loading={loading} variante="esmeralda" className="h-20 rounded-3xl text-xs gap-3 md:col-span-2">
                <Play className="h-5 w-5" /> Aceitar missão
             </Botao>
          )}

          {missao.status === 'EM_EXECUCAO' && isAssigned && (
            <Botao onClick={handleFinalizar} loading={loading} variante="esmeralda" className="h-20 rounded-3xl text-xs gap-3">
              <CheckCircle className="h-5 w-5" /> Finalizar Operação
            </Botao>
          )}

          {missao.status === 'AGUARDANDO_APROVACAO' && isOwner && (
            <Botao onClick={handleLiberarPagamento} loading={loading} variante="esmeralda" className="h-20 rounded-3xl text-xs gap-3 md:col-span-2">
              <ShieldCheck className="h-5 w-5" /> Liberar Pagamento (Elite Check)
            </Botao>
          )}

          {(missao.status === 'EM_EXECUCAO' || missao.status === 'AGUARDANDO_APROVACAO' || missao.status === 'CONCLUIDA') && (
            <Botao onClick={() => router.push(`/chat?id=${missao.id}`)} variante="glass" className="h-20 rounded-3xl text-xs gap-3">
              <MessageCircle className="h-5 w-5" /> Canal de Chat
            </Botao>
          )}

          {missao.status === 'EM_EXECUCAO' && isAssigned && (
            <Botao variante="perigo" className="h-20 rounded-3xl text-xs gap-3">
              <X className="h-5 w-5" /> Abortar
            </Botao>
          )}
        </div>
      </div>
    </div>
  );
}

function Plus({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="12" y1="5" x2="12" y2="19"></line>
      <line x1="5" y1="12" x2="19" y2="12"></line>
    </svg>
  );
}
