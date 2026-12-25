'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  ShoppingCart,
  Wrench,
  KeyRound,
  Package,
  Sparkles,
  Zap,
  Clock,
  Calendar,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Wallet,
  Navigation,
  AlertCircle,
  Store,
  User,
  Phone,
  ArrowRight,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../../_lib/api';
import { AddBalanceModal } from '../../carteira/_components/AddBalanceModal';
import type { LatLng, RotaCalculada } from '../../../_components/mapa/types';

const LocationPickerMap = dynamic(
  () => import('../../../_components/mapa/LocationPickerMap').then((m) => m.LocationPickerMap),
  {
    ssr: false,
    loading: () => <div className="h-[300px] rounded-2xl bg-[#091321] animate-pulse border border-white/10" />,
  }
);

type TipoOperacao = 'LOCAL' | 'LEVA_E_TRAZ' | 'COMPRA';
type ModoAgenda = 'AGORA' | 'HOJE_HORA' | 'AGENDAR';
type PorteItem = 'PEQUENO' | 'MEDIO' | 'GRANDE';

interface ItemLista {
  id: string;
  nome: string;
  qtd: string;
}

interface TemplateMissao {
  id: string;
  label: string;
  sublabel: string;
  icon: any;
  tipo: TipoOperacao;
  tituloSugestao: string;
  descricaoSugestao: string;
  valorSugestao: string;
  itensSugeridos?: ItemLista[];
}

const TEMPLATES: TemplateMissao[] = [
  {
    id: 'chaves',
    label: 'Buscar algo esquecido',
    sublabel: 'Chaves, carteira, documento',
    icon: KeyRound,
    tipo: 'LEVA_E_TRAZ',
    tituloSugestao: 'Buscar chaves em casa e me entregar',
    descricaoSugestao: 'Retirar o item no endereço A e entregar em mãos no endereço B.',
    valorSugestao: '30',
  },
  {
    id: 'compra',
    label: 'Comprar e entregar',
    sublabel: 'Mercado, padaria, farmácia',
    icon: ShoppingCart,
    tipo: 'COMPRA',
    tituloSugestao: 'Comprar itens no mercado e entregar',
    descricaoSugestao: 'Comprar os itens da lista, enviar foto da nota fiscal e entregar no horário combinado.',
    valorSugestao: '35',
    itensSugeridos: [{ id: '1', nome: 'Arroz branco', qtd: '1 kg' }],
  },
  {
    id: 'pacote',
    label: 'Levar / entregar pacote',
    sublabel: 'Encomenda, bolsa, caixa',
    icon: Package,
    tipo: 'LEVA_E_TRAZ',
    tituloSugestao: 'Retirar e entregar encomenda na região',
    descricaoSugestao: 'Coletar pacote no ponto A e levar com cuidado até o ponto B.',
    valorSugestao: '40',
  },
  {
    id: 'reparo',
    label: 'Reparo ou montagem',
    sublabel: 'Móvel, tomada, suporte',
    icon: Wrench,
    tipo: 'LOCAL',
    tituloSugestao: 'Pequeno reparo ou montagem no local',
    descricaoSugestao: 'Realizar serviço no endereço informado.',
    valorSugestao: '80',
  },
  {
    id: 'limpeza',
    label: 'Limpeza ou ajuda',
    sublabel: 'Organização, faxina rápida',
    icon: Sparkles,
    tipo: 'LOCAL',
    tituloSugestao: 'Ajuda com organização e limpeza',
    descricaoSugestao: 'Apoio presencial para organização ou limpeza.',
    valorSugestao: '90',
  },
  {
    id: 'outro',
    label: 'Outro serviço',
    sublabel: 'Personalize como quiser',
    icon: Zap,
    tipo: 'LOCAL',
    tituloSugestao: '',
    descricaoSugestao: '',
    valorSugestao: '50',
  },
];

const TAXA_URGENTE = 4.9;

