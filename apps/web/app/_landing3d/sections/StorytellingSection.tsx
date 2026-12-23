'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import type { ActiveSceneId } from '../types';

interface StorytellingSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  activeScene: ActiveSceneId;
}

export function StorytellingSection({ sectionRef }: StorytellingSectionProps) {
  return (
    <section ref={sectionRef} id="storytelling" className="relative z-10 px-6">
      <div className="max-w-7xl mx-auto">
        {/* CENA 01 — A CONEXÃO (1 card limpo surge na rolagem) */}
        <div className="min-h-[85vh] flex items-center">
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.45 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md p-7 rounded-3xl bg-[#091321]/70 border border-white/10 backdrop-blur-xl space-y-4 shadow-2xl"
          >
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
              <Sparkles className="h-3.5 w-3.5" />
              01 • Nova missão disponível
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#F5F8FC] leading-tight">
              Existe alguém precisando exatamente do que você sabe fazer.
            </h2>
            <p className="text-sm text-[#9AA8BD] leading-relaxed">
              Demandas reais aparecem por proximidade na sua cidade, prontas para aceite rápido.
            </p>
          </motion.div>
        </div>

        {/* CENA 02 — A OPORTUNIDADE (Zoom no executor + 1 card de missão) */}
        <div className="min-h-[85vh] flex items-center justify-end">
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.45 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md w-full p-7 rounded-3xl bg-[#091321]/75 border border-[#16C784]/35 backdrop-blur-xl space-y-5 shadow-2xl"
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
                <p className="text-xl font-black text-[#F5F8FC]">Pequeno reparo residencial</p>
                <p className="text-xs text-[#8290A5] mt-1">
                  Encontre oportunidades próximas de você.
                </p>
              </div>
              <p className="text-2xl font-black text-[#16C784] shrink-0">R$ 120,00</p>
            </div>
          </motion.div>
        </div>

        {/* CENA 03 — A PROTEÇÃO (Crossfade para o Escudo de Vidro Esmeralda 3D) */}
        <div className="min-h-[90vh] flex items-center">
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.45 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md p-7 rounded-3xl bg-[#091321]/75 border border-[#16C784]/30 backdrop-blur-xl space-y-4 shadow-2xl"
          >
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
              <ShieldCheck className="h-3.5 w-3.5" />
              03 • Pagamento protegido
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#F5F8FC] leading-tight">
              Seu pagamento protegido durante todo o processo.
            </h2>
            <p className="text-sm text-[#9AA8BD] leading-relaxed">
              O valor fica retido em Escrow na plataforma e só é liberado após aprovação do cliente
              ou auto-aprovação em 48h. Em caso de divergência, o saldo permanece em disputa para
              mediação com base nas provas enviadas.
            </p>
          </motion.div>
        </div>

        {/* CENA 04 — A CONCLUSÃO (Crossfade para o Emblema de Confirmação 3D) */}
        <div className="min-h-[85vh] flex items-center justify-end">
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.45 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md p-7 rounded-3xl bg-[#091321]/75 border border-[#54F5B0]/35 backdrop-blur-xl space-y-4 shadow-2xl"
          >
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              04 • Missão concluída
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-[#F5F8FC] leading-tight">
              Trabalho realizado.{' '}
              <span className="text-[#16C784]">Missão cumprida.</span>
            </h2>
            <p className="text-sm text-[#9AA8BD] leading-relaxed">
              Prova confirmada, saldo liberado na carteira e saque pronto via PIX.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
