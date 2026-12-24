'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Plus,
  Target,
  DollarSign,
  MapPin,
  Clock,
  Upload,
  X,
  CheckCircle2,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  User,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { clsx } from 'clsx';
import dynamic from 'next/dynamic';
import { apiFetch } from '../../../_lib/api';
import { AddBalanceModal } from '../../carteira/_components/AddBalanceModal';
import type { LatLng, RotaCalculada } from '../../../_components/mapa/types';

const LocationPickerMap = dynamic(
  () => import('../../../_components/mapa/LocationPickerMap').then((m) => m.LocationPickerMap),
  { ssr: false, loading: () => <div className="h-[300px] rounded-2xl bg-slate-200 dark:bg-[#101D30] animate-pulse" /> }
);

const schema = z.object({
  titulo: z.string().min(10, 'O título deve ter pelo menos 10 caracteres'),
  descricao: z.string().min(20, 'A descrição deve ter pelo menos 20 caracteres'),
  categoriaId: z.string().min(1, 'Selecione uma categoria'),
  valor: z.string().refine((val) => Number(val) >= 10, {
    message: 'O valor mínimo da missão é R$ 10,00',
  }),
  cep: z.string().min(8, 'CEP inválido').max(9, 'CEP inválido'),
  endereco: z.string().min(5, 'Informe o endereço completo'),
  bairro: z.string().min(2, 'Bairro é obrigatório'),
  cidade: z.string().min(2, 'Cidade é obrigatória'),
  numero: z.string().min(1, 'Número é obrigatório'),
  complemento: z.string().optional(),
  referencia: z.string().min(5, 'Ponto de referência é essencial para o executor'),
  contatoNome: z.string().min(2, 'Nome do contato no local é obrigatório'),
  contatoTel: z.string().min(10, 'Telefone de contato inválido'),
  horarioInicio: z.string().optional(),
  horarioFim: z.string().optional(),
  urgente: z.boolean().default(false),
  prazo: z.string().optional(),
});

type Formulario = z.infer<typeof schema>;