function formatarCep(valor: string): string {
  const digits = valor.replace(/\D/g, '').slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

export default function CriarMissaoPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [saldoAtual, setSaldoAtual] = useState<number>(0);
  const [publicada, setPublicada] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [convite,convidar]=useState('');
  const [nomeAgente,nomear]=useState('');
  useEffect(()=>{const id=new URLSearchParams(location.search).get('agente');if(id&&/^[a-f0-9-]{36}$/i.test(id)){
    apiFetch<any>('/api/usuarios/'+id+'/publico').then(p=>{if(p.tipo!=='EXECUTOR'||!p.disponivel)throw Error();else {convidar(id);nomear(p.nome)}}).catch(()=>setErro('Agente indisponível. Escolha outro perfil.'));
  }},[]);
  const [erro, setErro] = useState<string | null>(null);
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixFaltante, setPixFaltante] = useState<number>(20);

  // Tipo & Conteúdo
  const [templateAtivo, setTemplateAtivo] = useState<string | null>(null);
  const [tipoOperacao, setTipoOperacao] = useState<TipoOperacao>('LEVA_E_TRAZ');
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [porteItem, setPorteItem] = useState<PorteItem>('PEQUENO');

  // Lista de compras / tarefas
  const [itens, setItens] = useState<ItemLista[]>([]);
  const [novoItemNome, setNovoItemNome] = useState('');
  const [novoItemQtd, setNovoItemQtd] = useState('1 un');
  const [lojaPreferida, setLojaPreferida] = useState('');
  const [valorEstimadoItens, setValorEstimadoItens] = useState('');

  // Endereço Entrega / Execução (Ponto B)
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState('');
  const [numero, setNumero] = useState('');
  const [complemento, setComplemento] = useState('');
  const [referencia, setReferencia] = useState('');
  const [contatoNome, setContatoNome] = useState('');
  const [contatoTel, setContatoTel] = useState('');
  const [destinoCoords, setDestinoCoords] = useState<LatLng | null>(null);
  const [cepLoading, setCepLoading] = useState(false);
  const lastCepRef = useRef('');

  // Endereço Coleta (Ponto A - só para LEVA_E_TRAZ)
  const [origemCep, setOrigemCep] = useState('');
  const [origemEndereco, setOrigemEndereco] = useState('');
  const [contatoColetaNome, setContatoColetaNome] = useState('');
  const [contatoColetaTel, setContatoColetaTel] = useState('');
  const [origemCoords, setOrigemCoords] = useState<LatLng | null>(null);
  const [origemCepLoading, setOrigemCepLoading] = useState(false);
  const lastOrigemCepRef = useRef('');

  // Rota OSRM A -> B e cotação oficial do servidor (sem expor fórmula ao cliente)
  const [rotaPreview, setRotaPreview] = useState<RotaCalculada | null>(null);
  const [cotacao, setCotacao] = useState<{
    recompensaMissao: number;
    valorEntrega: number;
    taxaDestaqueUrgente: number;
    valorTotalCobrado: number;
    foraDeCobertura: boolean;
  } | null>(null);

  // Agendamento
  const [modoAgenda, setModoAgenda] = useState<ModoAgenda>('AGORA');
  const [horaHoje, setHoraHoje] = useState('18:00');
  const [dataAgendada, setDataAgendada] = useState('');
  const [horaAgendada, setHoraAgendada] = useState('18:00');

  // Valor
  const [valor, setValor] = useState('30');

  useEffect(() => {
    Promise.all([
      apiFetch<any[]>('/api/categorias'),
      apiFetch<{ saldo: number }>('/api/carteira/saldo').catch(() => ({ saldo: 0 })),
      apiFetch<any>('/api/usuarios/me').catch(() => null),
    ])
      .then(([cats, wallet, user]) => {
        setCategories(Array.isArray(cats) ? cats : []);
        if (cats?.[0]?.id) setCategoriaId(cats[0].id);
        setSaldoAtual(wallet?.saldo ?? 0);
        if (user?.nome) setContatoNome(user.nome);
        if (user?.telefone) setContatoTel(user.telefone);
      })
      .catch(() => {});
  }, []);

  // Rota automática OSRM quando A e B estiverem preenchidos
  useEffect(() => {
    if (tipoOperacao !== 'LEVA_E_TRAZ' || !origemCoords || !destinoCoords) {
      setRotaPreview(null);
      return;
    }
    apiFetch<RotaCalculada>(
      `/api/geo/rota?origLat=${origemCoords.latitude}&origLng=${origemCoords.longitude}&destLat=${destinoCoords.latitude}&destLng=${destinoCoords.longitude}&perfil=driving`
    )
      .then(setRotaPreview)
      .catch(() => setRotaPreview(null));
  }, [tipoOperacao, origemCoords, destinoCoords]);

  const consultarViaCep = async (raw: string, tipo: 'destino' | 'origem') => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    if (digits.length !== 8) return;
    if (tipo === 'destino' && lastCepRef.current === digits) return;
    if (tipo === 'origem' && lastOrigemCepRef.current === digits) return;

    if (tipo === 'destino') {
      lastCepRef.current = digits;
      setCepLoading(true);
    } else {
      lastOrigemCepRef.current = digits;
      setOrigemCepLoading(true);
    }

    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await res.json();
      if (data?.erro) {
        setErro(`CEP ${formatarCep(digits)} não encontrado.`);
        return;
      }
      const texto = [data.logradouro, data.bairro, `${data.localidade} - ${data.uf}`]
        .filter(Boolean)
        .join(', ');
      if (tipo === 'destino') setEndereco(texto);
      else setOrigemEndereco(texto);

      const q = `${data.logradouro || ''}, ${data.bairro || ''}, ${data.localidade}, ${data.uf}, Brasil`;
      apiFetch<Array<{ latitude: number; longitude: number }>>(
        `/api/geo/geocode?q=${encodeURIComponent(q)}`
      )
        .then((geo) => {
          if (Array.isArray(geo) && geo[0]) {
            const pos = { latitude: geo[0].latitude, longitude: geo[0].longitude };
            if (tipo === 'destino') setDestinoCoords(pos);
            else setOrigemCoords(pos);
          }
        })
        .catch(() => {});
    } catch {
      setErro('Falha ao buscar CEP.');
    } finally {
      if (tipo === 'destino') setCepLoading(false);
      else setOrigemCepLoading(false);
    }
  };

  const aplicarTemplate = (t: TemplateMissao) => {
    setTemplateAtivo(t.id);
    setTipoOperacao(t.tipo);
    if (t.tituloSugestao) setTitulo(t.tituloSugestao);
    if (t.descricaoSugestao) setDescricao(t.descricaoSugestao);
    if (t.valorSugestao) setValor(t.valorSugestao);
    if (t.itensSugeridos) setItens(t.itensSugeridos);
    else setItens([]);
  };

  const adicionarItem = () => {
    const nome = novoItemNome.trim();
    if (!nome) return;
    setItens((prev) => [
      ...prev,
      { id: `${Date.now()}`, nome, qtd: novoItemQtd.trim() || '1 un' },
    ]);
    setNovoItemNome('');
    setNovoItemQtd('1 un');
  };

  const removerItem = (id: string) => {
    setItens((prev) => prev.filter((i) => i.id !== id));
  };

  const urgente = modoAgenda === 'AGORA';
  const valorNum = Math.max(0, Number(valor) || 0);

  // Busca cotação oficial do servidor (Recompensa + Entrega + Urgente)
  useEffect(() => {
    let cancelado = false;
    const timer = setTimeout(() => {
      apiFetch<any>('/api/missoes/cotacao', {
        method: 'POST',
        body: JSON.stringify({
          recompensaMissao: valorNum,
          tipoOperacao,
          distanciaKm: rotaPreview?.distanciaKm ?? 0,
          urgente,
        }),
      })
        .then((res) => {
          if (!cancelado) setCotacao(res);
        })
        .catch((err) => {
          if (!cancelado && String(err?.message || '').includes('cobertura')) {
            setCotacao({
              recompensaMissao: valorNum,
              valorEntrega: 0,
              taxaDestaqueUrgente: urgente ? TAXA_URGENTE : 0,
              valorTotalCobrado: valorNum + (urgente ? TAXA_URGENTE : 0),
              foraDeCobertura: true,
            });
          }
        });
    }, 180);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [valorNum, tipoOperacao, rotaPreview?.distanciaKm, urgente]);

  const valorEntrega =
    tipoOperacao === 'LEVA_E_TRAZ' || tipoOperacao === 'COMPRA'
      ? (cotacao?.valorEntrega ?? 0)
      : 0;
  const taxaDestaque = cotacao?.taxaDestaqueUrgente ?? (urgente ? TAXA_URGENTE : 0);
  const totalEscrow = Number(
    (cotacao?.valorTotalCobrado ?? valorNum + valorEntrega + taxaDestaque).toFixed(2)
  );
  const foraDeCobertura = Boolean(cotacao?.foraDeCobertura);
  const faltaSaldo = totalEscrow > saldoAtual;
  const diferencaSaldo = Number(Math.max(0, totalEscrow - saldoAtual).toFixed(2));

  const calcularPrazoIso = (): string | undefined => {
    if (modoAgenda === 'AGORA') {
      return new Date(Date.now() + 2 * 60 * 60_000).toISOString();
    }
    if (modoAgenda === 'HOJE_HORA') {
      const hoje = new Date().toISOString().split('T')[0];
      return new Date(`${hoje}T${horaHoje || '18:00'}:00`).toISOString();
    }
    if (modoAgenda === 'AGENDAR' && dataAgendada) {
      return new Date(`${dataAgendada}T${horaAgendada || '18:00'}:00`).toISOString();
    }
    return undefined;
  };

  const publicar = async () => {const q=new URLSearchParams(location.search);if(q.has('agente')&&(!convite||convite!==q.get('agente')))return setErro('Não foi possível confirmar o agente. Nenhuma missão foi publicada.');
    setErro(null);
    if (titulo.trim().length < 5) {
      setErro('Informe um título curto e claro (mínimo 5 caracteres).');
      return;
    }
    if (!categoriaId) {
      setErro('Selecione uma categoria.');
      return;
    }
    if (valorNum < 10) {
      setErro('O valor mínimo da recompensa é R$ 10,00.');
      return;
    }
    if (!endereco.trim()) {
      setErro('Informe o endereço de entrega ou execução.');
      return;
    }
    if (tipoOperacao === 'COMPRA' && itens.length === 0) {
      setErro('Adicione pelo menos 1 item na lista de compras.');
      return;
    }
    if (foraDeCobertura) {
      setErro('A distância selecionada está fora da área de cobertura atual.');
      return;
    }
    if (faltaSaldo) {
      setPixFaltante(Math.max(10, diferencaSaldo));
      setShowPixModal(true);
      return;
    }

    setSubmitting(true);
    try {
      const descricaoFinal =
        descricao.trim().length >= 10
          ? descricao.trim()
          : `${titulo.trim()} — ${endereco.trim()}`;

      await apiFetch('/api/missoes', {
        method: 'POST',
        body: JSON.stringify({
          exclusiva:!!convite,convidadoId: convite||undefined,
          titulo: titulo.trim(),
          descricao: descricaoFinal,
          categoriaId,
          valor: valorNum,
          urgente,
          tipoOperacao,
          prazo: calcularPrazoIso(),
          endereco: endereco.trim(),
          numero: numero.trim() || undefined,
          complemento: complemento.trim() || undefined,
          referencia: referencia.trim() || undefined,
          contatoNome: contatoNome.trim() || undefined,
          contatoTel: contatoTel.trim() || undefined,
          latitude: destinoCoords?.latitude,
          longitude: destinoCoords?.longitude,
          origemEndereco: tipoOperacao === 'LEVA_E_TRAZ' ? origemEndereco.trim() || undefined : undefined,
          origemLatitude: tipoOperacao === 'LEVA_E_TRAZ' ? origemCoords?.latitude : undefined,
          origemLongitude: tipoOperacao === 'LEVA_E_TRAZ' ? origemCoords?.longitude : undefined,
          contatoColetaNome: tipoOperacao === 'LEVA_E_TRAZ' ? contatoColetaNome.trim() || undefined : undefined,
          contatoColetaTel: tipoOperacao === 'LEVA_E_TRAZ' ? contatoColetaTel.trim() || undefined : undefined,
          porteItem: tipoOperacao === 'LEVA_E_TRAZ' ? porteItem : undefined,
          distanciaEstimadaKm: rotaPreview?.distanciaKm,
          lojaPreferida: tipoOperacao === 'COMPRA' ? lojaPreferida.trim() || undefined : undefined,
          valorEstimadoItens:
            tipoOperacao === 'COMPRA' && Number(valorEstimadoItens) > 0
              ? Number(valorEstimadoItens)
              : undefined,
          itensLista: itens.length > 0 ? itens : undefined,
        }),
      });
      setPublicada(true);
    } catch (e: any) {
      const msg = String(e?.message ?? 'Erro ao publicar missão.');
      if (msg.toLowerCase().includes('saldo insuficiente')) {
        setPixFaltante(Math.max(10, diferencaSaldo || totalEscrow));
        setShowPixModal(true);
        return;
      }
      setErro(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (publicada) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6">
        <div className="mx-auto h-20 w-20 rounded-3xl bg-[#16C784]/15 border border-[#16C784]/35 flex items-center justify-center text-[#16C784]">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
            Missão Publicada!
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8290A5]">
            {convite?'Proposta enviada apenas para '+nomeAgente+'.':'Sua missão já está no mapa.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/missoes"
            className="h-11 px-6 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-sm inline-flex items-center gap-2 transition-colors"
          >
            Ver minhas missões
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setPublicada(false);
              setTitulo('');
              setDescricao('');
              setItens([]);
              setTemplateAtivo(null);
            }}
            className="h-11 px-6 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-[#F5F8FC] border border-slate-200 dark:border-white/10 font-bold text-sm"
          >
            Publicar outra
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/missoes"
          className="h-10 w-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101D30] flex items-center justify-center text-slate-500 dark:text-[#8290A5] hover:text-[#16C784] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          {convite&&<p className="my-3 text-sm">Proposta exclusiva para {nomeAgente}. Não aparece no mapa. Se o agente recusar, a reserva volta à sua carteira.</p>}
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
            Publicar Nova Missão
          </h1>
          <p className="text-xs md:text-sm text-slate-500 dark:text-[#8290A5]">
            Escolha o tipo de missão e publique em menos de 1 minuto com pagamento protegido em Escrow.
          </p>
        </div>
      </div>

      {/* Atalhos de 1 clique */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {TEMPLATES.map((t) => {
          const Icon = t.icon;
          const ativo = templateAtivo === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => aplicarTemplate(t)}
              className={clsx(
                'p-3.5 rounded-2xl border text-left transition-all space-y-2',
                ativo
                  ? 'bg-[#16C784]/15 border-[#16C784]/50 shadow-lg shadow-[#16C784]/10'
                  : 'bg-white dark:bg-[#101D30]/85 border-slate-200/80 dark:border-white/[0.07] hover:border-[#16C784]/40'
              )}
            >
              <div
                className={clsx(
                  'h-8 w-8 rounded-xl flex items-center justify-center',
                  ativo ? 'bg-[#16C784] text-[#091321]' : 'bg-slate-100 dark:bg-white/[0.06] text-[#16C784]'
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-[#F5F8FC] leading-tight">
                  {t.label}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-[#8290A5] leading-snug mt-0.5">
                  {t.sublabel}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {erro && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-red-500/12 border border-red-500/35 text-red-400 text-sm font-semibold">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Grid Principal: Formulário + Resumo Vivo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Coluna Esquerda */}
        <div className="lg:col-span-8 space-y-6">
          {/* Bloco 1: Tipo + Título + Detalhes */}
          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 space-y-5 shadow-sm dark:shadow-xl dark:shadow-black/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
                1. O que você precisa resolver?
              </h2>
              <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#091321] border border-slate-200 dark:border-white/[0.08]">
                {(
                  [
                    { id: 'LEVA_E_TRAZ', label: 'Busca e Entrega' },
                    { id: 'COMPRA', label: 'Compras' },
                    { id: 'LOCAL', label: 'Serviço no Local' },
                  ] as const
                ).map((tp) => (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => setTipoOperacao(tp.id)}
                    className={clsx(
                      'px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors',
                      tipoOperacao === tp.id
                        ? 'bg-[#16C784] text-[#091321]'
                        : 'text-slate-500 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    {tp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                  Título da missão
                </label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder={
                    tipoOperacao === 'LEVA_E_TRAZ'
                      ? 'Ex.: Esqueci as chaves em casa, buscar e trazer'
                      : tipoOperacao === 'COMPRA'
                        ? 'Ex.: Comprar 1kg de arroz e entregar às 18h'
                        : 'Ex.: Montar escrivaninha no escritório'
                  }
                  className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                  Categoria
                </label>
                <select
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#101D30]">
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Específico: COMPRAS */}
            {tipoOperacao === 'COMPRA' && (
              <div className="p-4 rounded-2xl bg-[#16C784]/[0.06] border border-[#16C784]/25 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
                    <ShoppingCart className="h-4 w-4" />
                    Lista de Compras ({itens.length})
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-[#8290A5]">
                    Reembolso separado com nota fiscal
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={novoItemNome}
                    onChange={(e) => setNovoItemNome(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        adicionarItem();
                      }
                    }}
                    placeholder="Item (ex.: Arroz branco)"
                    className="flex-1 h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                  />
                  <input
                    type="text"
                    value={novoItemQtd}
                    onChange={(e) => setNovoItemQtd(e.target.value)}
                    placeholder="Qtd (ex.: 1 kg)"
                    className="w-full sm:w-28 h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                  />
                  <button
                    type="button"
                    onClick={adicionarItem}
                    className="h-10 px-4 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    Adicionar
                  </button>
                </div>

                {itens.length > 0 && (
                  <ul className="space-y-1.5">
                    {itens.map((it) => (
                      <li
                        key={it.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#091321]/60 border border-slate-200/70 dark:border-white/[0.06] text-xs"
                      >
                        <span className="font-semibold text-slate-800 dark:text-[#F5F8FC]">
                          {it.nome}{' '}
                          <span className="text-[#16C784] font-bold">• {it.qtd}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removerItem(it.id)}
                          className="text-slate-400 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-[#8290A5] inline-flex items-center gap-1">
                      <Store className="h-3.5 w-3.5 text-[#16C784]" />
                      Onde comprar (opcional)
                    </label>
                    <input
                      type="text"
                      value={lojaPreferida}
                      onChange={(e) => setLojaPreferida(e.target.value)}
                      placeholder="Qualquer mercado próximo ou nome da loja"
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-[#8290A5]">
                      Orçamento estimado dos produtos (R$)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={valorEstimadoItens}
                      onChange={(e) => setValorEstimadoItens(e.target.value)}
                      placeholder="Ex.: 25.00"
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Específico: LEVA_E_TRAZ porte */}
            {tipoOperacao === 'LEVA_E_TRAZ' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                  Tamanho do item
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'PEQUENO', label: 'Pequeno', sub: 'Chaves, envelope' },
                      { id: 'MEDIO', label: 'Médio', sub: 'Mochila, sacola' },
                      { id: 'GRANDE', label: 'Grande', sub: 'Caixa (carro)' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPorteItem(p.id)}
                      className={clsx(
                        'p-2.5 rounded-xl border text-center transition-colors',
                        porteItem === p.id
                          ? 'bg-[#16C784]/15 border-[#16C784]/45 text-[#16C784]'
                          : 'bg-slate-50 dark:bg-[#091321]/60 border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-[#8290A5]'
                      )}
                    >
                      <p className="text-xs font-bold">{p.label}</p>
                      <p className="text-[10px] opacity-80">{p.sub}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                Instruções para o agente
              </label>
              <textarea
                rows={3}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex.: Deixar na portaria, pedir marca X se não tiver Y, ligar ao chegar..."
                className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] resize-none"
              />
            </div>
          </div>

          {/* Bloco 2: Onde e Quando (Mapa Esri + Agendamento Direto) */}
          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 space-y-5 shadow-sm dark:shadow-xl dark:shadow-black/20">
            <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC] flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#16C784]" />
              2. Onde e quando?
            </h2>

            {/* Ponto A (Coleta) para LEVA_E_TRAZ */}
            {tipoOperacao === 'LEVA_E_TRAZ' && (
              <div className="p-4 rounded-2xl bg-sky-500/[0.06] border border-sky-500/25 space-y-3">
                <p className="text-xs font-bold text-sky-400 uppercase tracking-wider">
                  Ponto A — Onde retirar
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="relative">
                    <input
                      type="text"
                      value={origemCep}
                      onChange={(e) => {
                        const fmt = formatarCep(e.target.value);
                        setOrigemCep(fmt);
                        consultarViaCep(fmt, 'origem');
                      }}
                      placeholder="CEP retirada"
                      maxLength={9}
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-sky-400"
                    />
                    {origemCepLoading && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-sky-400" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={origemEndereco}
                    onChange={(e) => setOrigemEndereco(e.target.value)}
                    placeholder="Endereço de retirada"
                    className="sm:col-span-2 h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-sky-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={contatoColetaNome}
                    onChange={(e) => setContatoColetaNome(e.target.value)}
                    placeholder="Com quem retirar (opcional)"
                    className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={contatoColetaTel}
                    onChange={(e) => setContatoColetaTel(e.target.value)}
                    placeholder="WhatsApp coleta (opcional)"
                    className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#091321]/80 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-sky-400"
                  />
                </div>
              </div>
            )}

            {/* Ponto B (Entrega / Local) */}
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#16C784] uppercase tracking-wider">
                {tipoOperacao === 'LEVA_E_TRAZ'
                  ? 'Ponto B — Onde entregar'
                  : tipoOperacao === 'COMPRA'
                    ? 'Onde entregar as compras'
                    : 'Local de execução do serviço'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="relative">
                  <input
                    type="text"
                    value={cep}
                    onChange={(e) => {
                      const fmt = formatarCep(e.target.value);
                      setCep(fmt);
                      consultarViaCep(fmt, 'destino');
                    }}
                    placeholder="CEP (auto)"
                    maxLength={9}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                  />
                  {cepLoading && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#16C784]" />
                  )}
                </div>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, bairro, cidade"
                  className="sm:col-span-2 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                />
                <input
                  type="text"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder="Nº"
                  className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={complemento}
                  onChange={(e) => setComplemento(e.target.value)}
                  placeholder="Complemento (apto, bloco — opcional)"
                  className="h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                />
                <input
                  type="text"
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="Ponto de referência (opcional)"
                  className="h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                />
              </div>
            </div>

            {/* Mapa Esri (1 ou 2 pontos com rota OSRM) */}
            <LocationPickerMap
              destino={destinoCoords}
              origem={origemCoords}
              mostrarOrigem={tipoOperacao === 'LEVA_E_TRAZ'}
              onChangeDestino={setDestinoCoords}
              onChangeOrigem={setOrigemCoords}
              rota={rotaPreview}
              heightClass="h-[290px]"
            />

            {/* Agendamento Inteligente */}
            <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-3">
              <p className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                Quando precisa ficar pronto?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModoAgenda('AGORA')}
                  className={clsx(
                    'p-3 rounded-xl border text-left transition-colors',
                    modoAgenda === 'AGORA'
                      ? 'bg-red-500/12 border-red-500/45 text-red-400'
                      : 'bg-slate-50 dark:bg-[#091321]/60 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#8290A5]'
                  )}
                >
                  <p className="text-xs font-bold flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5" />
                    Agora (Urgente)
                  </p>
                  <p className="text-[10px] opacity-80 mt-0.5">+R$ 4,90 destaque no radar</p>
                </button>

                <button
                  type="button"
                  onClick={() => setModoAgenda('HOJE_HORA')}
                  className={clsx(
                    'p-3 rounded-xl border text-left transition-colors',
                    modoAgenda === 'HOJE_HORA'
                      ? 'bg-[#16C784]/15 border-[#16C784]/45 text-[#16C784]'
                      : 'bg-slate-50 dark:bg-[#091321]/60 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#8290A5]'
                  )}
                >
                  <p className="text-xs font-bold flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Hoje até horário
                  </p>
                  <p className="text-[10px] opacity-80 mt-0.5">Ex.: entregar às 18:00</p>
                </button>

                <button
                  type="button"
                  onClick={() => setModoAgenda('AGENDAR')}
                  className={clsx(
                    'p-3 rounded-xl border text-left transition-colors',
                    modoAgenda === 'AGENDAR'
                      ? 'bg-sky-500/15 border-sky-500/45 text-sky-400'
                      : 'bg-slate-50 dark:bg-[#091321]/60 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#8290A5]'
                  )}
                >
                  <p className="text-xs font-bold flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Agendar data
                  </p>
                  <p className="text-[10px] opacity-80 mt-0.5">Escolher dia e hora</p>
                </button>
              </div>

              {modoAgenda === 'HOJE_HORA' && (
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                    Entregar / concluir até:
                  </label>
                  <input
                    type="time"
                    value={horaHoje}
                    onChange={(e) => setHoraHoje(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-bold text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                  />
                </div>
              )}

              {modoAgenda === 'AGENDAR' && (
                <div className="grid grid-cols-2 gap-3 max-w-sm">
                  <input
                    type="date"
                    value={dataAgendada}
                    onChange={(e) => setDataAgendada(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                  />
                  <input
                    type="time"
                    value={horaAgendada}
                    onChange={(e) => setHoraAgendada(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Bloco 3: Valor e Contato */}
          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 space-y-4 shadow-sm dark:shadow-xl dark:shadow-black/20">
            <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
              3. Recompensa e contato protegido
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">
                  Valor pelo serviço (R$)
                </label>
                <input
                  type="number"
                  min="10"
                  step="1"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-xl font-black text-[#16C784] tabular-nums outline-none focus:border-[#16C784]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5] inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  Responsável no destino
                </label>
                <input
                  type="text"
                  value={contatoNome}
                  onChange={(e) => setContatoNome(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5] inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  WhatsApp (pós-aceite)
                </label>
                <input
                  type="text"
                  value={contatoTel}
                  onChange={(e) => setContatoTel(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-[#8290A5] inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16C784]" />
              Telefone e número exato da porta só são revelados após o agente aceitar a missão.
            </p>
          </div>
        </div>

        {/* Coluna Direita: Resumo Vivo Fixo + Escrow */}
        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="bg-white dark:bg-[#101D30]/95 border border-slate-200/80 dark:border-[#16C784]/25 rounded-3xl p-6 space-y-5 shadow-lg dark:shadow-2xl dark:shadow-black/30">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#16C784]">
                  Resumo da Missão
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-[10px] font-bold text-slate-600 dark:text-[#C5D0DF]">
                  {tipoOperacao === 'LEVA_E_TRAZ'
                    ? 'Busca e Entrega'
                    : tipoOperacao === 'COMPRA'
                      ? 'Compras'
                      : 'Serviço Local'}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-[#F5F8FC] leading-snug">
                {titulo.trim() || 'Seu título aparecerá aqui'}
              </h3>
              {rotaPreview && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16C784]">
                  <Navigation className="h-3.5 w-3.5" />
                  Rota: {rotaPreview.distanciaKm.toFixed(1).replace('.', ',')} km (~{rotaPreview.duracaoMin} min)
                </p>
              )}
              {tipoOperacao === 'COMPRA' && itens.length > 0 && (
                <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                  {itens.length} {itens.length === 1 ? 'item' : 'itens'} na lista de compras
                  {Number(valorEstimadoItens) > 0 &&
                    ` • Produtos ~R$ ${Number(valorEstimadoItens).toFixed(2).replace('.', ',')}`}
                </p>
              )}
            </div>

            <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-white/[0.07] text-sm">
              <div className="flex justify-between text-slate-600 dark:text-[#8290A5]">
                <span>Recompensa da missão</span>
                <span className="font-bold text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  R$ {valorNum.toFixed(2).replace('.', ',')}
                </span>
              </div>
              {(tipoOperacao === 'LEVA_E_TRAZ' || tipoOperacao === 'COMPRA') && (
                <div className="flex justify-between text-slate-600 dark:text-[#8290A5]">
                  <span>Entrega</span>
                  <span className="font-bold text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                    R$ {valorEntrega.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              )}
              {urgente && (
                <div className="flex justify-between text-slate-600 dark:text-[#8290A5]">
                  <span>Destaque urgente</span>
                  <span className="font-bold text-red-400 tabular-nums">
                    + R$ {taxaDestaque.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2.5 border-t border-slate-100 dark:border-white/[0.07] text-base">
                <span className="font-bold text-slate-900 dark:text-[#F5F8FC]">Total</span>
                <span className="font-black text-[#16C784] tabular-nums">
                  R$ {totalEscrow.toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>

            {/* Saldo da Carteira */}
            <div
              className={clsx(
                'p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-xs',
                faltaSaldo
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-[#16C784]/10 border-[#16C784]/25 text-[#54F5B0]'
              )}
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <Wallet className="h-4 w-4" />
                Saldo: R$ {saldoAtual.toFixed(2).replace('.', ',')}
              </span>
              {faltaSaldo && (
                <button
                  type="button"
                  onClick={() => {
                    setPixFaltante(Math.max(10, diferencaSaldo));
                    setShowPixModal(true);
                  }}
                  className="font-bold underline hover:text-white"
                >
                  Recarregar PIX
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={publicar}
              disabled={submitting}
              className="w-full h-12 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-black text-sm shadow-lg shadow-[#16C784]/25 inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Publicando...
                </>
              ) : faltaSaldo ? (
                <>Recarregar R$ {diferencaSaldo.toFixed(2).replace('.', ',')} e publicar</>
              ) : (
                <>
                  Publicar missão agora
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <AddBalanceModal
        isOpen={showPixModal}
        onClose={() => setShowPixModal(false)}
        initialAmount={pixFaltante}
        onSuccess={() => {
          setShowPixModal(false);
          apiFetch<{ saldo: number }>('/api/carteira/saldo')
            .then((w) => setSaldoAtual(w?.saldo ?? 0))
            .catch(() => {});
        }}
      />
    </div>
  );
}
