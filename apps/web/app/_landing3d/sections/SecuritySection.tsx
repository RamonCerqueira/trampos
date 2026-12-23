'use client';

import { motion } from 'framer-motion';
import { Camera, Lock, Scale, Zap } from 'lucide-react';

const PILLARS = [
  {
    icon: Lock,
    title: 'Escrow Obrigatório',
    desc: 'O cliente deposita antes da execução. O valor fica retido pela plataforma e só muda de mãos conforme as regras do ciclo da missão.',
  },
  {
    icon: Zap,
    title: 'PIX Integrado',
    desc: 'Depósitos e saques via PIX com validação criptográfica de webhooks e idempotência para evitar duplicidade de lançamentos.',
  },
  {
    icon: Camera,
    title: 'Provas em Storage Privado',
    desc: 'Fotos, vídeos e documentos de comprovação e KYC ficam fora de pastas públicas, acessíveis apenas aos envolvidos e à moderação.',
  },
  {
    icon: Scale,
    title: 'Mediação e Auto-Aprovação',
    desc: 'Se houver desacordo, a disputa congela o saldo para análise das provas. Sem contestação em 48h após a entrega, o repasse ocorre automaticamente.',
  },
];

export function SecuritySection() {
  return (
    <section id="seguranca" className="relative z-10 py-24 px-6">
      <div className="max-w-7xl mx-auto p-8 sm:p-14 rounded-[2.5rem] bg-[#101D30]/85 border border-[#16C784]/25 backdrop-blur-xl space-y-12 shadow-2xl">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#54F5B0]">
            Arquitetura Fintech
          </p>
          <h2 className="text-3xl sm:text-5xl font-black text-[#F5F8FC] tracking-tight">
            Segurança financeira projetada para os dois lados
          </h2>
          <p className="text-sm sm:text-base text-[#8290A5] leading-relaxed">
            Cada transação segue regras auditáveis de retenção, comprovação e mediação — reduzindo
            o risco de calote e de entregas sem evidência.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="p-6 rounded-2xl bg-[#091321]/75 border border-white/10 flex gap-4 items-start"
              >
                <div className="h-11 w-11 rounded-xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#16C784] shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-[#F5F8FC]">{item.title}</h3>
                  <p className="text-sm text-[#8290A5] leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
