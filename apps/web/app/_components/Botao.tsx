import { ComponentProps } from 'react';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

type Props = ComponentProps<'button'> & {
  variante?: 'primario' | 'secundario' | 'perigo' | 'esmeralda' | 'glass';
  loading?: boolean;
};

export function Botao({ variante = 'primario', loading, className = '', children, ...props }: Props) {
  const base =
    'inline-flex items-center justify-center rounded-2xl text-[10px] font-black uppercase tracking-[0.25em] transition-all duration-300 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none group relative overflow-hidden';
  
  const variantes = {
    primario: 'bg-zinc-900 text-white hover:bg-black shadow-2xl shadow-black/10 border border-white/5',
    secundario: 'bg-white text-zinc-950 hover:bg-zinc-50 shadow-xl shadow-white/5 border border-zinc-100',
    esmeralda: 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400 shadow-xl shadow-emerald-500/20 border border-emerald-400/20',
    perigo: 'bg-red-500 text-white hover:bg-red-600 shadow-xl shadow-red-500/10 border border-red-400/20',
    glass: 'bg-white/5 backdrop-blur-md text-white hover:bg-white/10 border border-white/10 shadow-2xl',
  };

  return (
    <button 
      className={clsx(base, variantes[variante], className)} 
      disabled={loading || props.disabled}
      {...props}
    >
      {/* Subtle shine effect on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
      
      <span className={clsx("relative z-10 flex items-center justify-center gap-2", loading && "opacity-0")}>
        {children}
      </span>

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      )}
    </button>
  );
}
