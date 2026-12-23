import Link from 'next/link';
import {
  ShieldCheck,
  Zap,
  Camera,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Wallet,
  Scale,
  Award,
  Clock,
} from 'lucide-react';
import { BrandLogo } from './_components/BrandLogo';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col">
      {/* Header Público */}
      <header className="sticky top-0 z-50 border-b border-zinc-200/70 dark:border-zinc-800/70 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            <a href="#como-funciona" className="hover:text-emerald-600 transition-colors">
              Como Funciona
            </a>
            <a href="#seguranca" className="hover:text-emerald-600 transition-colors">
              Segurança &amp; Escrow
            </a>
            <a href="#taxas" className="hover:text-emerald-600 transition-colors">
              Bônus Elite
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
            >
              Começar Agora
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden pt-20 pb-24 px-6">
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-emerald-500/10 blur-[140px] rounded-full pointer-events-none" />

          <div className="max-w-5xl mx-auto text-center space-y-8 relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-black uppercase tracking-widest">
              <ShieldCheck className="h-4 w-4" />
              Pagamento protegido em Escrow • PIX Nativo
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tighter uppercase leading-[0.95] text-zinc-950 dark:text-white">
              Resolva tarefas hoje ou <span className="text-emerald-500">ganhe dinheiro</span> perto de você.
            </h1>

            <p className="max-w-2xl mx-auto text-base sm:text-lg text-zinc-500 dark:text-zinc-400 font-medium leading-relaxed">
              O Missão Cumprida conecta quem precisa de serviços rápidos a executores verificados da região — com saldo retido em garantia, prova de execução e liberação via PIX.
            </p>

            {/* Dois Botões Gigantes de Ação */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto pt-4">
              <Link
                href="/missoes/criar"
                className="group flex items-center justify-between p-6 rounded-3xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-2xl shadow-zinc-900/20"
              >
                <div className="text-left">
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-60">
                    Preciso de ajuda
                  </p>
                  <p className="text-xl font-black uppercase tracking-tight">
                    Postar Missão
                  </p>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-emerald-500 text-zinc-950 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                  <ArrowRight className="h-6 w-6" />
                </div>
              </Link>

              <Link
                href="/cadastro"
                className="group flex items-center justify-between p-6 rounded-3xl bg-emerald-500 text-zinc-950 hover:bg-emerald-400 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-2xl shadow-emerald-500/25"
              >
                <div className="text-left">
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-900/70">
                    Quero renda extra
                  </p>
                  <p className="text-xl font-black uppercase tracking-tight">
                    Ganhar Dinheiro
                  </p>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-zinc-950 text-white flex items-center justify-center group-hover:translate-x-1 transition-transform">
                  <Zap className="h-6 w-6" />
                </div>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs font-bold text-zinc-400">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Sem mensalidade
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Missões a partir de R$ 10
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Saque direto via PIX
              </span>
            </div>
          </div>
        </section>

        {/* Como Funciona */}
        <section id="como-funciona" className="py-20 px-6 bg-white dark:bg-zinc-900/50 border-y border-zinc-200/60 dark:border-zinc-800/60">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <p className="text-[11px] font-black uppercase tracking-[0.25em] text-emerald-500">
                Fluxo rastreável do início ao fim
              </p>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight uppercase">
                Como o Missão Cumprida funciona
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  icon: Wallet,
                  title: 'Publique com Escrow',
                  desc: 'Defina tarefa, endereço e valor. O saldo fica protegido na plataforma — o executor sabe que o pagamento existe.',
                },
                {
                  step: '02',
                  icon: Camera,
                  title: 'Execução com Prova',
                  desc: 'Um executor próximo aceita, conversa no chat em tempo real e envia foto/vídeo ou documento comprovando a entrega.',
                },
                {
                  step: '03',
                  icon: Zap,
                  title: 'Aprovação & PIX',
                  desc: 'Você aprova a entrega (ou auto-aprovação em 48h) e o valor líquido cai na carteira do executor pronto para saque PIX.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="p-8 rounded-[2rem] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 space-y-5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="text-2xl font-black text-zinc-200 dark:text-zinc-800">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-xl font-black uppercase tracking-tight">{item.title}</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Segurança e Diferenciais */}
        <section id="seguranca" className="py-20 px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: 'Verificação KYC',
                desc: 'Documento e selfie validados com proteção de acesso privado para aumentar a confiança na rede.',
              },
              {
                icon: MapPin,
                title: 'Geolocalização Local',
                desc: 'Prioriza executores no raio de proximidade para entregas e serviços realmente rápidos.',
              },
              {
                icon: Scale,
                title: 'Mediação de Disputas',
                desc: 'Se algo sair fora do combinado, o saldo fica congelado até análise das provas enviadas.',
              },
              {
                icon: Clock,
                title: 'Auto-Aprovação 48h',
                desc: 'Executor entregou com prova e cliente não respondeu? O sistema libera automaticamente em 48h.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 space-y-3"
                >
                  <Icon className="h-7 w-7 text-emerald-500" />
                  <h3 className="font-black uppercase tracking-tight text-base">{card.title}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bônus Elite / Transparência de Taxas */}
        <section id="taxas" className="pb-24 px-6">
          <div className="max-w-5xl mx-auto p-10 sm:p-14 rounded-[3rem] bg-zinc-950 text-white relative overflow-hidden">
            <div className="absolute -right-20 -bottom-20 h-72 w-72 bg-emerald-500/20 blur-[90px] rounded-full pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
              <div className="space-y-4 max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                  <Award className="h-4 w-4" />
                  Programa Executor Elite
                </div>
                <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight leading-none">
                  Verifique sua identidade e pague apenas 5% de taxa.
                </h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Executores com KYC aprovado têm metade da taxa padrão (5% em vez de 10%), selo de confiança no perfil e saques PIX sem limite por operação.
                </p>
              </div>
              <Link
                href="/cadastro"
                className="shrink-0 px-8 py-4 rounded-2xl bg-emerald-500 text-zinc-950 font-black uppercase tracking-widest text-xs hover:bg-emerald-400 transition-colors"
              >
                Criar Conta Grátis
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200/70 dark:border-zinc-800/70 py-8 px-6 text-center text-xs font-bold text-zinc-400">
        © {new Date().getFullYear()} Missão Cumprida • Marketplace de tarefas sob demanda com Escrow e PIX.
      </footer>
    </div>
  );
}
