import Link from 'next/link';

export function Rodape() {
  return (
    <footer className="w-full border-t border-slate-200/70 dark:border-white/[0.06] bg-white/60 dark:bg-[#091321]/80 py-5 px-6 md:px-8">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-[#8290A5]">
          © {new Date().getFullYear()} Trampos • Missão Cumprida. Todos os direitos reservados.
        </p>
        <nav className="flex gap-5">
          <Link href="/#faq" className="text-xs text-slate-500 dark:text-[#8290A5] hover:text-[#16C784] transition-colors">
            Ajuda
          </Link>
          <Link href="/#seguranca" className="text-xs text-slate-500 dark:text-[#8290A5] hover:text-[#16C784] transition-colors">
            Segurança Escrow
          </Link>
          <Link href="/configuracoes" className="text-xs text-slate-500 dark:text-[#8290A5] hover:text-[#16C784] transition-colors">
            Privacidade
          </Link>
        </nav>
      </div>
    </footer>
  );
}