export default function CriarMissaoPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [cepLoading, setCepLoading] = useState(false);
  const [saldoAtual, setSaldoAtual] = useState<number>(0);
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixFaltante, setPixFaltante] = useState<number>(0);
  const [pendingMission, setPendingMission] = useState<Formulario | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [destinoCoords, setDestinoCoords] = useState<LatLng | null>(null);
  const [origemCoords, setOrigemCoords] = useState<LatLng | null>(null);
  const [comColetaEntrega, setComColetaEntrega] = useState(false);
  const [rotaPreview, setRotaPreview] = useState<RotaCalculada | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({
    resolver: zodResolver(schema) as any,
    defaultValues: { categoriaId: '', cep: '', endereco: '', bairro: '', cidade: '', numero: '' },
  });

  const selectedCategoryId = watch('categoriaId');
  const watchedCep = watch('cep');

  // Busca de CEP Automática
  useEffect(() => {
    const cep = watchedCep?.replace(/\D/g, '');
    if (cep?.length === 8) {
      const buscarCep = async () => {
        setCepLoading(true);
        try {
          const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
          const data = await response.json();
          if (!data.erro) {
            setValue('endereco', data.logradouro);
            setValue('bairro', data.bairro);
            setValue('cidade', `${data.localidade} - ${data.uf}`);
            setFocus('numero');
            // Geocodifica automaticamente para posicionar o pin no mapa
            const consulta = `${data.logradouro}, ${data.bairro}, ${data.localidade}, ${data.uf}, Brasil`;
            apiFetch<Array<{ latitude: number; longitude: number }>>(
              `/api/geo/geocode?q=${encodeURIComponent(consulta)}`
            )
              .then((res) => {
                if (Array.isArray(res) && res[0]) {
                  setDestinoCoords({ latitude: res[0].latitude, longitude: res[0].longitude });
                }
              })
              .catch(() => {});
          }
        } catch (e) {
          console.error('Erro ao buscar CEP:', e);
        } finally {
          setCepLoading(false);
        }
      }
      buscarCep();
    }
  }, [watchedCep, setValue, setFocus]);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [cats, wallet] = await Promise.all([
          apiFetch<any[]>('/api/categorias'),
          apiFetch<{ saldo: number }>('/api/carteira/saldo').catch(() => ({ saldo: 0 })),
        ]);
        setCategories(cats);
        setSaldoAtual(wallet.saldo ?? 0);
      } catch (e) {
        console.error('Erro ao carregar dados iniciais:', e);
      }
    };
    loadInitial();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (!comColetaEntrega || !origemCoords || !destinoCoords) {
      setRotaPreview(null);
      return;
    }
    apiFetch<RotaCalculada>(
      `/api/geo/rota?origLat=${origemCoords.latitude}&origLng=${origemCoords.longitude}&destLat=${destinoCoords.latitude}&destLng=${destinoCoords.longitude}&perfil=driving`
    )
      .then(setRotaPreview)
      .catch(() => setRotaPreview(null));
  }, [comColetaEntrega, origemCoords, destinoCoords]);

  const publicarMissao = async (valores: Formulario) => {
    setSubmitError(null);
    await apiFetch('/api/missoes', {
      method: 'POST',
      body: JSON.stringify({
        titulo: valores.titulo,
        descricao: valores.descricao,
        categoriaId: valores.categoriaId,
        valor: Number(valores.valor),
        endereco: `${valores.endereco}, ${valores.bairro}, ${valores.cidade}`,
        latitude: destinoCoords?.latitude,
        longitude: destinoCoords?.longitude,
        origemLatitude: comColetaEntrega ? origemCoords?.latitude : undefined,
        origemLongitude: comColetaEntrega ? origemCoords?.longitude : undefined,
        distanciaEstimadaKm: rotaPreview?.distanciaKm,
        numero: valores.numero,
        complemento: valores.complemento,
        referencia: valores.referencia,
        contatoNome: valores.contatoNome,
        contatoTel: valores.contatoTel,
        horarioInicio: valores.horarioInicio ? new Date(`${valores.prazo || new Date().toISOString().split('T')[0]}T${valores.horarioInicio}`) : undefined,
        horarioFim: valores.horarioFim ? new Date(`${valores.prazo || new Date().toISOString().split('T')[0]}T${valores.horarioFim}`) : undefined,
        urgente: valores.urgente,
        prazo: valores.prazo ? new Date(valores.prazo) : undefined,
      }),
    });
    setPendingMission(null);
    setStep(3);
  };

  const aoEnviar = async (data: any) => {
    const valores = data as Formulario;
    const valorMissao = Number(valores.valor);
    const custoTotal = valorMissao + (valores.urgente ? 4.9 : 0);
    try {
      await publicarMissao(valores);
    } catch (e: any) {
      const msg = String(e?.message ?? 'Erro ao publicar missão');
      if (msg.toLowerCase().includes('saldo insuficiente')) {
        const falta = Math.max(10, Number((custoTotal - saldoAtual).toFixed(2)));
        setPendingMission(valores);
        setPixFaltante(falta);
        setShowPixModal(true);
        return;
      }
      setSubmitError(msg);
    }
  };

  if (step === 3) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="mx-auto h-24 w-24 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shadow-xl shadow-emerald-50">
          <CheckCircle2 className="h-12 w-12" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">Missão Publicada!</h1>
          <p className="text-gray-500">Sua missão já está disponível no feed para centenas de executores.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/missoes" className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gray-900 text-white font-bold hover:bg-gray-800 transition-all">
            Ver minhas missões
          </Link>
          <button onClick={() => setStep(1)} className="w-full sm:w-auto px-8 py-3 rounded-xl border-2 border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-all">
            Criar outra missão
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/painel" className="h-10 w-10 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-400 hover:text-emerald-600 hover:border-emerald-200 transition-all">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Publicar Nova Missão</h1>
          <p className="text-gray-500 text-sm">Preencha os detalhes para encontrar o executor ideal.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Form Column */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit((data) => aoEnviar(data))} className="space-y-8 bg-white border border-gray-100 p-8 rounded-3xl shadow-sm">
            {/* Step Indicators */}
            <div className="flex items-center gap-4 mb-8">
              <div className={clsx("h-2.5 flex-1 rounded-full transition-all", step >= 1 ? "bg-emerald-600 shadow-sm" : "bg-zinc-100")}></div>
              <div className={clsx("h-2.5 flex-1 rounded-full transition-all", step >= 2 ? "bg-emerald-600 shadow-sm" : "bg-zinc-100")}></div>
            </div>

            {step === 1 && (
              <div className="space-y-6 animate-in slide-in-from-right duration-300">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 ml-1">Título da Missão</label>
                  <input
                    {...register('titulo')}
                    placeholder="Ex: Entrega de documentos urgente no Centro"
                    className={clsx(
                      "w-full h-12 px-4 rounded-xl border bg-gray-50 outline-none transition-all focus:bg-white",
                      errors.titulo ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-zinc-200 focus:border-emerald-600 focus:ring-8 focus:ring-emerald-50"
                    )}
                  />
                  {errors.titulo && <p className="text-xs text-red-600 ml-1">{errors.titulo.message}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 ml-1">Categoria</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setValue('categoriaId', cat.id)}
                        className={clsx(
                          "px-4 py-4 rounded-2xl border text-xs font-black uppercase tracking-tight transition-all text-center capitalize",
                          selectedCategoryId === cat.id
                            ? "bg-emerald-600 border-emerald-600 text-white shadow-xl shadow-emerald-100 scale-105"
                            : "bg-white border-zinc-100 text-zinc-500 hover:border-emerald-300 hover:text-emerald-600"
                        )}
                      >
                        {cat.nome}
                      </button>
                    ))}
                  </div>
                  {errors.categoriaId && <p className="text-xs text-red-600 ml-1">{errors.categoriaId.message}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 ml-1">Descrição Detalhada</label>
                  <textarea
                    {...register('descricao')}
                    placeholder="Descreva o que deve ser feito, ferramentas necessárias, pontos de referência..."
                    rows={5}
                    className={clsx(
                      "w-full p-4 rounded-xl border bg-gray-50 outline-none transition-all focus:bg-white resize-none",
                      errors.descricao ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-zinc-200 focus:border-emerald-600 focus:ring-8 focus:ring-emerald-50"
                    )}
                  />
                  {errors.descricao && <p className="text-xs text-red-600 ml-1">{errors.descricao.message}</p>}
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full h-14 bg-zinc-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-zinc-200 hover:bg-zinc-800 flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  Próximo Passo
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-10 animate-in slide-in-from-right duration-300">
                {/* Urgency Alert Toggle */}
                <div className={clsx(
                  "p-6 rounded-[2rem] border-2 transition-all flex items-center justify-between gap-6",
                  watch('urgente') ? "bg-red-50 border-red-200 shadow-xl shadow-red-500/10" : "bg-zinc-50 border-zinc-100"
                )}>
                  <div className="flex gap-4 items-center">
                    <div className={clsx(
                      "h-12 w-12 rounded-2xl flex items-center justify-center transition-all",
                      watch('urgente') ? "bg-red-500 text-white animate-pulse" : "bg-zinc-200 text-zinc-500"
                    )}>
                      <AlertCircle className="h-6 w-6" />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className={clsx("font-black uppercase tracking-tight text-sm", watch('urgente') ? "text-red-900" : "text-zinc-900")}>Missão Urgente?</h4>
                      <p className="text-xs text-zinc-500 font-medium">Ative se precisar que isso seja resolvido imediatamente.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setValue('urgente', !watch('urgente'))}
                    className={clsx(
                      "h-8 w-14 rounded-full p-1 transition-all duration-500",
                      watch('urgente') ? "bg-red-500" : "bg-zinc-300"
                    )}
                  >
                    <div className={clsx(
                      "h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-500",
                      watch('urgente') ? "translate-x-6" : "translate-x-0"
                    )} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {/* Localização Detalhada */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-5 w-5 text-emerald-500" />
                      <h3 className="font-black uppercase tracking-widest text-xs text-zinc-400">Localização Detalhada</h3>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2 relative">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">CEP</label>
                          <div className="relative">
                            <input
                              {...register('cep')}
                              placeholder="00000-000"
                              maxLength={9}
                              className={clsx(
                                "w-full h-14 px-6 rounded-2xl border bg-gray-50 outline-none transition-all focus:bg-white font-bold",
                                errors.cep ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-zinc-200 focus:border-emerald-600 focus:ring-8 focus:ring-emerald-50"
                              )}
                            />
                            {cepLoading && <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-500 animate-spin" />}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">Número</label>
                          <input
                            {...register('numero')}
                            placeholder="123"
                            className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-bold transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 ml-1 italic">Rua / Logradouro</label>
                        <input
                          {...register('endereco')}
                          placeholder="Aguardando CEP..."
                          className={clsx(
                            "w-full h-14 px-6 rounded-2xl border bg-gray-50 outline-none transition-all focus:bg-white font-medium",
                            errors.endereco ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-zinc-200 focus:border-emerald-600 focus:ring-8 focus:ring-emerald-50"
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">Bairro</label>
                          <input
                            {...register('bairro')}
                            placeholder="Bairro"
                            className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-medium transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">Cidade</label>
                          <input
                            {...register('cidade')}
                            placeholder="Cidade - UF"
                            readOnly
                            className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-zinc-100 outline-none font-medium transition-all text-zinc-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">Complemento (Opcional)</label>
                          <input
                            {...register('complemento')}
                            placeholder="Apt, Bloco..."
                            className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-medium transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">Ponto de Referência</label>
                          <input
                            {...register('referencia')}
                            placeholder="Ex: Próximo ao mercado"
                            className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-medium transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Contato e Horário */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="h-5 w-5 text-orange-500" />
                      <h3 className="font-black uppercase tracking-widest text-xs text-zinc-400">Contato no Local</h3>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 ml-1 italic">Nome do Responsável</label>
                        <input
                          {...register('contatoNome')}
                          placeholder="Quem o executor deve procurar?"
                          className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-medium transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 ml-1 italic">Telefone / WhatsApp</label>
                        <input
                          {...register('contatoTel')}
                          placeholder="(11) 99999-9999"
                          className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-medium transition-all"
                        />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100 space-y-6">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="h-5 w-5 text-blue-500" />
                        <h3 className="font-black uppercase tracking-widest text-xs text-zinc-400">Janela de Tempo</h3>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">Início</label>
                          <input
                            {...register('horarioInicio')}
                            type="time"
                            className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-bold transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 ml-1 italic">Fim</label>
                          <input
                            {...register('horarioFim')}
                            type="time"
                            className="w-full h-14 px-6 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-bold transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mapa Interativo GPS (Leaflet) */}
                <div className="pt-6 border-t border-zinc-100 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-emerald-500" />
                      <h3 className="font-black uppercase tracking-widest text-xs text-zinc-500">
                        Confirmar Posição no Mapa (GPS)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setComColetaEntrega((v) => !v)}
                      className={clsx(
                        'px-3.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors',
                        comColetaEntrega
                          ? 'bg-sky-500/15 text-sky-600 border-sky-400/50'
                          : 'bg-zinc-50 text-zinc-500 border-zinc-200 hover:border-emerald-400'
                      )}
                    >
                      {comColetaEntrega ? '✓ Rota Coleta → Entrega ativa' : '+ Adicionar ponto de coleta (A → B)'}
                    </button>
                  </div>

                  <LocationPickerMap
                    destino={destinoCoords}
                    origem={origemCoords}
                    mostrarOrigem={comColetaEntrega}
                    onChangeDestino={setDestinoCoords}
                    onChangeOrigem={setOrigemCoords}
                    rota={rotaPreview}
                  />

                  {rotaPreview && (
                    <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xl">
                      Rota estimada: <strong>{rotaPreview.distanciaKm.toFixed(1).replace('.', ',')} km</strong> (~{rotaPreview.duracaoMin} min de moto/carro). Use essa referência para definir um valor justo.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-zinc-100">
                  <div className="space-y-4">
                    <label className="text-sm font-bold text-gray-700 ml-1">Valor da Recompensa</label>
                    <div className="relative group">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-600 transition-colors" />
                      <input
                        {...register('valor')}
                        type="number"
                        placeholder="0,00"
                        className={clsx(
                          "w-full h-14 pl-12 pr-4 rounded-2xl border bg-gray-50 outline-none transition-all focus:bg-white text-lg font-bold",
                          errors.valor ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-zinc-200 focus:border-emerald-600 focus:ring-8 focus:ring-emerald-50"
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-sm font-bold text-gray-700 ml-1">Data da Missão</label>
                    <div className="relative group">
                      <Clock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-amber-600 transition-colors" />
                      <input
                        {...register('prazo')}
                        type="date"
                        defaultValue={new Date().toISOString().split('T')[0]}
                        className="w-full h-14 pl-12 pr-4 rounded-2xl border border-zinc-200 bg-gray-50 outline-none focus:bg-white font-bold transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-sm font-bold text-gray-700 ml-1">Fotos ou Documentos (Opcional)</label>
                  <div className="border-2 border-dashed border-zinc-200 rounded-2xl p-8 text-center hover:border-emerald-400 hover:bg-emerald-50/50 transition-all cursor-pointer relative">
                    <input
                      type="file"
                      multiple
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <Upload className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-sm font-bold text-gray-900">Clique para fazer upload</p>
                    <p className="text-xs text-gray-500 mt-1">PNG, JPG ou PDF (Max. 5MB por arquivo)</p>
                  </div>

                  {files.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {files.map((file, i) => (
                        <div key={i} className="flex items-center gap-2 bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700">
                          <span className="max-w-[100px] truncate">{file.name}</span>
                          <button type="button" onClick={() => removeFile(i)} className="text-gray-400 hover:text-red-600">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 h-14 border-2 border-zinc-200 text-zinc-600 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-zinc-50 transition-all"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-[2] h-14 bg-emerald-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-emerald-200 hover:bg-emerald-700 flex items-center justify-center gap-2 transition-all disabled:opacity-70 active:scale-95"
                  >
                    {isSubmitting ? (
                      <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        Publicar Missão
                        <Target className="h-5 w-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Info Column */}
        <div className="space-y-6">
          <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Garantia de Segurança
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed">
              O pagamento só é liberado para o executor após você confirmar que a missão foi cumprida conforme o esperado.
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-100 p-6 rounded-3xl space-y-4">
            <h3 className="font-bold text-blue-900 flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-blue-600" />
              Saldo em Carteira: R$ {saldoAtual.toFixed(2)}
            </h3>
            <p className="text-sm text-blue-700 leading-relaxed">
              Se o saldo for menor que o valor da missão, abriremos o PIX automaticamente com a diferença para você publicar sem sair da tela.
            </p>
            {submitError && (
              <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-100 p-3 rounded-xl">
                {submitError}
              </p>
            )}
          </div>
        </div>
      </div>

      <AddBalanceModal
        isOpen={showPixModal}
        onClose={() => setShowPixModal(false)}
        initialAmount={pixFaltante}
        onSuccess={async (novoSaldo) => {
          if (typeof novoSaldo === 'number') setSaldoAtual(novoSaldo);
          if (pendingMission && typeof novoSaldo === 'number' && novoSaldo >= Number(pendingMission.valor) + (pendingMission.urgente ? 4.9 : 0)) {
            setShowPixModal(false);
            try {
              await publicarMissao(pendingMission);
            } catch (err: any) {
              setSubmitError(err?.message ?? 'Saldo atualizado! Clique novamente para publicar.');
            }
          }
        }}
      />
    </div>
  );
}
