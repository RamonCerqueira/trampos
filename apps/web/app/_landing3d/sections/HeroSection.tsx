'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Briefcase, ChevronDown } from 'lucide-react';

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col justify-center pt-24 pb-16 px-6">
      <div className="max-w-7xl mx-auto w-full">
        {/* Tela limpa: apenas tipografia à esquerda, deixando a cidade 3D fotorrealista respirar */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl space-y-7"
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
            Conectamos quem precisa resolver com quem sabe fazer — com pagamento protegido e
            execução perto de você.
          </p>

          <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
            <Link
              href="/missoes/criar"
              className="group inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-[#16C784] text-[#091321] font-bold text-sm tracking-wide hover:bg-[#54F5B0] active:scale-[0.98] transition-all shadow-[0_20px_50px_-15px_rgba(22,199,132,0.55)]"
            >
              Encontrar um serviço
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/cadastro"
              className="inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-md text-[#F5F8FC] font-bold text-sm tracking-wide hover:bg-white/[0.14] hover:border-[#16C784]/50 active:scale-[0.98] transition-all"
            >
              <Briefcase className="h-4 w-4 text-[#16C784]" />
              Quero trabalhar
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Indicador discreto de scroll para convidar a explorar a narrativa */}
      <motion.a
        href="#storytelling"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.7 }}
        transition={{ delay: 1.1, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-[#8290A5] hover:text-[#54F5B0] transition-colors"
      >
        <span>Role para explorar</span>
        <ChevronDown className="h-4 w-4 animate-bounce text-[#16C784]" />
      </motion.a>
    </section>
  );
}
