'use client';

import { AlertCircle, Check, X } from 'lucide-react';

interface AlertaFeedbackProps {
  mensagem: string | null;
  tipo: 'erro' | 'sucesso';
  aoFechar: () => void;
}

export function AlertaFeedback({ mensagem, tipo, aoFechar }: AlertaFeedbackProps) {
  if (!mensagem) return null;

  const estilos = {
    erro: 'bg-red-50 border-red-100 text-red-700 shadow-red-500/10',
    sucesso: 'bg-emerald-50 border-emerald-100 text-emerald-700 shadow-emerald-500/10'
  };

  const icones = {
    erro: <div className="h-10 w-10 rounded-xl bg-red-500 flex items-center justify-center text-white shadow-lg shadow-red-500/20"><AlertCircle className="h-6 w-6" /></div>,
    sucesso: <div className="h-10 w-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20"><Check className="h-6 w-6" /></div>
  };

  return (
    <div className={`border p-6 rounded-3xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 shadow-xl ${estilos[tipo]}`}>
      <div className="flex items-center gap-4">
        {icones[tipo]}
        <p className="font-bold">{mensagem}</p>
      </div>
      <button onClick={aoFechar} className="opacity-50 hover:opacity-100 transition-opacity">
        <X className="h-6 w-6" />
      </button>
    </div>
  );
}
