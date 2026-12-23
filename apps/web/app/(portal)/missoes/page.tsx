'use client';

import { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  Clock,
  LayoutGrid,
  List as ListIcon,
  Loader2,
  PlusCircle,
  ShieldCheck,
  Target
} from 'lucide-react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { apiFetch } from '../../_lib/api';
import { MissionCard, MissionCardSkeleton } from '../../_components/MissionCard';

export default function MissoesFeedPage() {
  const [user, setUser] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [categories, setCategories] = useState<any[]>([]);
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);

  // Filtros Avançados & Paginação
  const [filterUrgency, setFilterUrgency] = useState<boolean | null>(null);
  const [filterVerified, setFilterVerified] = useState<boolean | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_LIMIT = 12;

  // Carregar usuário e categorias
  useEffect(() => {
    async function init() {
      try {
        const [userData, categoriesData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any[]>('/api/categorias')
        ]);
        setUser(userData);
        setCategories([{ id: 'Todas', nome: 'Todas' }, ...categoriesData]);
      } catch (e) {
        console.error('Erro ao inicializar:', e);
      }
    }
    init();
  }, []);

  const handleGeoLocation = () => {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => {
        console.error('Erro ao pegar localização:', err);
        setLoading(false);
      }
    );
  };

  // Resetar para página 1 ao mudar filtros
  useEffect(() => {
    setPage(1);
  }, [selectedCategory, location, filterUrgency, filterVerified, search]);

  // Carregar missões
  useEffect(() => {
    if (!user) return;
    async function loadMissions() {
      setLoading(true);
      try {
        const isCliente = user.tipo === 'CLIENTE';
        let url = isCliente ? '/api/missoes/minhas' : `/api/missoes?status=ABERTA&page=${page}&limit=${PAGE_LIMIT}`;

        if (!isCliente && selectedCategory !== 'Todas') {
          const cat = categories.find(c => c.nome === selectedCategory);
          if (cat) url += `&categoriaId=${cat.id}`;
        }

        if (!isCliente && location) {
          url += `&latitude=${location.lat}&longitude=${location.lng}&raioKm=50`;
        }

        if (!isCliente && filterUrgency !== null) {
          url += `&urgente=${filterUrgency}`;
        }

        if (!isCliente && filterVerified === true) {
          url += `&verificado=true`;
        }

        if (!isCliente && search.trim().length > 0) {
          url += `&busca=${encodeURIComponent(search.trim())}`;
        }

        const data = await apiFetch<any[]>(url);
        setMissions(data);
      } catch (e) {
        console.error('Erro ao carregar missões:', e);
      } finally {
        setLoading(false);
      }
    }
    loadMissions();
  }, [user, selectedCategory, location, filterUrgency, filterVerified, search, page, categories]);

  const isCliente = user?.tipo === 'CLIENTE';

  const filteredMissions = missions.filter(m => {
    const matchesSearch = m.titulo.toLowerCase().includes(search.toLowerCase()) ||
      m.descricao.toLowerCase().includes(search.toLowerCase());
    const matchesUrgency = filterUrgency === null || m.urgente === filterUrgency;
    const isClientVerified = Boolean(m.cliente?.verificado ?? m.usuario?.verificado);
    const matchesVerified = filterVerified === null || isClientVerified === filterVerified;
    return matchesSearch && matchesUrgency && matchesVerified;
  });

  return (
    <div className="space-y-8 pb-20">
      {/* 1. Header Operacional - Sênior */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className={clsx(
              "h-2 w-2 rounded-full animate-pulse",
              isCliente ? "bg-orange-500" : "bg-emerald-500"
            )}></div>
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">
              {isCliente ? "Painel de Controle" : "Mercado em Tempo Real"}
            </span>
          </div>
          <h1 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">
            {isCliente ? "Gerenciar Missões" : "Descobrir Oportunidades"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* View Switcher - Estilo Apple */}
          <div className="bg-zinc-100 dark:bg-zinc-900 p-1.5 rounded-2xl flex border border-zinc-200/50 dark:border-zinc-800 inner-glow">
            <button
              onClick={() => setViewMode('grid')}
              className={clsx(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                viewMode === 'grid' ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xl" : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
              )}
            >
              <LayoutGrid className="h-4 w-4" />
              Cards
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={clsx(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                viewMode === 'map' ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xl" : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
              )}
            >
              <MapPin className="h-4 w-4" />
              Mapa
            </button>
          </div>

          {isCliente && (
            <Link href="/missoes/criar" className="h-14 px-8 rounded-2xl bg-orange-500 text-white text-xs font-black uppercase tracking-widest shadow-xl shadow-orange-500/20 hover:scale-105 transition-all flex items-center gap-3">
              <PlusCircle className="h-5 w-5" />
              Nova Missão
            </Link>
          )}
        </div>
      </div>

      {/* 2. Barra de Busca e Ações Primárias */}
      <div className="flex flex-col lg:flex-row gap-4 items-stretch">
        <div className="flex-1 relative group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400 group-focus-within:text-emerald-500 transition-colors" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isCliente ? "Procurar em suas missões..." : "O que você quer executar hoje? Digite palavras-chave..."}
            className="w-full h-16 pl-16 pr-6 rounded-3xl border border-zinc-100 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl outline-none focus:ring-8 focus:ring-emerald-500/5 focus:border-emerald-500/50 transition-all font-bold dark:text-white inner-glow text-base"
          />
        </div>

        <div className="flex items-center gap-3">
          {isCliente && (
            <Link href="/missoes/criar" className="h-16 px-8 rounded-3xl bg-orange-500 text-white text-xs font-black uppercase tracking-widest shadow-xl shadow-orange-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3">
              <PlusCircle className="h-5 w-5" />
              Lançar Missão
            </Link>
          )}
        </div>
      </div>

      {/* 3. Centro de Comando de Filtros - Horizontal Scroll de Luxo */}
      <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2">
        {!isCliente && (
          <>
            {/* Radar Group */}
            <div className="flex items-center gap-2 p-1.5 bg-zinc-100/50 dark:bg-zinc-900/50 rounded-[2rem] border border-zinc-100 dark:border-zinc-800 backdrop-blur-sm">
              <button
                onClick={handleGeoLocation}
                className={clsx(
                  "h-12 px-6 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap relative overflow-hidden",
                  location
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                )}
              >
                <MapPin className={clsx("h-4 w-4", location && "animate-bounce")} />
                {location ? "Radar Ativo" : "Perto de Mim"}
              </button>

              <button
                onClick={() => setFilterUrgency(filterUrgency === true ? null : true)}
                className={clsx(
                  "h-12 px-6 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap",
                  filterUrgency === true
                    ? "bg-red-500 text-white shadow-lg shadow-red-500/30"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                )}
              >
                <Clock className="h-4 w-4" />
                Urgentes
              </button>

              <button
                onClick={() => setFilterVerified(filterVerified === true ? null : true)}
                className={clsx(
                  "h-12 px-6 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap",
                  filterVerified === true
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                )}
              >
                <ShieldCheck className="h-4 w-4" />
                Verificados
              </button>
            </div>

            <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800 mx-2 shrink-0"></div>
          </>
        )}

        {/* Categorias */}
        <div className="flex items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSelectedCategory(cat.nome);
                if (cat.nome === 'Todas') {
                  setLocation(null);
                  setFilterUrgency(null);
                  setFilterVerified(null);
                }
              }}
              className={clsx(
                "h-14 px-8 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap shrink-0",
                selectedCategory === cat.nome
                  ? "bg-zinc-950 dark:bg-white text-white dark:text-zinc-900 border-zinc-950 dark:border-white shadow-xl shadow-zinc-900/10"
                  : "bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:border-zinc-200 dark:hover:border-zinc-700"
              )}
            >
              {cat.nome}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Área de Conteúdo - Transição Grid/Map */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[...Array(6)].map((_, i) => (
            <MissionCardSkeleton key={i} />
          ))}
        </div>
      ) : viewMode === 'grid' ? (
        filteredMissions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredMissions.map((mission) => (
              <MissionCard
                key={mission.id}
                id={mission.id}
                title={mission.titulo}
                category={mission.categoria?.nome || 'Geral'}
                location={mission.endereco || 'A definir'}
                value={`R$ ${mission.valor.toFixed(2)}`}
                timeLeft={new Date(mission.criadoEm).toLocaleDateString('pt-BR')}
                urgency={mission.urgente ? 'high' : 'medium'}
                status={mission.status}
                isCliente={isCliente}
                isVerified={mission.usuario?.verificado}
                isGuaranteed={mission.pagamentoStatus === 'PAGO'}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[4rem] border border-dashed border-zinc-200 dark:border-zinc-800 p-32 text-center space-y-6 bg-zinc-50/30 dark:bg-zinc-900/10">
            <Search className="h-16 w-16 text-zinc-200 dark:text-zinc-800 mx-auto" />
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-zinc-900 dark:text-white uppercase tracking-tighter">Nenhum rastro encontrado</h3>
              <p className="text-sm text-zinc-500 max-w-xs mx-auto">Tente ajustar seus filtros ou mudar sua localização no radar.</p>
            </div>
          </div>
        )
      ) : (
        /* Modo Mapa - Visual Sênior */
        <div className="relative h-[600px] w-full rounded-[3rem] overflow-hidden border border-zinc-100 dark:border-zinc-800 shadow-2xl bg-zinc-100 dark:bg-zinc-900 group">
          {/* Mock do Mapa - Em uma implementação real aqui entraria o Google Maps / Leaflet */}
          <div className="absolute inset-0 opacity-50 dark:opacity-20 grayscale">
            {/* Textura de Grid do Mapa */}
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, #888 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center space-y-6 relative z-10">
              <div className="h-24 w-24 bg-white dark:bg-zinc-800 rounded-full flex items-center justify-center shadow-2xl mx-auto animate-bounce border-4 border-emerald-500/20">
                <MapPin className="h-10 w-10 text-emerald-500" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white uppercase tracking-tighter">Visualização em Tempo Real</h3>
                <p className="text-sm text-zinc-500">Estamos processando as coordenadas de {filteredMissions.length} missões...</p>
              </div>
              <button className="px-8 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[10px] font-black uppercase tracking-widest rounded-xl hover:scale-105 transition-all">
                Calibrar GPS
              </button>
            </div>
          </div>

          {/* Mini Pins Mockados */}
          {filteredMissions.slice(0, 5).map((m, i) => (
            <div key={m.id} className="absolute hidden lg:block animate-pulse" style={{ top: `${20 + (i * 15)}%`, left: `${30 + (i * 10)}%` }}>
              <div className="h-4 w-4 bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.8)] border-2 border-white"></div>
            </div>
          ))}
        </div>
      )}

      {/* Paginação Real */}
      {!loading && !isCliente && (page > 1 || missions.length === PAGE_LIMIT) && (
        <div className="flex items-center justify-center gap-4 pt-8">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-6 py-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-xs font-black uppercase tracking-widest disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            Anterior
          </button>
          <span className="text-xs font-black uppercase tracking-widest text-zinc-500">
            Página {page}
          </span>
          <button
            type="button"
            disabled={missions.length < PAGE_LIMIT}
            onClick={() => setPage((p) => p + 1)}
            className="px-6 py-3 rounded-2xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-black uppercase tracking-widest disabled:opacity-40 hover:opacity-90 transition-opacity"
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}
