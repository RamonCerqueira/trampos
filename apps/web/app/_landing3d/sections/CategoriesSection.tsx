'use client';

import { motion } from 'framer-motion';
import {
  Hammer,
  Laptop,
  Package,
  ShoppingBag,
  Sparkles,
  Wrench,
  Layers,
} from 'lucide-react';

interface CategoryCard {
  name: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: CategoryCard[] = [
  {
    name: 'Entregas',
    desc: 'Retirada e envio rápido de documentos, encomendas e itens locais.',
    icon: Package,
  },
  {
    name: 'Pequenos reparos',
    desc: 'Ajustes residenciais, elétrica básica, hidráulica leve e manutenção.',
    icon: Wrench,
  },
  {
    name: 'Montagem',
    desc: 'Montagem de móveis, suportes, prateleiras e equipamentos.',
    icon: Hammer,
  },
  {
    name: 'Limpeza',
    desc: 'Limpeza pontual, pós-evento, organização de ambientes e áreas externas.',
    icon: Sparkles,
  },
  {
    name: 'Compras',
    desc: 'Mercado, farmácia e compras rápidas sob demanda na sua região.',
    icon: ShoppingBag,
  },
  {
    name: 'Tecnologia',
    desc: 'Configuração de Wi-Fi, formatação, instalação de softwares e suporte.',
    icon: Laptop,
  },
  {
    name: 'Serviços gerais',
    desc: 'Apoio pontual em mudanças leves, eventos, jardinagem e tarefas do dia.',
    icon: Layers,
  },
];

export function CategoriesSection() {
  return (
    <section id="categorias" className="relative z-10 py-24 px-6">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#16C784]">
            Categorias de serviços
          </p>
          <h2 className="text-3xl sm:text-5xl font-black text-[#F5F8FC] tracking-tight">
            Uma cidade inteira de tarefas em um só lugar
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORIES.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <motion.div
                key={cat.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
                whileHover={{ y: -6, borderColor: 'rgba(22, 199, 132, 0.45)' }}
                className="group p-6 rounded-3xl bg-[#101D30]/80 border border-white/10 backdrop-blur-xl space-y-4 transition-all"
              >
                <div className="h-12 w-12 rounded-2xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center text-[#54F5B0] group-hover:scale-110 transition-transform">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#F5F8FC]">{cat.name}</h3>
                <p className="text-xs text-[#8290A5] leading-relaxed">{cat.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
