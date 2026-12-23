'use client';

import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Radar,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ActiveSceneId } from '../types';

interface StorytellingSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  activeScene: ActiveSceneId;
}

export function StorytellingSection({ sectionRef, activeScene }: StorytellingSectionProps) {
  return (
    <section ref={sectionRef} id="storytelling" className="relative z-10 px-6">
      <div className="max-w-7xl mx-auto space-y-24 py-24">
        {/* CENA 01 — A CONEXÃO */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.65 }}
          className="min-h-[60vh] flex items-center"
        >
          <div className="max-w-xl p-8 sm:p-10 rounded-3xl bg-[#101D30]/75 border border-white/10 backdrop-blur-xl space-y-5 shadow-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
              <Radar className="h-4 w-4" />
              Cena 01 — A Conexão
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#F5F8FC] leading-tight">
              Existe alguém precisando exatamente do que você sabe fazer.
            </h2>
            <p className="text-sm sm:text-base text-[#8290A5] leading-relaxed">
              Todos os dias, demandas reais surgem a poucos quilômetros de você. A plataforma
              organiza essa procura por categoria, valor e proximidade geográfica para conectar
              quem precisa a quem pode executar com rapidez.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#16C784]">
              <span
                className={`h-2 w-2 rounded-full ${
                  activeScene === 'conexao' ? 'bg-[#54F5B0] animate-ping' : 'bg-[#16C784]'
                }`}
              />
              Radar hiperlocal em tempo real
            </div>
          </div>
        </motion.div>

        {/* CENA 02 — A OPORTUNIDADE */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.65 }}
          className="min-h-[60vh] flex items-center justify-end"
        >
          <div className="max-w-xl w-full p-8 sm:p-10 rounded-3xl bg-[#101D30]/80 border border-white/10 backdrop-blur-xl space-y-6 shadow-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
              <MapPin className="h-4 w-4" />
              Cena 02 — A Oportunidade
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#F5F8FC] leading-tight">
              Encontre oportunidades próximas de você.
            </h2>

            {/* Card ilustrativo claramente identificado como demonstração */}
            <div className="p-5 rounded-2xl bg-[#091321]/85 border border-[#16C784]/40 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#16C784]/15 text-[#54F5B0] text-[10px] font-bold uppercase tracking-widest">
                  Demonstração ilustrativa
                </span>
                <span className="text-xs font-semibold text-[#8290A5] flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#16C784]" />
                  1,8 km de distância
                </span>
              </div>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-lg font-bold text-[#F5F8FC]">Pequeno reparo residencial</p>
                  <p className="text-xs text-[#8290A5]">
                    Exemplo de card de missão exibido no feed do executor
                  </p>
                </div>
                <p className="text-2xl font-black text-[#16C784] shrink-0">R$ 120,00</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* CENA 03 — A PROTEÇÃO */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.65 }}
          className="min-h-[65vh] flex items-center"
        >
          <div className="max-w-xl p-8 sm:p-10 rounded-3xl bg-[#101D30]/80 border border-[#16C784]/25 backdrop-blur-xl space-y-6 shadow-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
              <ShieldCheck className="h-4 w-4" />
              Cena 03 — A Proteção
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#F5F8FC] leading-tight">
              Seu pagamento protegido durante todo o processo.
            </h2>
            <p className="text-sm text-[#8290A5] leading-relaxed">
              O saldo é reservado em Escrow na criação da missão e só é liberado após a aprovação
              do cliente ou auto-aprovação em 48 horas sem contestação. Havendo divergência, o
              valor permanece retido em disputa para mediação com base nas provas enviadas.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { icon: Lock, text: 'Valor reservado em Escrow' },
                { icon: Clock, text: 'Serviço em execução rastreada' },
                { icon: Camera, text: 'Comprovação de entrega' },
                { icon: CheckCircle2, text: 'Liberação após aprovação' },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.text}
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.06] border border-white/10"
                  >
                    <Icon className="h-4 w-4 text-[#16C784] shrink-0" />
                    <span className="text-xs font-semibold text-[#F5F8FC]">{step.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* CENA 04 — A CONCLUSÃO */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.65 }}
          className="min-h-[60vh] flex items-center justify-end"
        >
          <div className="max-w-xl p-8 sm:p-10 rounded-3xl bg-[#101D30]/80 border border-[#54F5B0]/30 backdrop-blur-xl space-y-5 shadow-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#54F5B0]">
              <Sparkles className="h-4 w-4" />
              Cena 04 — A Conclusão
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-[#F5F8FC] leading-tight">
              Trabalho realizado.{' '}
              <span className="text-[#16C784]">Missão cumprida.</span>
            </h2>
            <p className="text-sm sm:text-base text-[#8290A5] leading-relaxed">
              Com a entrega confirmada, o saldo líquido cai diretamente na carteira digital do
              executor pronto para saque via PIX, e ambas as partes constroem reputação verificável
              na plataforma.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
