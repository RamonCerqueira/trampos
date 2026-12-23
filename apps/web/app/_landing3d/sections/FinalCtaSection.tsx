'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Briefcase } from 'lucide-react';

export function FinalCtaSection() {
  return (
    <section className="relative z-10 pt-24 pb-16 px-6">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.65 }}
          className="p-10 sm:p-16 rounded-[3rem] bg-[#101D30]/80 border border-[#16C784]/35 backdrop-blur-xl text-center space-y-8 shadow-2xl"
        >
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#54F5B0]">
            Missão Cumprida
          </p>

          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#F5F8FC] tracking-tight leading-tight">
            Sua próxima missão começa aqui.
          </h2>

          <p className="max-w-xl mx-auto text-sm sm:text-base text-[#8290A5]">
            Publique uma tarefa com pagamento protegido ou comece a aceitar oportunidades perto de
            você hoje mesmo.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/missoes/criar"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-[#16C784] text-[#091321] font-bold text-sm hover:bg-[#54F5B0] active:scale-[0.98] transition-all shadow-[0_20px_50px_-15px_rgba(22,199,132,0.5)]"
            >
              Encontrar um serviço
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/cadastro"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-white/[0.08] border border-white/15 text-[#F5F8FC] font-bold text-sm hover:bg-white/[0.15] hover:border-[#16C784]/50 active:scale-[0.98] transition-all"
            >
              <Briefcase className="h-4 w-4 text-[#16C784]" />
              Começar a trabalhar
            </Link>
          </div>
        </motion.div>

        <footer className="mt-16 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8290A5]">
          <p>© {new Date().getFullYear()} Missão Cumprida (Trampos). Todos os direitos reservados.</p>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-[#F5F8FC] transition-colors">
              Entrar
            </Link>
            <Link href="/cadastro" className="hover:text-[#F5F8FC] transition-colors">
              Criar conta
            </Link>
            <Link href="/missoes/criar" className="hover:text-[#F5F8FC] transition-colors">
              Publicar missão
            </Link>
          </div>
        </footer>
      </div>
    </section>
  );
}
