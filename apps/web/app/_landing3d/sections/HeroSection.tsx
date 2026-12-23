'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from 'lucide-react';

interface FloatingCardItem {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
  delay: number;
}

const FLOATING_CARDS: FloatingCardItem[] = [
  {
    id: 'nova',
    label: 'Nova missão disponível',
    sublabel: 'Escopo e valor definidos',
    icon: Sparkles,
    delay: 0.1,
  },
  {
    id: 'executor',
    label: 'Executor encontrado',
    sublabel: 'Perfil verificado na região',
    icon: UserCheck,
    delay: 0.2,
  },
  {
    id: 'escrow',
    label: 'Pagamento protegido',
    sublabel: 'Saldo retido em Escrow',
    icon: ShieldCheck,
    delay: 0.3,
  },
  {
    id: 'concluida',
    label: 'Missão concluída',
    sublabel: 'Prova enviada • Repasse PIX',
    icon: CheckCircle2,
    delay: 0.4,
  },
];

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center pt-28 pb-20 px-6">
      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Copy principal */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 space-y-8"
        >
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.08] border border-[#16C784]/35 backdrop-blur-md text-[#54F5B0] text-xs font-semibold tracking-wide">
            <span className="h-2 w-2 rounded-full bg-[#16C784] animate-pulse" />
            Marketplace hiperlocal • Escrow &amp; PIX nativos
          </div>

          <h1 className="text-4xl sm:text-6xl xl:text-[4.25rem] font-black tracking-tight leading-[1.02] text-[#F5F8FC]">
            Grandes oportunidades começam com uma{' '}
            <span className="text-[#16C784]">missão</span>.
          </h1>

          <p className="max-w-xl text-base sm:text-lg text-[#8290A5] leading-relaxed">
            Conectamos quem precisa resolver com quem sabe fazer. Encontre serviços, conquiste
            oportunidades e faça acontecer perto de você.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <Link
              href="/missoes/criar"
              className="group inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-[#16C784] text-[#091321] font-bold text-sm tracking-wide hover:bg-[#54F5B0] active:scale-[0.98] transition-all shadow-[0_20px_50px_-15px_rgba(22,199,132,0.55)]"
            >
              Encontrar um serviço
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/cadastro"
              className="group inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-md text-[#F5F8FC] font-bold text-sm tracking-wide hover:bg-white/[0.14] hover:border-[#16C784]/50 active:scale-[0.98] transition-all"
            >
              <Briefcase className="h-4 w-4 text-[#16C784]" />
              Quero trabalhar
            </Link>
          </div>

          {/* Indicadores de segurança e proximidade (sem números inventados) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 max-w-xl">
            <div className="flex items-center gap-2.5 text-xs text-[#8290A5]">
              <ShieldCheck className="h-4 w-4 text-[#16C784] shrink-0" />
              <span>Saldo retido em Escrow</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[#8290A5]">
              <MapPin className="h-4 w-4 text-[#16C784] shrink-0" />
              <span>Conexão por proximidade</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[#8290A5]">
              <Wallet className="h-4 w-4 text-[#16C784] shrink-0" />
              <span>Liberação via PIX</span>
            </div>
          </div>
        </motion.div>

        {/* Cards flutuantes glassmorphism integrados à cena 3D */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
          {FLOATING_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.65, delay: card.delay, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3, borderColor: 'rgba(22, 199, 132, 0.45)' }}
                className="flex items-center gap-4 p-4 rounded-2xl bg-[#101D30]/75 border border-white/10 backdrop-blur-xl shadow-2xl"
              >
                <div className="h-11 w-11 rounded-xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#54F5B0] shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#F5F8FC] truncate">{card.label}</p>
                  <p className="text-xs text-[#8290A5] truncate">{card.sublabel}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
