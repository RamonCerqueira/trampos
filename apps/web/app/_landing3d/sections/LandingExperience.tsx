'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BrandLogo } from '../../_components/BrandLogo';
import { useDeviceTier } from '../hooks/useDeviceTier';
import { MobileBackdrop } from '../scene/MobileBackdrop';
import type { ActiveSceneId, ScrollExperienceState } from '../types';
import { HeroSection } from './HeroSection';
import { StorytellingSection } from './StorytellingSection';
import { HowItWorksSection } from './HowItWorksSection';
import { SecuritySection } from './SecuritySection';
import { AudienceSection } from './AudienceSection';
import { CategoriesSection } from './CategoriesSection';
import { EliteSection } from './EliteSection';
import { FaqSection } from './FaqSection';
import { FinalCtaSection } from './FinalCtaSection';

const ExperienceCanvas = dynamic(() => import('../scene/ExperienceCanvas'), {
  ssr: false,
  loading: () => <MobileBackdrop />,
});

gsap.registerPlugin(ScrollTrigger);

export function LandingExperience() {
  const { tier, reducedMotion, ready } = useDeviceTier();
  const [activeScene, setActiveScene] = useState<ActiveSceneId>('hero');
  const storySectionRef = useRef<HTMLElement | null>(null);
  const cursorHaloRef = useRef<HTMLDivElement | null>(null);

  const scrollRef = useRef<ScrollExperienceState>({
    progress: 0,
    storyProgress: 0,
    activeScene: 'hero',
    pointerX: 0,
    pointerY: 0,
  });

  // Rastreamento suave do ponteiro (desktop/tablet)
  useEffect(() => {
    if (tier !== 'desktop' && tier !== 'tablet') return;

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      scrollRef.current.pointerX = nx;
      scrollRef.current.pointerY = ny;

      if (cursorHaloRef.current) {
        cursorHaloRef.current.style.transform = `translate3d(${e.clientX - 180}px, ${e.clientY - 180}px, 0)`;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [tier]);

  // Lenis + GSAP ScrollTrigger sincronizados com as cenas 3D
  useEffect(() => {
    let lenis: Lenis | null = null;
    let rafId = 0;

    if (!reducedMotion && tier === 'desktop') {
      lenis = new Lenis({
        duration: 1.1,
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
        if (self.progress > 0.82 && scrollRef.current.activeScene !== 'final') {
          scrollRef.current.activeScene = 'final';
          setActiveScene('final');
        }
      },
    });

    const storyTrigger = storySectionRef.current
      ? ScrollTrigger.create({
          trigger: storySectionRef.current,
          start: 'top center',
          end: 'bottom center',
          onUpdate: (self) => {
            const p = self.progress;
            scrollRef.current.storyProgress = p;

            let next: ActiveSceneId = 'hero';
            if (p > 0.74) next = 'conclusao';
            else if (p > 0.45) next = 'protecao';
            else if (p > 0.2) next = 'oportunidade';
            else if (p > 0.02) next = 'conexao';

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

  const showWebGL = ready && tier !== 'fallback';

  return (
    <div className="relative min-h-screen bg-[#091321] text-[#F5F8FC] overflow-x-hidden selection:bg-[#16C784] selection:text-[#091321]">
      {/* Fundo 3D fotorrealista (Nano Banana) + partículas WebGL sutis */}
      {showWebGL ? (
        <ExperienceCanvas
          tier={tier}
          scrollRef={scrollRef}
          activeScene={activeScene}
          hasCompletionImage
        />
      ) : (
        <ExperienceCanvas
          tier="fallback"
          scrollRef={scrollRef}
          activeScene={activeScene}
          hasCompletionImage
        />
      )}

      {/* Halo contextual sutil seguindo o ponteiro sem substituir o cursor nativo */}
      {tier === 'desktop' && (
        <div
          ref={cursorHaloRef}
          aria-hidden="true"
          className="fixed top-0 left-0 w-[360px] h-[360px] rounded-full pointer-events-none z-[1] opacity-25 blur-[90px] transition-opacity duration-500"
          style={{
            background: 'radial-gradient(circle, rgba(22,199,132,0.55) 0%, transparent 70%)',
          }}
        />
      )}

      {/* Header fixo glassmorphism */}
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
            <a href="#elite" className="hover:text-[#54F5B0] transition-colors">
              Elite 5%
            </a>
            <a href="#faq" className="hover:text-[#F5F8FC] transition-colors">
              FAQ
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

      {/* Conteúdo limpo sobreposto ao palco 3D */}
      <main className="relative z-10">
        <HeroSection />
        <StorytellingSection sectionRef={storySectionRef} activeScene={activeScene} />
        <div className="bg-gradient-to-b from-transparent via-[#091321]/95 to-[#091321]/95">
          <HowItWorksSection />
          <SecuritySection />
          <AudienceSection />
          <CategoriesSection />
          <EliteSection />
          <FaqSection />
        </div>
        <FinalCtaSection />
      </main>
    </div>
  );
}
