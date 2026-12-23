'use client';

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
  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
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
        "flex flex-1 flex-col transition-all duration-500 ease-in-out pb-32 md:pb-6",
        isMobile ? "pl-0" : (collapsed ? "md:pl-[120px]" : "md:pl-[330px]")
      )}
    >
      <Cabecalho />
      
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-full lg:max-w-[1600px] mx-auto">
          {children}
        </div>
      </main>

      <Rodape />
    </div>
  );
}
