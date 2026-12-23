'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Como funciona a proteção do pagamento (Escrow)?',
    answer:
      'Ao publicar uma missão, o valor definido fica reservado na carteira da plataforma antes da execução. O pagamento só é liberado ao executor após a aprovação do cliente ou após 48 horas do envio das provas sem contestação.',
  },
  {
    question: 'E se houver algum problema ou desacordo na entrega?',
    answer:
      'Qualquer uma das partes pode abrir uma disputa enquanto a missão estiver em andamento ou aguardando aprovação. O saldo permanece retido em análise e a mediação avalia o histórico e as provas enviadas na plataforma.',
  },
  {
    question: 'Quais são as taxas da plataforma?',
    answer:
      'Não há mensalidade para criar conta. Sobre missões concluídas, aplica-se comissão padrão de 10% — ou 5% para executores elegíveis com verificação KYC aprovada (Programa Elite). O destaque opcional para missões urgentes custa R$ 4,90.',
  },
  {
    question: 'Como funcionam os depósitos e saques via PIX?',
    answer:
      'Os depósitos podem ser feitos diretamente via PIX na carteira ou no momento de publicar uma missão. Para saques, o valor mínimo é de R$ 20,00; contas ainda não verificadas têm limite de R$ 200,00 por operação até a conclusão do KYC.',
  },
  {
    question: 'Meus documentos de verificação KYC ficam públicos?',
    answer:
      'Não. Os arquivos de KYC e provas de missão são armazenados em diretório privado fora da área pública do servidor e servidos somente mediante autenticação para o próprio titular, participantes da missão ou moderação autorizada.',
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="relative z-10 py-24 px-6">
      <div className="max-w-4xl mx-auto space-y-10">
        <div className="text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#16C784]">
            Perguntas Frequentes
          </p>
          <h2 className="text-3xl sm:text-5xl font-black text-[#F5F8FC] tracking-tight">
            Transparência antes de começar
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.question}
                className="rounded-2xl bg-[#101D30]/80 border border-white/10 backdrop-blur-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm sm:text-base font-bold text-[#F5F8FC]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 text-[#16C784] shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#8290A5] leading-relaxed border-t border-white/5 pt-4">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
