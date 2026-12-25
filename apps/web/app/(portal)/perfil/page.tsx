'use client';

import { Visibilidade } from './Visibilidade';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Loader2,
  Camera,
  ShieldCheck,
  ShieldAlert,
  Star,
  MapPin,
  Save,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Target,
  Settings,
  Navigation,
  Bike,
  Car,
  Footprints,
  ArrowRight,
  Mail,
  Phone,
  Award,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';

interface UsuarioPerfil {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  tipo: 'CLIENTE' | 'EXECUTOR' | 'ADMIN';
  reputacao: number;
  nivel: number;
  verificado: boolean;
  verificacaoStatus?: 'IDLE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  bio?: string;
  fotoUrl?: string;
  bannerUrl?: string;
  endereco?: string;
  cidade?: string;
  estado?: string;
  cep?: string;
  raioTrabalhoKm?: number;
  modoTransporte?: 'MOTO_CARRO' | 'BICICLETA' | 'A_PE';
  latitude?: number | null;
  longitude?: number | null;
}

export default function PerfilPage() {
  const [user, setUser] = useState<UsuarioPerfil | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const ultimoCepBuscadoRef = useRef<string>('');

  const [form, setForm] = useState({
    nome: '',
    telefone: '',
    bio: '',
    cep: '',
    endereco: '',
    cidade: '',
    estado: '',
    raioTrabalhoKm: 15,
    modoTransporte: 'MOTO_CARRO' as 'MOTO_CARRO' | 'BICICLETA' | 'A_PE',
  });

  useEffect(() => {
    let active = true;
    apiFetch<UsuarioPerfil>('/api/usuarios/me')
      .then((data) => {
        if (!active) return;
        setUser(data);
        setForm({
          nome: data.nome || '',
          telefone: data.telefone || '',
          bio: data.bio || '',
          cep: data.cep || '',
          endereco: data.endereco || '',
          cidade: data.cidade || '',
          estado: data.estado || '',
          raioTrabalhoKm: data.raioTrabalhoKm ?? 15,
          modoTransporte: data.modoTransporte || 'MOTO_CARRO',
        });
      })
      .catch(() => {
        if (active) setFeedback({ tipo: 'erro', texto: 'Não foi possível carregar seu perfil.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const buscarCep = async (cepLimpo: string) => {
    if (cepLimpo.length !== 8 || ultimoCepBuscadoRef.current === cepLimpo) return;
    ultimoCepBuscadoRef.current = cepLimpo;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await res.json();
      if (data?.erro) {
        mostrarFeedback('erro', 'CEP não encontrado. Verifique os dígitos.');
        return;
      }
      const enderecoFormatado = [data.logradouro, data.bairro].filter(Boolean).join(', ');
      setForm((prev) => ({
        ...prev,
        endereco: enderecoFormatado || prev.endereco,
        cidade: data.localidade || prev.cidade,
        estado: data.uf || prev.estado,
      }));
      // Geocodifica automaticamente para atualizar o mapa/GPS base
      const consulta = `${data.logradouro || ''}, ${data.bairro || ''}, ${data.localidade}, ${data.uf}, Brasil`;
      apiFetch<Array<{ latitude: number; longitude: number }>>(
        `/api/geo/geocode?q=${encodeURIComponent(consulta)}`
      )
        .then((geo) => {
          if (Array.isArray(geo) && geo[0]) {
            apiFetch('/api/usuarios/localizacao', {
              method: 'PATCH',
              body: JSON.stringify({
                latitude: geo[0].latitude,
                longitude: geo[0].longitude,
                raioTrabalhoKm: form.raioTrabalhoKm,
                modoTransporte: form.modoTransporte,
              }),
            }).catch(() => {});
          }
        })
        .catch(() => {});
      mostrarFeedback('ok', 'Endereço preenchido automaticamente pelo CEP.');
    } catch {
      mostrarFeedback('erro', 'Não foi possível consultar o CEP agora.');
    } finally {
      setCepLoading(false);
    }
  };

  const handleCepChange = (valor: string) => {
    const digits = valor.replace(/\D/g, '').slice(0, 8);
    const mascarado = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
    setForm((prev) => ({ ...prev, cep: mascarado }));
    if (digits.length === 8) {
      buscarCep(digits);
    } else {
      ultimoCepBuscadoRef.current = '';
    }
  };

  const mostrarFeedback = (tipo: 'ok' | 'erro', texto: string) => {
    setFeedback({ tipo, texto });
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const atualizado = await apiFetch<UsuarioPerfil>('/api/usuarios/me', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      setUser((prev) => ({ ...(prev ?? atualizado), ...atualizado }));
      mostrarFeedback('ok', 'Perfil atualizado com sucesso.');
    } catch (err: any) {
      mostrarFeedback('erro', err?.message ?? 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Falha ao enviar imagem.');
      const { url } = await res.json();
      await apiFetch('/api/usuarios/me', {
        method: 'PATCH',
        body: JSON.stringify({ fotoUrl: url }),
      });
      setUser((prev) => (prev ? { ...prev, fotoUrl: url } : prev));
      mostrarFeedback('ok', 'Foto de perfil atualizada.');
    } catch (err: any) {
      mostrarFeedback('erro', err?.message ?? 'Erro ao atualizar foto.');
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-9 w-9 text-[#16C784] animate-spin" />
        <p className="text-slate-400 dark:text-[#8290A5] font-semibold text-xs uppercase tracking-[0.2em]">
          Carregando perfil...
        </p>
      </div>
    );
  }

  const initials = (user.nome || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="space-y-6 pb-16">
      {/* Feedback Toast */}
      {feedback && (
        <div
          className={clsx(
            'flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm font-semibold',
            feedback.tipo === 'ok'
              ? 'bg-[#16C784]/12 border-[#16C784]/35 text-[#54F5B0]'
              : 'bg-red-500/12 border-red-500/35 text-red-400'
          )}
        >
          {feedback.tipo === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      {user.tipo!=='ADMIN'&&<Visibilidade capa={bannerUrl=>setUser(prev=>prev?{...prev,bannerUrl}:prev)}/>}
      {/* Hero do Perfil */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#101D30]/90 border border-slate-200/80 dark:border-white/[0.07] shadow-sm dark:shadow-2xl dark:shadow-black/30">
        {/* Banner sutil Deep Navy + Emerald glow */}
        <div className="relative h-32 md:h-40 bg-gradient-to-r from-[#091321] via-[#0F2438] to-[#0B1E2E] overflow-hidden">
          {user.bannerUrl && <img src={user.bannerUrl} alt="" className="absolute inset-0 w-full h-full object-cover"/>}
          <div className="absolute -top-16 right-10 w-64 h-64 bg-[#16C784]/20 blur-[80px] rounded-full pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(22,199,132,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(22,199,132,0.04)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
        </div>

        {/* Informações principais */}
        <div className="px-6 md:px-8 pb-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 -mt-12 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-5">
              {/* Avatar */}
              <div className="relative shrink-0">
                <div className="h-24 w-24 md:h-28 md:w-28 rounded-2xl border-4 border-white dark:border-[#101D30] bg-[#091321] shadow-xl overflow-hidden flex items-center justify-center">
                  {user.fotoUrl ? (
                    <img src={user.fotoUrl} alt={user.nome} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl font-black text-[#16C784]">{initials}</span>
                  )}
                </div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  title="Trocar foto de perfil"
                  className="absolute -bottom-1.5 -right-1.5 h-8 w-8 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] flex items-center justify-center shadow-lg transition-colors disabled:opacity-60"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {/* Nome e Badges */}
              <div className="space-y-1.5 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-[#F5F8FC]">
                    {user.nome}
                  </h1>
                  {user.verificado && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#16C784]/15 border border-[#16C784]/35 text-[#16C784] text-[10px] font-bold uppercase tracking-wider">
                      <ShieldCheck className="h-3 w-3" />
                      Verificado
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-[#8290A5]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    {user.email}
                  </span>
                  {(form.cidade || form.endereco) && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#16C784]" />
                      {form.cidade || form.endereco}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pb-1">
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#F5F8FC]">
                {user.tipo === 'EXECUTOR' ? 'AGENTE' : user.tipo}
              </span>
              {user.tipo!=='ADMIN' && <Link
                href={`/perfil/${user.id}`}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#16C784]/12 hover:bg-[#16C784]/20 border border-[#16C784]/30 text-[#16C784] text-xs font-bold transition-colors"
              >
                Ver público
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>}
              <Link
                href="/configuracoes"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.11] text-slate-700 dark:text-[#F5F8FC] text-xs font-semibold transition-colors"
              >
                <Settings className="h-3.5 w-3.5" />
                Segurança
              </Link>
            </div>
          </div>

          {/* Strip de Estatísticas Reais */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-7 pt-6 border-t border-slate-200/70 dark:border-white/[0.06]">
            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 dark:bg-[#091321]/60 border border-slate-200/60 dark:border-white/[0.05]">
              <div className="h-10 w-10 rounded-xl bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
                <Star className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#8290A5]">Reputação</p>
                <p className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  {user.reputacao ? Number(user.reputacao).toFixed(1)+' / 5' : 'Sem avaliações'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 dark:bg-[#091321]/60 border border-slate-200/60 dark:border-white/[0.05]">
              <div className="h-10 w-10 rounded-xl bg-sky-500/12 text-sky-400 flex items-center justify-center shrink-0">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#8290A5]">Nível da Conta</p>
                <p className="text-lg font-black text-slate-900 dark:text-[#F5F8FC] tabular-nums">
                  Nível {user.nivel ?? 1}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 dark:bg-[#091321]/60 border border-slate-200/60 dark:border-white/[0.05]">
              <div
                className={clsx(
                  'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
                  user.verificado ? 'bg-[#16C784]/15 text-[#16C784]' : 'bg-amber-500/15 text-amber-400'
                )}
              >
                {user.verificado ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#8290A5]">Taxa da Plataforma</p>
                <p className="text-lg font-black text-slate-900 dark:text-[#F5F8FC]">
                  {user.verificado ? '5% (Elite)' : '10% (Padrão)'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Principal: Formulário + Preferências GPS/KYC */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coluna Esquerda: Dados Pessoais & Endereço */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 md:p-7 space-y-5 shadow-sm dark:shadow-xl dark:shadow-black/20">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">Dados Pessoais</h2>
              <p className="text-xs text-slate-500 dark:text-[#8290A5] mt-0.5">
                Essas informações ajudam a gerar confiança com clientes e agentes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">Nome completo</label>
                <input
                  type="text"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  required
                  className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] focus:ring-4 focus:ring-[#16C784]/10 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">Telefone / WhatsApp</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-[#8290A5]" />
                  <input
                    type="text"
                    value={form.telefone}
                    onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                    placeholder="(11) 99999-9999"
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] focus:ring-4 focus:ring-[#16C784]/10 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">Sobre você</label>
              <textarea
                rows={4}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Descreva sua experiência, especialidades ou o tipo de serviço que costuma solicitar..."
                className="w-full p-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] focus:ring-4 focus:ring-[#16C784]/10 transition-all resize-none"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 md:p-7 space-y-5 shadow-sm dark:shadow-xl dark:shadow-black/20">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-[#16C784]" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">Endereço Base</h2>
                <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                  Usado como referência quando o GPS do navegador estiver desativado.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">CEP</label>
                <div className="relative">
                  <input
                    type="text"
                    value={form.cep}
                    onChange={(e) => handleCepChange(e.target.value)}
                    placeholder="00000-000"
                    maxLength={9}
                    className="w-full h-11 px-4 pr-10 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] transition-all"
                  />
                  {cepLoading && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#16C784] animate-spin" />
                  )}
                </div>
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">Endereço</label>
                <input
                  type="text"
                  value={form.endereco}
                  onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                  placeholder="Rua, bairro..."
                  className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">Cidade</label>
                <input
                  type="text"
                  value={form.cidade}
                  onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                  placeholder="Sua cidade"
                  className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">Estado</label>
                <input
                  type="text"
                  value={form.estado}
                  onChange={(e) => setForm({ ...form, estado: e.target.value })}
                  placeholder="SP, RJ, MG..."
                  className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-[#F5F8FC] outline-none focus:border-[#16C784] transition-all"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-sm shadow-lg shadow-[#16C784]/20 transition-all disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>

        {/* Coluna Direita: GPS & Rotas + Verificação + Atalhos */}
        <div className="lg:col-span-5 space-y-6">
          {/* Preferências de GPS & Rotas */}
          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-6 space-y-5 shadow-sm dark:shadow-xl dark:shadow-black/20">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#16C784]/15 text-[#16C784] flex items-center justify-center shrink-0">
                <Navigation className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">GPS & Melhor Rota</h3>
                <p className="text-xs text-slate-500 dark:text-[#8290A5]">Padrão de deslocamento e alcance</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600 dark:text-[#8290A5]">Raio de atuação</span>
                <span className="font-black text-[#16C784] tabular-nums">{form.raioTrabalhoKm} km</span>
              </div>
              <input
                type="range"
                min={3}
                max={80}
                step={1}
                value={form.raioTrabalhoKm}
                onChange={(e) => setForm({ ...form, raioTrabalhoKm: Number(e.target.value) })}
                className="w-full accent-[#16C784] cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-[#8290A5]">Meio de transporte</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'MOTO_CARRO', label: 'Moto/Carro', icon: Car },
                    { id: 'BICICLETA', label: 'Bike', icon: Bike },
                    { id: 'A_PE', label: 'A pé', icon: Footprints },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setForm({ ...form, modoTransporte: m.id })}
                    className={clsx(
                      'flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-[11px] font-bold transition-colors',
                      form.modoTransporte === m.id
                        ? 'bg-[#16C784]/15 border-[#16C784]/45 text-[#16C784]'
                        : 'bg-slate-50 dark:bg-[#091321]/50 border-slate-200 dark:border-white/[0.07] text-slate-500 dark:text-[#8290A5] hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    <m.icon className="h-4 w-4" />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Convite para Clientes virarem Executores */}
          {user.tipo === 'CLIENTE' && (
            <div className="rounded-3xl p-6 bg-gradient-to-br from-[#0F2438] to-[#091321] border border-[#16C784]/35 space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#54F5B0]">
                Renda Extra
              </p>
              <h3 className="text-base font-bold text-[#F5F8FC]">
                Faça missões e ganhe dinheiro
              </h3>
              <p className="text-xs text-[#8290A5] leading-relaxed">
                Ative o modo Agente na mesma conta para aceitar missões perto de você e receber via PIX.
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch('/api/usuarios/virar-executor', { method: 'POST' });
                    setUser((prev) => (prev ? { ...prev, tipo: 'EXECUTOR' } : prev));
                    mostrarFeedback('ok', 'Modo Agente ativado! Agora você pode aceitar missões.');
                  } catch (err: any) {
                    mostrarFeedback('erro', err?.message ?? 'Erro ao ativar modo Agente.');
                  }
                }}
                className="w-full h-10 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                Quero fazer missões
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Selo de Verificação KYC */}
          <div
            className={clsx(
              'rounded-3xl p-6 border space-y-4',
              user.verificado
                ? 'bg-[#16C784]/[0.08] border-[#16C784]/30'
                : 'bg-amber-500/[0.08] border-amber-500/30'
            )}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={clsx(
                  'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
                  user.verificado ? 'bg-[#16C784]/20 text-[#16C784]' : 'bg-amber-500/20 text-amber-400'
                )}
              >
                {user.verificado ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F8FC]">
                  {user.verificado
                    ? 'Identidade Verificada • Elite 5%'
                    : user.verificacaoStatus === 'PENDING'
                      ? 'Verificação em Análise'
                      : 'Verificação de Identidade (KYC)'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#8290A5] leading-relaxed">
                  {user.verificado
                    ? 'Você possui selo de confiança, saques liberados sem limite de R$ 200 e taxa reduzida de 5%.'
                    : 'Envie seu documento para liberar saques acima de R$ 200 e reduzir sua comissão para 5%.'}
                </p>
              </div>
            </div>
            {!user.verificado && user.verificacaoStatus !== 'PENDING' && (
              <Link
                href="/perfil/verificar"
                className="w-full h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#091321] font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                Iniciar verificação
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {/* Atalhos Rápidos */}
          <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-3xl p-5 space-y-2 shadow-sm dark:shadow-xl dark:shadow-black/20">
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-[#8290A5]">
              Acesso Rápido
            </p>
            <Link
              href="/carteira"
              className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors group"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-[#F5F8FC]">
                <Wallet className="h-4 w-4 text-[#16C784]" />
                Carteira e PIX
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#16C784] transition-colors" />
            </Link>
            <Link
              href="/missoes"
              className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors group"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-[#F5F8FC]">
                <Target className="h-4 w-4 text-[#16C784]" />
                Explorar Missões
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#16C784] transition-colors" />
            </Link>
            <Link
              href="/configuracoes"
              className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors group"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-[#F5F8FC]">
                <Settings className="h-4 w-4 text-[#16C784]" />
                Configurações e Senha
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#16C784] transition-colors" />
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
