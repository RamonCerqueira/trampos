'use client';

import { Camera, Image as ImageIcon, Plus } from 'lucide-react';

interface PortfolioGalleryProps {
  images: string[];
  isEditing: boolean;
}

export function PortfolioGallery({ images, isEditing }: PortfolioGalleryProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ImageIcon className="h-6 w-6 text-emerald-500" />
          <h3 className="font-black text-zinc-900 dark:text-zinc-100 text-2xl tracking-tight uppercase">Portfólio de Trampos</h3>
        </div>
        {isEditing && (
          <button className="flex items-center gap-2 text-[10px] font-black text-emerald-500 uppercase tracking-widest hover:underline">
            Adicionar Foto
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {images.length > 0 ? images.map((img, i) => (
          <div key={i} className="group relative aspect-square rounded-[2rem] overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-800 shadow-sm hover:shadow-xl transition-all">
             <img src={img} alt={`Portfolio ${i}`} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
             <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Plus className="h-8 w-8 text-white scale-50 group-hover:scale-100 transition-transform duration-500" />
             </div>
          </div>
        )) : (
          [...Array(4)].map((_, i) => (
            <div key={i} className="aspect-square rounded-[2rem] border-2 border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center text-zinc-300 dark:text-zinc-700 space-y-2 group hover:border-emerald-500/50 transition-all cursor-pointer">
               <ImageIcon className="h-10 w-10 group-hover:text-emerald-500 transition-colors" />
               <p className="text-[10px] font-black uppercase tracking-widest">Vazio</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
