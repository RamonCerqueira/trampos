import './globals.css';
import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';

const outfit = Outfit({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Trampos | Ganhe Dinheiro ou Poste Missões Locais 🎯',
  description: 'A plataforma definitiva para encontrar ajuda rápida ou fazer bicos perto de você. Pagamento seguro, geolocalização e executores verificados.',
  keywords: ['bicos', 'serviços locais', 'ganhar dinheiro', 'entregas', 'reparos', 'ajuda doméstica', 'geolocalização'],
};

import { ThemeProvider } from './_components/ThemeProvider';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${outfit.className} bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 antialiased transition-colors duration-300`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
