'use client';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Símbolo 3D oficial Trampos (Missão Cumprida):
 * Pin de mapa em vidro esmeralda com monograma "T" em fita luminosa.
 */
export function BrandMark({ size = 36, className = '' }: BrandMarkProps) {
  return (
    <img
      src="/assets/images/logo-mark.png"
      alt="Trampos"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain select-none pointer-events-none ${className}`}
      draggable={false}
    />
  );
}

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  tone?: 'auto' | 'light';
}

export function BrandLogo({
  className = '',
  size = 'md',
  showText = true,
  tone = 'auto',
}: BrandLogoProps) {
  const sizes = {
    sm: { icon: 28, gap: 'gap-2', text: 'text-xl' },
    md: { icon: 40, gap: 'gap-2.5', text: 'text-3xl' },
    lg: { icon: 56, gap: 'gap-3.5', text: 'text-5xl' },
    xl: { icon: 88, gap: 'gap-4', text: 'text-7xl' },
  };

  return (
    <div className={`inline-flex items-center ${sizes[size].gap} ${className} group select-none`}>
      <BrandMark
        size={sizes[size].icon}
        className="transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-0.5 drop-shadow-[0_4px_14px_rgba(22,199,132,0.3)]"
      />
      {showText && (
        <span
          className={`${sizes[size].text} font-black ${
            tone === 'light' ? 'text-[#F5F8FC]' : 'text-slate-900 dark:text-[#F5F8FC]'
          } tracking-tighter uppercase leading-none`}
        >
          Trampos<span className="text-[#16C784]">.</span>
        </span>
      )}
    </div>
  );
}
