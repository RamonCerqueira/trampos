'use client';

import { motion } from 'framer-motion';
import { Camera, CheckCircle2, FilePlus2, Wallet } from 'lucide-react';

interface StepItem {
  number: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STEPS: StepItem[] = [
  {
    number: '01',
    title: 'Publique sua missão',
    description:
      'Informe categoria, endereço, prazo e o valor fixo da tarefa em um formulário objetivo.',
    icon: FilePlus2,
  },
  {
    number: '02',
    title: 'Reserve o pagamento',
    description:
      'O valor fica retido em Escrow na carteira da plataforma (com depósito PIX instantâneo se precisar completar o saldo).',
    icon: Wallet,
  },
  {
    number: '03',
    title: 'Execute e envie provas',
    description:
      'O executor aceita, alinha detalhes no chat em tempo real e envia foto, vídeo ou documento comprovando a entrega.',
    icon: Camera,
  },
  {
    number: '04',
    title: 'Receba após a conclusão',
    description:
      'Com a aprovação do cliente (ou auto-aprovação em 48h), o valor líquido é creditado para saque via PIX.',
    icon: CheckCircle2,
  },
];

export function HowItWorksSection() {
  return (
    <section id="como-funciona" className="relative z-10 py-24 px-6">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#16C784]">
            Fluxo ponta a ponta
          </p>
          <h2 className="text-3xl sm:text-5xl font-black text-[#F5F8FC] tracking-tight">
            Como funciona na prática
          </h2>
          <p className="text-[#8290A5] text-sm sm:text-base">
            Quatro etapas claras para substituir o combinado informal por segurança real.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                whileHover={{ y: -6 }}
                className="p-7 rounded-3xl bg-[#101D30]/80 border border-white/10 backdrop-blur-xl space-y-5 hover:border-[#16C784]/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="h-12 w-12 rounded-2xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#54F5B0]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-2xl font-black text-white/15">{step.number}</span>
                </div>
                <h3 className="text-lg font-bold text-[#F5F8FC]">{step.title}</h3>
                <p className="text-sm text-[#8290A5] leading-relaxed">{step.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
