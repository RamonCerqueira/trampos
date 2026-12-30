'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  Download,
  CheckCircle2,
  ChevronDown,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ActiveSceneId } from '../types';

interface StorytellingSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  activeScene: ActiveSceneId;
}

const CHAPTERS: Array<{ id: ActiveSceneId; num: string; label: string }> = [
  { id: 'hero', num: '00', label: 'Início' },
  { id: 'conexao', num: '01', label: 'Conexão' },
  { id: 'oportunidade', num: '02', label: 'Missão' },
  { id: 'protecao', num: '03', label: 'Escrow' },
  { id: 'conclusao', num: '04', label: 'Concluída' },
];

export function StorytellingSection({ sectionRef, activeScene }: StorytellingSectionProps) {
  const current = activeScene === 'final' ? 'conclusao' : activeScene;

  return (
    <section ref={sectionRef} id="storytelling" className="relative z-10 h-[480vh]">
      {/* Palco fixo em tela cheia: a cidade 3D anima ao rolar e apenas 1 elemento limpo surge por vez */}
      <div className="sticky top-0 h-screen flex items-center px-6 pt-16">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-8">
          <div className="max-w-lg w-full">
            <AnimatePresence mode="wait">
              {current === 'hero' && (
                <motion.div
                  key="hero"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4 sm:space-y-6"
                >
                  <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-[#16C784]/30 backdrop-blur-md text-[#54F5B0] text-xs font-semibold tracking-wide">
                    <span className="h-2 w-2 rounded-full bg-[#16C784] animate-pulse" />
                    Escrow • Prova de Execução • PIX
                  </div>

                  <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.03] text-[#F5F8FC]">
                    Grandes oportunidades começam com uma{' '}
                    <span className="text-[#16C784]">missão</span>.
                  </h1>

                  <p className="text-base sm:text-lg text-[#9AA8BD] leading-relaxed">
                    Conectamos quem precisa resolver com quem sabe fazer — com pagamento protegido
                    e execução perto de você.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3.5 pt-1">
                    <Link
                      href="/missoes/criar"
                      className="group inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-[#16C784] text-[#091321] font-bold text-sm hover:bg-[#54F5B0] active:scale-[0.98] transition-all shadow-[0_20px_50px_-15px_rgba(22,199,132,0.55)]"
                    >
                      Encontrar um serviço
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Link>

                    <Link
                      href="/cadastro"
                      className="inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-md text-[#F5F8FC] font-bold text-sm hover:bg-white/[0.14] hover:border-[#16C784]/50 active:scale-[0.98] transition-all"
                    >
                      <Briefcase className="h-4 w-4 text-[#16C784]" />
                      Quero trabalhar
                    </Link>
                  </div>
                  <a
                    href="/assets/android/Trampos-1.0.0.apk"
                    download="Trampos-1.0.0.apk"
                    className="group flex w-full sm:w-fit items-center justify-center gap-3 rounded-2xl border border-[#16C784]/50 bg-[#091321]/90 px-5 py-3 text-sm font-bold text-[#54F5B0] transition-colors hover:bg-[#11372F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#54F5B0]"
                  >
                    <Download aria-hidden="true" className="size-5 shrink-0 transition-transform group-hover:translate-y-0.5" />
                    <span>Baixar app para Android</span>
                    <span className="border-l border-white/20 pl-3 text-xs text-slate-300">APK</span>
                  </a>
                </motion.div>
              )}

              {current === 'conexao' && (
                <motion.div
                  key="conexao"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="p-7 rounded-3xl bg-[#091321]/75 border border-white/10 backdrop-blur-xl space-y-3.5 shadow-2xl"
                >
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
                    <Sparkles className="h-3.5 w-3.5" />
                    01 • A Conexão
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#F5F8FC] leading-tight">
                    Existe alguém precisando exatamente do que você sabe fazer.
                  </h2>
                  <p className="text-sm text-[#9AA8BD] leading-relaxed">
                    A cada esquina da cidade, demandas reais se conectam instantaneamente a
                    agentes disponíveis por proximidade.
                  </p>
                </motion.div>
              )}

              {current === 'oportunidade' && (
                <motion.div
                  key="oportunidade"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="p-7 rounded-3xl bg-[#091321]/80 border border-[#16C784]/40 backdrop-blur-xl space-y-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
                      02 • Demonstração ilustrativa
                    </span>
                    <span className="text-xs font-semibold text-[#9AA8BD] flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#16C784]" />
                      1,8 km
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xl font-black text-[#F5F8FC]">
                        Pequeno reparo residencial
                      </p>
                      <p className="text-xs text-[#8290A5] mt-1">
                        Nova oportunidade próxima pronta para aceite.
                      </p>
                    </div>
                    <p className="text-2xl font-black text-[#16C784] shrink-0">R$ 120,00</p>
                  </div>
                </motion.div>
              )}

              {current === 'protecao' && (
                <motion.div
                  key="protecao"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="p-7 rounded-3xl bg-[#091321]/80 border border-[#16C784]/35 backdrop-blur-xl space-y-3.5 shadow-2xl"
                >
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    03 • Pagamento em Escrow
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#F5F8FC] leading-tight">
                    Seu pagamento protegido durante todo o processo.
                  </h2>
                  <p className="text-sm text-[#9AA8BD] leading-relaxed">
                    O valor é reservado na publicação e liberado após aprovação do cliente ou
                    auto-aprovação em 48h. Em caso de divergência, o saldo permanece protegido em
                    disputa para análise das provas.
                  </p>
                </motion.div>
              )}

              {current === 'conclusao' && (
                <motion.div
                  key="conclusao"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="p-7 rounded-3xl bg-[#091321]/80 border border-[#54F5B0]/40 backdrop-blur-xl space-y-3.5 shadow-2xl"
                >
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    04 • Missão Cumprida
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-black text-[#F5F8FC] leading-tight">
                    Trabalho realizado.{' '}
                    <span className="text-[#16C784]">Missão cumprida.</span>
                  </h2>
                  <p className="text-sm text-[#9AA8BD] leading-relaxed">
                    Prova confirmada, comissão aplicada com transparência e saldo líquido pronto
                    para saque via PIX.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Indicador lateral minimalista de progresso da jornada */}
          <div className="hidden lg:flex flex-col items-end gap-3.5 px-4 py-4 rounded-2xl bg-[#091321]/60 border border-white/10 backdrop-blur-md">
            {CHAPTERS.map((ch) => {
              const active = current === ch.id;
              return (
                <div key={ch.id} className="flex items-center gap-3">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-[0.2em] transition-colors ${
                      active ? 'text-[#54F5B0]' : 'text-white/30'
                    }`}
                  >
                    {ch.num} {ch.label}
                  </span>
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      active ? 'w-8 bg-[#16C784]' : 'w-2 bg-white/20'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Dica discreta de scroll visível apenas no início */}
        {current === 'hero' && (
          <div className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-[0.25em] text-[#8290A5] pointer-events-none">
            <span>Role para acompanhar a missão</span>
            <ChevronDown className="h-4 w-4 animate-bounce text-[#16C784]" />
          </div>
        )}
      </div>
    </section>
  );
}
