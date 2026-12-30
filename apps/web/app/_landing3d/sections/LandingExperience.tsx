'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BrandLogo } from '../../_components/BrandLogo';
import { useDeviceTier } from '../hooks/useDeviceTier';
import { ScrollVideoCanvas } from '../scene/ScrollVideoCanvas';
import type { ActiveSceneId, ScrollExperienceState } from '../types';
import { StorytellingSection } from './StorytellingSection';
import { HowItWorksSection } from './HowItWorksSection';
import { SecuritySection } from './SecuritySection';
import { AudienceSection } from './AudienceSection';
import { CategoriesSection } from './CategoriesSection';
import { EliteSection } from './EliteSection';
import { FaqSection } from './FaqSection';
import { FinalCtaSection } from './FinalCtaSection';

gsap.registerPlugin(ScrollTrigger);

export function LandingExperience() {
  const { tier, reducedMotion } = useDeviceTier();
  const [activeScene, setActiveScene] = useState<ActiveSceneId>('hero');
  const storySectionRef = useRef<HTMLElement | null>(null);

  const scrollRef = useRef<ScrollExperienceState>({
    progress: 0,
    storyProgress: 0,
    activeScene: 'hero',
    pointerX: 0,
    pointerY: 0,
  });

  // Lenis + GSAP ScrollTrigger sincronizando o Scrubbing dos 140 frames com os capítulos
  useEffect(() => {
    let lenis: Lenis | null = null;
    let rafId = 0;

    if (!reducedMotion && tier === 'desktop') {
      lenis = new Lenis({
        duration: 1.15,
        smoothWheel: true,
      });

      lenis.on('scroll', () => {
        ScrollTrigger.update();
      });

      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    const globalTrigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        scrollRef.current.progress = self.progress;
      },
    });

    const storyTrigger = storySectionRef.current
      ? ScrollTrigger.create({
          trigger: storySectionRef.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            const p = self.progress;
            scrollRef.current.storyProgress = p;

            // Sincronizado com os momentos exatos de city_hero.mp4 (0..10s):
            // 0.00-0.18: Hero + Executor começa a andar
            // 0.18-0.42: Chega no Pin #1 + pulso esmeralda na cidade (Conexão)
            // 0.42-0.70: Pin #2 sobe no prédio da esquina + caminha até lá (Oportunidade)
            // 0.70-0.86: Entrega + proteção Escrow (Proteção)
            // 0.86-1.00: Explosão de partículas verdes na cidade (Missão Cumprida)
            let next: ActiveSceneId = 'hero';
            if (p >= 0.85) next = 'conclusao';
            else if (p >= 0.68) next = 'protecao';
            else if (p >= 0.40) next = 'oportunidade';
            else if (p >= 0.16) next = 'conexao';

            if (scrollRef.current.activeScene !== next) {
              scrollRef.current.activeScene = next;
              setActiveScene(next);
            }
          },
        })
      : null;

    return () => {
      globalTrigger.kill();
      storyTrigger?.kill();
      if (rafId) cancelAnimationFrame(rafId);
      lenis?.destroy();
    };
  }, [reducedMotion, tier]);

  return (
    <div className="relative min-h-screen bg-[#091321] text-[#F5F8FC] overflow-x-hidden selection:bg-[#16C784] selection:text-[#091321]">
      {/* Motor Cinematográfico: 140 frames WebP desenhados em <canvas> sincronizados ao scroll */}
      <ScrollVideoCanvas scrollRef={scrollRef} />

      {/* Header fixo minimalista */}
      <header className="fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-[#091321]/70 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-bold uppercase tracking-widest text-[#8290A5]">
            <a href="#storytelling" className="hover:text-[#F5F8FC] transition-colors">
              Experiência
            </a>
            <a href="#como-funciona" className="hover:text-[#F5F8FC] transition-colors">
              Como Funciona
            </a>
            <a href="#seguranca" className="hover:text-[#F5F8FC] transition-colors">
              Segurança
            </a>
            <a href="#categorias" className="hover:text-[#F5F8FC] transition-colors">
              Categorias
            </a>
            <a href="/empresas" className="text-[#54F5B0]">Empresas</a><a href="#elite" className="hover:text-[#54F5B0] transition-colors">
              Elite 5%
            </a>
            <a href="/ajuda" className="hover:text-[#F5F8FC] transition-colors">
              Ajuda
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-[#F5F8FC] hover:bg-white/10 transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#16C784] text-[#091321] hover:bg-[#54F5B0] transition-colors shadow-lg shadow-[#16C784]/25"
            >
              Criar Conta
            </Link>
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="relative z-10">
        {/* Pista Cinematográfica Integrada (Hero + Cenas 01 → 04 sincronizadas com os 140 frames) */}
        <StorytellingSection sectionRef={storySectionRef} activeScene={activeScene} />

        {/* Seções editoriais limpas abaixo da experiência cinematográfica */}
        <div className="relative bg-gradient-to-b from-[#091321]/85 via-[#091321] to-[#091321]">
          <section className="mx-auto max-w-5xl p-6 py-16 text-white"><h2 className="text-3xl font-black">Trampos Empresas</h2><p className="my-4">Organize as folgas da equipe, publique turnos e encontre profissionais da sua região. Para cadastrar sua empresa, entre como contratante.</p><div className="flex flex-wrap gap-5 font-bold text-[#54F5B0]"><a href="/missoes/criar">Preciso de um serviço</a><a href="/empresas">Quero trabalhar</a><a href="/empresas">Sou uma empresa →</a></div></section><HowItWorksSection />
          <SecuritySection />
          <AudienceSection />
          <CategoriesSection />
          <EliteSection />
          <FaqSection />
          <FinalCtaSection />
        </div>
      </main>
    </div>
  );
}
