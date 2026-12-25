'use client';

import { usePathname } from 'next/navigation';
import { Sidebar } from '../_components/Sidebar';
import { Cabecalho } from '../_components/Cabecalho';
import { Rodape } from '../_components/Rodape';
import { clsx } from 'clsx';
import { SidebarProvider, useSidebar } from '../_context/SidebarContext';
import { MobileNav } from '../_components/MobileNav';

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname=usePathname();
  if (/^\/perfil\/[a-f\d-]{36}$/i.test(pathname)) return <>{children}</>;
  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-[#F5F8FC] dark:bg-[#091321] text-[#091321] dark:text-[#F5F8FC]">
        {/* Sidebar - Desktop */}
        <Sidebar />

        {/* Main Content Area */}
        <PortalContent>
          {children}
        </PortalContent>

        {/* Mobile Navigation */}
        <MobileNav />
      </div>
    </SidebarProvider>
  );
}

function PortalContent({ children }: { children: React.ReactNode }) {
  const { collapsed, isMobile } = useSidebar();

  return (
    <div
      className={clsx(
        "flex flex-1 flex-col transition-all duration-300 ease-out pb-28 md:pb-6 min-w-0",
        isMobile ? "pl-0" : (collapsed ? "md:pl-[108px]" : "md:pl-[288px]")
      )}
    >
      <Cabecalho />

      <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className="max-w-full lg:max-w-[1440px] mx-auto">
          {children}
        </div>
      </main>

      <Rodape />
    </div>
  );
}
