'use client';

import { AlertCircle, X, WifiOff, ShieldAlert, Lock } from 'lucide-react';
import { clsx } from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';

interface AlertaErroProps {
  erro: string | null;
  aoFechar?: () => void;
}

export function AlertaErro({ erro, aoFechar }: AlertaErroProps) {
  if (!erro) return null;

  const traduzirErro = (msg: string) => {
    const m = msg.toLowerCase();
    if (m.includes('failed to fetch')) return {
      titulo: 'Servidor Indisponível',
      desc: 'Não conseguimos conectar ao nosso servidor. Verifique sua internet ou tente novamente em instantes.',
      icon: WifiOff
    };
    if (m.includes('invalid credentials') || m.includes('incorretos')) return {
      titulo: 'Acesso Negado',
      desc: 'E-mail ou senha não conferem. Verifique os dados e tente novamente.',
      icon: Lock
    };
    if (m.includes('already exists') || m.includes('já existe')) return {
      titulo: 'Conta Existente',
      desc: 'Este e-mail já está cadastrado em nossa base. Tente recuperar sua senha.',
      icon: ShieldAlert
    };
    
    return {
      titulo: 'Ops! Algo deu errado',
      desc: msg,
      icon: AlertCircle
    };
  };

  const { titulo, desc, icon: Icon } = traduzirErro(erro);

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative overflow-hidden rounded-[2rem] bg-red-50 p-6 border border-red-100 shadow-xl shadow-red-500/5 animate-shake"
      >
        <div className="flex gap-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-500 shadow-lg shadow-red-500/20">
            <Icon className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1 space-y-1">
            <h4 className="text-sm font-black uppercase tracking-widest text-red-900">{titulo}</h4>
            <p className="text-sm font-medium text-red-600/80 leading-relaxed">{desc}</p>
          </div>
          {aoFechar && (
            <button 
              type="button"
              onClick={aoFechar}
              className="h-8 w-8 rounded-xl flex items-center justify-center text-red-300 hover:bg-red-100 hover:text-red-500 transition-all"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {/* Decorativo */}
        <div className="absolute -bottom-6 -right-6 h-24 w-24 rounded-full bg-red-500/5 blur-2xl"></div>
      </motion.div>
    </AnimatePresence>
  );
}
