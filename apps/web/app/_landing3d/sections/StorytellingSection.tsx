'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import type { ActiveSceneId } from '../types';

interface StorytellingSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  activeScene: ActiveSceneId;
}

const CHAPTERS: Array<{ id: ActiveSceneId; num: string; label: string }> = [
  { id: 'conexao', num: '01', label: 'Conexão' },
  { id: 'oportunidade', num: '02', label: 'Oportunidade' },
  { id: 'protecao', num: '03', label: 'Proteção' },
  { id: 'conclusao', num: '04', label: 'Conclusão' },
];

export function StorytellingSection({ sectionRef, activeScene }: StorytellingSectionProps) {
  const currentChapter =
    activeScene === 'hero' || activeScene === 'final' ? 'conexao' : activeScene;

  return (
    <section ref={sectionRef} id="storytelling" className="relative z-10 h-[360vh]">
      {/* Palco fixo limpo: apenas 1 card aparece por vez enquanto o 3D se transforma ao fundo */}
      <div className="sticky top-0 h-screen flex items-center px-6">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-8">
          <div className="max-w-md w-full">
            <AnimatePresence mode="wait">
              {currentChapter === 'conexao' && (
                <motion.div
                  key="conexao"
                  initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -20, filter: 'blur(6px)' }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="p-8 rounded-3xl bg-[#091321]/70 border border-white/10 backdrop-blur-xl space-y-4 shadow-2xl"
                >
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
                    <Sparkles className="h-3.5 w-3.5" />
                    01 • A Conexão
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#F5F8FC] leading-tight">
                    Existe alguém precisando exatamente do que você sabe fazer.
                  </h2>
                  <p className="text-sm text-[#9AA8BD] leading-relaxed">
                    Demandas reais surgem pela cidade e se conectam em tempo real a executores
                    disponíveis na região.
                  </p>
                </motion.div>
              )}

              {currentChapter === 'oportunidade' && (
                <motion.div
                  key="oportunidade"
                  initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -20, filter: 'blur(6px)' }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="p-8 rounded-3xl bg-[#091321]/75 border border-[#16C784]/40 backdrop-blur-xl space-y-5 shadow-2xl"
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
                        Encontre oportunidades próximas de você.
                      </p>
                    </div>
                    <p className="text-2xl font-black text-[#16C784] shrink-0">R$ 120,00</p>
                  </div>
                </motion.div>
              )}

              {currentChapter === 'protecao' && (
                <motion.div
                  key="protecao"
                  initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -20, filter: 'blur(6px)' }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="p-8 rounded-3xl bg-[#091321]/75 border border-[#16C784]/35 backdrop-blur-xl space-y-4 shadow-2xl"
                >
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    03 • A Proteção
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#F5F8FC] leading-tight">
                    Seu pagamento protegido durante todo o processo.
                  </h2>
                  <p className="text-sm text-[#9AA8BD] leading-relaxed">
                    O valor é retido em Escrow na criação e só é liberado após aprovação do cliente
                    ou auto-aprovação em 48h. Havendo disputa, o saldo permanece protegido para
                    mediação com base nas provas enviadas.
                  </p>
                </motion.div>
              )}

              {currentChapter === 'conclusao' && (
                <motion.div
                  key="conclusao"
                  initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -20, filter: 'blur(6px)' }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="p-8 rounded-3xl bg-[#091321]/75 border border-[#54F5B0]/40 backdrop-blur-xl space-y-4 shadow-2xl"
                >
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    04 • A Conclusão
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-black text-[#F5F8FC] leading-tight">
                    Trabalho realizado.{' '}
                    <span className="text-[#16C784]">Missão cumprida.</span>
                  </h2>
                  <p className="text-sm text-[#9AA8BD] leading-relaxed">
                    Entrega validada, comissão aplicada com transparência e saldo líquido pronto
                    para saque via PIX.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Indicador lateral minimalista de capítulos */}
          <div className="hidden lg:flex flex-col items-end gap-4">
            {CHAPTERS.map((ch) => {
              const active = currentChapter === ch.id;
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
                    className={`h-2 rounded-full transition-all duration-300 ${
                      active ? 'w-8 bg-[#16C784]' : 'w-2 bg-white/20'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
