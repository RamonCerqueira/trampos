'use client';

import { X, Printer, Download, ArrowDownLeft, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { clsx } from 'clsx';

interface Transaction {
  id: string;
  tipo: string;
  descricao: string;
  valor: number;
  criadoEm: string;
}

interface ExtractModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  balance: number;
}

export function ExtractModal({ isOpen, onClose, transactions, balance }: ExtractModalProps) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl animate-in fade-in duration-500 print:bg-white print:p-0">
       <div className="bg-white dark:bg-zinc-900 w-full max-w-4xl max-h-[85vh] rounded-[3.5rem] flex flex-col shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] relative animate-in zoom-in-95 duration-500 overflow-hidden print:max-h-none print:shadow-none print:rounded-none">
          
          {/* Header do Modal */}
          <div className="p-10 md:p-14 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center print:border-zinc-200">
             <div className="space-y-1">
                <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">Extrato Consolidado</h2>
                <p className="text-zinc-500 dark:text-zinc-400 font-medium text-sm">Registro oficial de todas as suas movimentações financeiras.</p>
             </div>
             
             <div className="flex items-center gap-3 print:hidden">
                <button 
                  onClick={handlePrint}
                  className="h-12 px-6 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-widest hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all flex items-center gap-2"
                >
                  <Printer className="h-4 w-4" />
                  Imprimir / PDF
                </button>
                <button 
                  onClick={onClose}
                  className="h-12 w-12 rounded-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
             </div>
          </div>

          {/* Conteúdo do Extrato */}
          <div className="flex-1 overflow-y-auto p-10 md:p-14 space-y-12 no-scrollbar">
             {/* Resumo no Topo do Extrato */}
             <div className="grid grid-cols-2 md:grid-cols-4 gap-6 p-8 bg-zinc-50 dark:bg-zinc-800/50 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800">
                <div className="space-y-1">
                   <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Saldo Atual</p>
                   <p className="text-xl font-black text-zinc-900 dark:text-white">R$ {balance.toFixed(2)}</p>
                </div>
                <div className="space-y-1 text-emerald-500">
                   <p className="text-[9px] font-black opacity-60 uppercase tracking-widest">Total Entradas</p>
                   <p className="text-xl font-black">R$ {transactions.filter(t => t.valor > 0).reduce((acc, t) => acc + t.valor, 0).toFixed(2)}</p>
                </div>
                <div className="space-y-1 text-red-500">
                   <p className="text-[9px] font-black opacity-60 uppercase tracking-widest">Total Saídas</p>
                   <p className="text-xl font-black">R$ {Math.abs(transactions.filter(t => t.valor < 0).reduce((acc, t) => acc + t.valor, 0)).toFixed(2)}</p>
                </div>
                <div className="space-y-1">
                   <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Período</p>
                   <p className="text-xl font-black text-zinc-900 dark:text-white">Geral</p>
                </div>
             </div>

             {/* Tabela de Transações para o Extrato */}
             <div className="space-y-6">
                <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-widest border-l-4 border-emerald-500 pl-4">Detalhamento de Fluxo</h3>
                
                <div className="space-y-1 divide-y divide-zinc-50 dark:divide-zinc-800/50 border border-zinc-50 dark:border-zinc-800/50 rounded-[2rem] overflow-hidden">
                   {transactions.map((t) => {
                      const isEntry = t.tipo === 'RECEBIMENTO_MISSAO' || t.tipo === 'DEPOSITO' || t.tipo === 'ESTORNO';
                      return (
                        <div key={t.id} className="flex items-center justify-between p-6 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                           <div className="flex items-center gap-6">
                              <div className={clsx(
                                "h-10 w-10 rounded-xl flex items-center justify-center shrink-0 shadow-inner",
                                isEntry ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                              )}>
                                {isEntry ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                              </div>
                              <div>
                                 <p className="font-black text-zinc-900 dark:text-white text-sm">{t.descricao}</p>
                                 <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-[0.2em]">{t.tipo.replace('_', ' ')} • {new Date(t.criadoEm).toLocaleDateString('pt-BR')}</p>
                              </div>
                           </div>
                           <div className="text-right space-y-1">
                              <p className={clsx(
                                "font-black text-base tracking-tighter",
                                isEntry ? "text-emerald-500" : "text-zinc-900 dark:text-white"
                              )}>
                                {isEntry ? '+' : '-'} R$ {t.valor.toFixed(2)}
                              </p>
                              <div className="flex items-center justify-end gap-1.5 text-[8px] font-black text-emerald-500 uppercase tracking-widest">
                                <CheckCircle2 className="h-3 w-3" />
                                Confirmado
                              </div>
                           </div>
                        </div>
                      );
                   })}
                </div>
             </div>
          </div>

          {/* Footer do Modal */}
          <div className="p-10 border-t border-zinc-50 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-900/30 flex justify-center print:hidden">
             <p className="text-[10px] font-black text-zinc-300 dark:text-zinc-700 uppercase tracking-[0.4em]">Missão Cumprida • Documento Digital Válido</p>
          </div>
       </div>
    </div>
  );
}
