'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';

export function EliteSection() {
  const [missoesSemana, setMissoesSemana] = useState<number>(8);
  const [ticketMedio, setTicketMedio] = useState<number>(90);
  const [isElite, setIsElite] = useState<boolean>(true);

  const brutoMensal = missoesSemana * 4 * ticketMedio;
  const taxa = isElite ? 0.05 : 0.1;
  const liquidoMensal = brutoMensal * (1 - taxa);
  const economiaMensal = brutoMensal * 0.05;

  return (
    <section id="elite" className="relative z-10 py-24 px-6">
      <div className="max-w-7xl mx-auto p-8 sm:p-14 rounded-[2.5rem] bg-gradient-to-br from-[#101D30]/95 via-[#0D2129]/90 to-[#091321]/95 border border-[#16C784]/35 backdrop-blur-xl shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Descrição do programa */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#16C784]/15 border border-[#16C784]/35 text-[#54F5B0] text-xs font-bold uppercase tracking-widest">
              <Award className="h-4 w-4" />
              Programa Executor Elite
            </div>

            <h2 className="text-3xl sm:text-5xl font-black text-[#F5F8FC] tracking-tight leading-tight">
              Verifique sua identidade e pague apenas{' '}
              <span className="text-[#16C784]">5% de comissão</span>.
            </h2>

            <p className="text-sm sm:text-base text-[#8290A5] leading-relaxed">
              Executores elegíveis que concluem a verificação KYC (documento + selfie) têm a taxa
              padrão de 10% reduzida pela metade (5%), ganham selo de confiança no perfil e
              desbloqueiam saques PIX acima do limite inicial de R$ 200,00 por operação.
            </p>

            <div className="space-y-3 pt-2">
              {[
                'Comissão de 5% em vez de 10% para executores verificados',
                'Selo visual de identidade verificada no perfil',
                'Saques PIX sem limite por operação após aprovação KYC',
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm text-[#F5F8FC]">
                  <CheckCircle2 className="h-4 w-4 text-[#16C784] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link
                href="/cadastro"
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl bg-[#16C784] text-[#091321] font-bold text-sm hover:bg-[#54F5B0] transition-colors"
              >
                Quero ser Executor Elite
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Simulador Interativo (ilustrativo) */}
          <div className="lg:col-span-6 p-7 sm:p-8 rounded-3xl bg-[#091321]/85 border border-white/10 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#54F5B0]">
                  Simulador ilustrativo
                </p>
                <p className="text-base font-bold text-[#F5F8FC]">
                  Compare taxa padrão (10%) vs. Elite (5%)
                </p>
              </div>
              <ShieldCheck className="h-6 w-6 text-[#16C784] shrink-0" />
            </div>

            {/* Toggle Padrão vs Elite */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-white/[0.06] border border-white/10">
              <button
                type="button"
                onClick={() => setIsElite(false)}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  !isElite
                    ? 'bg-white/15 text-[#F5F8FC]'
                    : 'text-[#8290A5] hover:text-[#F5F8FC]'
                }`}
              >
                Padrão (10%)
              </button>
              <button
                type="button"
                onClick={() => setIsElite(true)}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isElite
                    ? 'bg-[#16C784] text-[#091321]'
                    : 'text-[#8290A5] hover:text-[#F5F8FC]'
                }`}
              >
                Executor Elite (5%)
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#8290A5]">Missões por semana</span>
                  <span className="text-[#F5F8FC]">{missoesSemana} missões</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={25}
                  value={missoesSemana}
                  onChange={(e) => setMissoesSemana(Number(e.target.value))}
                  className="w-full accent-[#16C784] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#8290A5]">Valor médio por missão</span>
                  <span className="text-[#F5F8FC]">R$ {ticketMedio},00</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={300}
                  step={10}
                  value={ticketMedio}
                  onChange={(e) => setTicketMedio(Number(e.target.value))}
                  className="w-full accent-[#16C784] cursor-pointer"
                />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#101D30] border border-[#16C784]/30 space-y-2">
              <p className="text-xs text-[#8290A5] font-semibold">
                Estimativa mensal líquida (simulação)
              </p>
              <p className="text-3xl sm:text-4xl font-black text-[#16C784]">
                R$ {liquidoMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-[#54F5B0]">
                {isElite
                  ? `Com KYC Elite você retém R$ ${economiaMensal.toFixed(2)} a mais por mês neste cenário.`
                  : `Ativando o KYC Elite, você economizaria R$ ${economiaMensal.toFixed(2)} por mês neste cenário.`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
