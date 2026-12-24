'use client';

import { Zap } from 'lucide-react';
import Image from 'next/image';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  tone?: 'auto' | 'light';
}

export function BrandLogo({ className, size = 'md', showText = true, tone = 'auto' }: BrandLogoProps) {
  const sizes = {
    sm: { img: 24, text: 'text-xl' },
    md: { img: 36, text: 'text-3xl' },
    lg: { img: 54, text: 'text-5xl' },
    xl: { img: 90, text: 'text-7xl' },
  };

  return (
    <div className={`flex items-center gap-4 ${className} group`}>
      <div className="relative">
        <div className="bg-zinc-900 rounded-2xl p-2 shadow-2xl shadow-emerald-500/10 transition-all duration-500 group-hover:scale-105 group-hover:shadow-emerald-500/20 flex items-center justify-center">
          <Image
            src="/assets/images/logo.png"
            alt="Trampos"
            width={sizes[size].img}
            height={sizes[size].img}
            className="relative z-10 transition-all duration-700"
            onError={(e) => {
              (e.target as any).style.display = 'none';
            }}
          />
          {/* Elegant Fallback - Stylized Spark/T */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Zap className="text-emerald-500 opacity-20 group-hover:opacity-40 transition-opacity" size={sizes[size].img * 0.8} strokeWidth={2.5} />
          </div>
        </div>
        <div className="absolute -inset-1 bg-gradient-to-tr from-emerald-500/20 to-transparent blur-lg opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl"></div>
      </div>

      {showText && (
        <span
          className={`${sizes[size].text} font-black ${
            tone === 'light' ? 'text-[#F5F8FC]' : 'text-zinc-900 dark:text-white'
          } tracking-tighter uppercase leading-none`}
        >
          Trampos<span className="text-[#16C784]">.</span>
        </span>
      )}
    </div>
  );
}
