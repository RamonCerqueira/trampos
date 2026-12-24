'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Zap,
  LayoutGrid,
  Columns2,
  Map as MapIcon,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  X,
  Crosshair,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';
import { useSocket } from '../../_hooks/useSocket';
import { MissionCard, MissionCardSkeleton } from '../../_components/MissionCard';

const MissionsLiveMap = dynamic(
  () => import('../../_components/mapa/MissionsLiveMap').then((m) => m.MissionsLiveMap),
  {
    ssr: false,
    loading: () => <div className="h-[600px] w-full rounded-3xl bg-[#101D30] animate-pulse" />,
  }
);

type ViewMode = 'split' | 'grid' | 'map';
type SortMode = 'recentes' | 'valor' | 'distancia';

export default function MissoesFeedPage() {
  const [user, setUser] = useState<any>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [categories, setCategories] = useState<any[]>([]);
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [raioKm, setRaioKm] = useState(15);
  const [filterUrgency, setFilterUrgency] = useState<boolean>(false);
  const [filterVerified, setFilterVerified] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortMode>('recentes');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const socket = useSocket();
  const PAGE_LIMIT = 12;

  useEffect(() => {
    async function init() {
      try {
        const [userData, categoriesData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any[]>('/api/categorias'),
        ]);
        setUser(userData);
        setCategories([{ id: 'Todas', nome: 'Todas' }, ...categoriesData]);
        if (typeof userData?.latitude === 'number' && typeof userData?.longitude === 'number') {
          setLocation({ lat: userData.latitude, lng: userData.longitude });
        }
        if (userData?.raioTrabalhoKm) {
          setRaioKm(userData.raioTrabalhoKm);
        }
      } catch (e) {
        console.error('Erro ao inicializar missões:', e);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onAtualizar = () => setRefreshTick((t) => t + 1);
    socket.on('nova_missao_disponivel', onAtualizar);
    socket.on('missao_status_alterado', onAtualizar);
    return () => {
      socket.off('nova_missao_disponivel', onAtualizar);
      socket.off('missao_status_alterado', onAtualizar);
    };
  }, [socket]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, location, raioKm, filterUrgency, filterVerified, search]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function loadMissions() {
      setLoading(true);
      try {
        const isCliente = user.tipo === 'CLIENTE';
        let url = isCliente
          ? '/api/missoes/minhas'
          : `/api/missoes?status=ABERTA&page=${page}&limit=${PAGE_LIMIT}`;

        if (!isCliente && selectedCategory !== 'Todas') {
          const cat = categories.find((c) => c.nome === selectedCategory);
          if (cat) url += `&categoriaId=${cat.id}`;
        }
        if (!isCliente && location) {
          url += `&latitude=${location.lat}&longitude=${location.lng}&raioKm=${raioKm}`;
        }
        if (!isCliente && filterUrgency) url += '&urgente=true';
        if (!isCliente && filterVerified) url += '&verificado=true';
        if (!isCliente && search.trim()) {
          url += `&busca=${encodeURIComponent(search.trim())}`;
        }

        const data = await apiFetch<any[]>(url);
        if (!cancelled) setMissions(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error('Erro ao carregar missões:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMissions();
    return () => {
      cancelled = true;
    };
  }, [user, selectedCategory, location, raioKm, filterUrgency, filterVerified, search, page, categories, refreshTick]);

  const handleGeoLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLocation(coords);
        setSortBy('distancia');
        apiFetch('/api/usuarios/localizacao', {
          method: 'PATCH',
          body: JSON.stringify({ latitude: coords.lat, longitude: coords.lng, raioTrabalhoKm: raioKm }),
        }).catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const limparFiltros = () => {
    setSearch('');
    setSelectedCategory('Todas');
    setFilterUrgency(false);
    setFilterVerified(false);
    setLocation(null);
    setSortBy('recentes');
  };

  const isCliente = user?.tipo === 'CLIENTE';
  const hasActiveFilters = Boolean(search || selectedCategory !== 'Todas' || filterUrgency || filterVerified || location);

  const filteredMissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = missions.filter((m) => {
      const matchSearch =
        !q || m.titulo?.toLowerCase().includes(q) || m.descricao?.toLowerCase().includes(q);
      const matchUrgency = !filterUrgency || Boolean(m.urgente);
      const matchVerified = !filterVerified || Boolean(m.cliente?.verificado ?? m.usuario?.verificado);
      return matchSearch && matchUrgency && matchVerified;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'valor') return (b.valor || 0) - (a.valor || 0);
      if (sortBy === 'distancia') return (a.distanciaKm ?? 99999) - (b.distanciaKm ?? 99999);
      return new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime();
    });
  }, [missions, search, filterUrgency, filterVerified, sortBy]);

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Header Executivo Único (sem duplicações) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#16C784]">
            <span className="h-2 w-2 rounded-full bg-[#16C784] animate-pulse" />
            {isCliente ? 'Gestão em tempo real' : 'Mercado ao vivo'}
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-[#F5F8FC] tracking-tight">
              {isCliente ? 'Minhas Missões' : 'Explorar Missões'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-200/70 dark:bg-white/[0.07] text-xs font-bold text-slate-600 dark:text-[#8290A5] tabular-nums">
              {filteredMissions.length} {filteredMissions.length === 1 ? 'resultado' : 'resultados'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Switcher Split | Cards | Mapa */}
          <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-[#101D30] border border-slate-200/80 dark:border-white/[0.08]">
            {(
              [
                { id: 'split', label: 'Split', icon: Columns2, desktopOnly: true },
                { id: 'grid', label: 'Cards', icon: LayoutGrid, desktopOnly: false },
                { id: 'map', label: 'Mapa', icon: MapIcon, desktopOnly: false },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={clsx(
                  'items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors',
                  opt.desktopOnly ? 'hidden lg:inline-flex' : 'inline-flex',
                  viewMode === opt.id
                    ? 'bg-white dark:bg-[#16C784] text-slate-900 dark:text-[#091321] shadow-sm'
                    : 'text-slate-500 dark:text-[#8290A5] hover:text-slate-900 dark:hover:text-[#F5F8FC]'
                )}
              >
                <opt.icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            ))}
          </div>

          {user?.tipo !== 'EXECUTOR' && (
            <Link
              href="/missoes/criar"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] text-xs font-bold shadow-lg shadow-[#16C784]/20 transition-colors shrink-0"
            >
              <Plus className="h-4 w-4" />
              Nova Missão
            </Link>
          )}
        </div>
      </div>

      {/* 2. Barra de Comando Compacta (Busca + Filtros + Ordenação) */}
      <div className="bg-white dark:bg-[#101D30]/85 border border-slate-200/80 dark:border-white/[0.07] rounded-2xl p-3 space-y-3 shadow-sm dark:shadow-xl dark:shadow-black/20">
        <div className="flex flex-col lg:flex-row gap-2.5">
          {/* Busca */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-[#8290A5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isCliente ? 'Filtrar suas missões...' : 'Buscar por serviço, entrega, reparo...'
              }
              className="w-full h-10 pl-10 pr-8 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/[0.08] text-sm font-medium text-slate-900 dark:text-[#F5F8FC] placeholder:text-slate-400 dark:placeholder:text-[#8290A5] outline-none focus:border-[#16C784] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filtros rápidos */}
          <div className="flex flex-wrap items-center gap-2">
            {!isCliente && (
              <>
                <button
                  type="button"
                  onClick={handleGeoLocation}
                  className={clsx(
                    'inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-bold transition-colors',
                    location
                      ? 'bg-[#16C784]/15 border-[#16C784]/45 text-[#16C784]'
                      : 'bg-slate-50 dark:bg-[#091321]/60 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#8290A5] hover:text-[#16C784]'
                  )}
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  {location ? `GPS ${raioKm} km` : 'Perto de mim'}
                </button>

                {location && (
                  <select
                    value={raioKm}
                    onChange={(e) => setRaioKm(Number(e.target.value))}
                    aria-label="Raio de busca"
                    className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/[0.08] text-xs font-bold text-slate-700 dark:text-[#F5F8FC] outline-none focus:border-[#16C784]"
                  >
                    {[5, 15, 30, 50, 100].map((r) => (
                      <option key={r} value={r}>
                        Raio {r} km
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setFilterUrgency((v) => !v)}
                  className={clsx(
                    'inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-bold transition-colors',
                    filterUrgency
                      ? 'bg-red-500/15 border-red-500/45 text-red-400'
                      : 'bg-slate-50 dark:bg-[#091321]/60 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#8290A5] hover:text-red-400'
                  )}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Urgentes
                </button>

                <button
                  type="button"
                  onClick={() => setFilterVerified((v) => !v)}
                  className={clsx(
                    'inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-bold transition-colors',
                    filterVerified
                      ? 'bg-sky-500/15 border-sky-500/45 text-sky-400'
                      : 'bg-slate-50 dark:bg-[#091321]/60 border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-[#8290A5] hover:text-sky-400'
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verificados
                </button>
              </>
            )}

            <div className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#091321]/70 border border-slate-200 dark:border-white/[0.08]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400 dark:text-[#8290A5]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Ordenar por"
                className="bg-transparent text-xs font-bold text-slate-700 dark:text-[#F5F8FC] outline-none cursor-pointer"
              >
                <option value="recentes" className="bg-[#101D30]">Mais recentes</option>
                <option value="valor" className="bg-[#101D30]">Maior valor</option>
                <option value="distancia" className="bg-[#101D30]">Mais próximas</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={limparFiltros}
                className="inline-flex items-center gap-1 h-10 px-3 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Categorias em chips compactos */}
        {!isCliente && categories.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100 dark:border-white/[0.05]">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.nome)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0',
                  selectedCategory === cat.nome
                    ? 'bg-[#16C784] text-[#091321]'
                    : 'text-slate-500 dark:text-[#8290A5] hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-[#F5F8FC]'
                )}
              >
                {cat.nome}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Conteúdo Principal: Split (Lista + Mapa) | Grid | Mapa */}
      {viewMode === 'map' ? (
        <MissionsLiveMap
          missoes={filteredMissions}
          userLocation={location ? { latitude: location.lat, longitude: location.lng } : null}
          raioKm={raioKm}
          heightClass="h-[640px]"
          highlightedId={highlightedId}
          onAtivarGps={handleGeoLocation}
          onBuscarArea={(centro) => setLocation({ lat: centro.latitude, lng: centro.longitude })}
        />
      ) : viewMode === 'split' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Lista à esquerda */}
          <div className="lg:col-span-5 space-y-3 lg:max-h-[680px] lg:overflow-y-auto lg:pr-1 no-scrollbar">
            {loading ? (
              [...Array(4)].map((_, i) => <MissionCardSkeleton key={i} />)
            ) : filteredMissions.length > 0 ? (
              filteredMissions.map((m) => (
                <MissionCard
                  key={m.id}
                  id={m.id}
                  title={m.titulo}
                  category={m.categoria?.nome || 'Geral'}
                  location={m.endereco || 'A definir'}
                  value={m.valor}
                  timeLeft={new Date(m.criadoEm).toLocaleDateString('pt-BR')}
                  urgency={m.urgente ? 'high' : 'medium'}
                  status={m.status}
                  isCliente={isCliente}
                  isVerified={Boolean(m.cliente?.verificado ?? m.usuario?.verificado)}
                  distanciaKm={m.distanciaKm}
                  highlighted={highlightedId === m.id}
                  compact
                  onMouseEnter={() => setHighlightedId(m.id)}
                  onMouseLeave={() => setHighlightedId(null)}
                />
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 p-12 text-center space-y-3 bg-white/60 dark:bg-[#101D30]/40">
                <MapPin className="h-10 w-10 text-[#16C784] mx-auto opacity-70" />
                <h3 className="text-base font-bold text-slate-900 dark:text-[#F5F8FC]">
                  Nenhuma missão encontrada
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8290A5]">
                  Ajuste os filtros ou amplie o raio de busca para ver mais oportunidades.
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={limparFiltros}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-slate-900 dark:bg-white/10 text-white text-xs font-bold"
                  >
                    Limpar filtros
                  </button>
                ) : user?.tipo !== 'EXECUTOR' ? (
                  <Link
                    href="/missoes/criar"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#16C784] text-[#091321] text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Publicar missão
                  </Link>
                ) : null}
              </div>
            )}
          </div>

          {/* Mapa fixo à direita (Desktop) */}
          <div className="hidden lg:block lg:col-span-7 sticky top-24">
            <MissionsLiveMap
              missoes={filteredMissions}
              userLocation={location ? { latitude: location.lat, longitude: location.lng } : null}
              raioKm={raioKm}
              heightClass="h-[680px]"
              highlightedId={highlightedId}
              onAtivarGps={handleGeoLocation}
              onBuscarArea={(centro) => setLocation({ lat: centro.latitude, lng: centro.longitude })}
            />
          </div>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <MissionCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredMissions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMissions.map((m) => (
            <MissionCard
              key={m.id}
              id={m.id}
              title={m.titulo}
              category={m.categoria?.nome || 'Geral'}
              location={m.endereco || 'A definir'}
              value={m.valor}
              timeLeft={new Date(m.criadoEm).toLocaleDateString('pt-BR')}
              urgency={m.urgente ? 'high' : 'medium'}
              status={m.status}
              isCliente={isCliente}
              isVerified={Boolean(m.cliente?.verificado ?? m.usuario?.verificado)}
              distanciaKm={m.distanciaKm}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/10 p-16 text-center space-y-4 bg-white/60 dark:bg-[#101D30]/40">
          <MapPin className="h-12 w-12 text-[#16C784] mx-auto opacity-70" />
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-[#F5F8FC]">
              Nenhuma missão encontrada
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#8290A5]">
              Tente limpar os filtros ou ampliar seu raio no mapa.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={limparFiltros}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#16C784] text-[#091321] text-xs font-bold"
            >
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {/* Paginação */}
      {!loading && !isCliente && (page > 1 || missions.length === PAGE_LIMIT) && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-9 px-4 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-[#C5D0DF] disabled:opacity-40 hover:border-[#16C784]/50 transition-colors"
          >
            Anterior
          </button>
          <span className="text-xs font-bold text-slate-500 dark:text-[#8290A5] tabular-nums">
            Página {page}
          </span>
          <button
            type="button"
            disabled={missions.length < PAGE_LIMIT}
            onClick={() => setPage((p) => p + 1)}
            className="h-9 px-4 rounded-xl bg-[#16C784] text-[#091321] text-xs font-bold disabled:opacity-40 hover:bg-[#19d98f] transition-colors"
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}
