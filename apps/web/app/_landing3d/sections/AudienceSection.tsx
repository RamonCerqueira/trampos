'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Shield, TrendingUp } from 'lucide-react';

const CLIENT_BENEFITS = [
  'Publique tarefas em minutos com valor fixo e escopo claro.',
  'Acompanhe cada status e converse no chat integrado em tempo real.',
  'Receba comprovação antes de liberar o pagamento em Escrow.',
  'Destaque missões urgentes no topo do feed quando tiver pressa.',
];

const EXECUTOR_BENEFITS = [
  'Encontre missões filtradas por categoria, urgência e proximidade.',
  'Trabalhe com a tranquilidade de que o saldo já foi reservado.',
  'Construa reputação verificável com avaliações reais de clientes.',
  'Desbloqueie taxa reduzida de 5% e saques ilimitados via KYC.',
];

export function AudienceSection() {
  return (
    <section className="relative z-10 py-24 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Seção 4 — Para quem contrata */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="p-8 sm:p-10 rounded-3xl bg-[#101D30]/80 border border-white/10 backdrop-blur-xl flex flex-col justify-between gap-8"
        >
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.08] text-[#F5F8FC] text-xs font-bold">
              <Shield className="h-3.5 w-3.5 text-[#16C784]" />
              Para quem contrata
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-[#F5F8FC]">
              Resolva demandas do dia a dia sem improviso
            </h3>
            <ul className="space-y-3">
              {CLIENT_BENEFITS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#8290A5]">
                  <CheckCircle2 className="h-4 w-4 text-[#16C784] mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/missoes/criar"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#54F5B0] hover:gap-3 transition-all"
          >
            Publicar primeira missão <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        {/* Seção 5 — Para quem executa */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-[#101D30]/90 to-[#0B2A24]/80 border border-[#16C784]/35 backdrop-blur-xl flex flex-col justify-between gap-8"
        >
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#16C784]/15 text-[#54F5B0] text-xs font-bold">
              <TrendingUp className="h-3.5 w-3.5" />
              Para quem executa
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-[#F5F8FC]">
              Transforme tempo e habilidade em renda organizada
            </h3>
            <ul className="space-y-3">
              {EXECUTOR_BENEFITS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#CBD5E1]">
                  <CheckCircle2 className="h-4 w-4 text-[#54F5B0] mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/cadastro"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#54F5B0] hover:gap-3 transition-all"
          >
            Criar conta de executor <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
