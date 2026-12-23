'use client';

import { useState, useEffect } from 'react';
import { CreditCard, X, ShieldCheck, Lock, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Botao } from './Botao';
import { clsx } from 'clsx';

interface ModalCartaoProps {
  aberto: boolean;
  aoFechar: () => void;
  aoSalvar: (cartao: any) => void;
}

export function ModalCartao({ aberto, aoFechar, aoSalvar }: ModalCartaoProps) {
  const [numero, setNumero] = useState('');
  const [nome, setNome] = useState('');
  const [validade, setValidade] = useState('');
  const [cvv, setCvv] = useState('');
  const [loading, setLoading] = useState(false);
  const [bandeira, setBandeira] = useState<'visa' | 'mastercard' | 'amex' | 'elo' | 'unknown'>('unknown');

  // Detectar Bandeira
  useEffect(() => {
    const num = numero.replace(/\D/g, '');
    if (num.startsWith('4')) setBandeira('visa');
    else if (num.startsWith('5')) setBandeira('mastercard');
    else if (num.startsWith('3')) setBandeira('amex');
    else if (num.startsWith('6')) setBandeira('elo');
    else setBandeira('unknown');
  }, [numero]);

  // Mascarar Número
  const handleNumeroChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '');
    val = val.replace(/(\d{4})(?=\d)/g, '$1 ');
    if (val.length <= 19) setNumero(val);
  };

  // Mascarar Validade
  const handleValidadeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length >= 3) {
      val = val.slice(0, 2) + '/' + val.slice(2, 4);
    }
    if (val.length <= 5) setValidade(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulação de segurança: nunca enviamos o CVV real para o banco
    // Em um sistema real, aqui chamaríamos o SDK da Gateway (Stripe, etc)
    setTimeout(() => {
      aoSalvar({
        id: Math.random().toString(36).substr(2, 9),
        final: numero.slice(-4),
        bandeira,
        nome,
        validade
      });
      setLoading(false);
      aoFechar();
      // Reset campos
      setNumero('');
      setNome('');
      setValidade('');
      setCvv('');
    }, 1500);
  };

  return (
    <AnimatePresence>
      {aberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={aoFechar}
            className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
          />
          
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-xl bg-white rounded-[3rem] shadow-2xl overflow-hidden"
          >
            <div className="p-10 space-y-8">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h2 className="text-2xl font-black tracking-tighter uppercase text-zinc-900">Novo Cartão</h2>
                  <p className="text-sm text-zinc-500 font-medium">Seus dados são criptografados de ponta a ponta.</p>
                </div>
                <button onClick={aoFechar} className="h-12 w-12 rounded-2xl bg-zinc-50 flex items-center justify-center text-zinc-400 hover:bg-zinc-100 transition-all">
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Visualização do Cartão */}
              <div className={clsx(
                "relative h-56 rounded-[2.5rem] p-8 text-white flex flex-col justify-between overflow-hidden transition-all duration-500 shadow-2xl",
                bandeira === 'visa' && "bg-gradient-to-br from-blue-600 to-blue-800",
                bandeira === 'mastercard' && "bg-gradient-to-br from-orange-500 to-red-600",
                bandeira === 'amex' && "bg-gradient-to-br from-emerald-500 to-emerald-700",
                bandeira === 'elo' && "bg-gradient-to-br from-zinc-700 to-zinc-900",
                bandeira === 'unknown' && "bg-zinc-800"
              )}>
                <div className="flex justify-between items-start">
                  <CreditCard className="h-10 w-10 opacity-50" />
                  <div className="h-10 w-16 flex items-center justify-end">
                    {bandeira !== 'unknown' && (
                      <span className="font-black italic uppercase tracking-tighter text-2xl">{bandeira}</span>
                    )}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <p className="text-2xl font-mono tracking-[0.3em] font-bold">
                    {numero || '**** **** **** ****'}
                  </p>
                  <div className="flex justify-between items-end">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Titular</p>
                      <p className="font-bold uppercase tracking-tight truncate max-w-[200px]">{nome || 'Nome Completo'}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Validade</p>
                      <p className="font-bold">{validade || 'MM/AA'}</p>
                    </div>
                  </div>
                </div>

                {/* Micro-chip Decorativo */}
                <div className="absolute top-1/2 left-8 -translate-y-1/2 h-10 w-12 rounded-lg bg-yellow-400/20 border border-yellow-400/30 backdrop-blur-sm" />
              </div>

              <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-6">
                <div className="col-span-2 space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-zinc-500">Número do Cartão</label>
                  <input 
                    required
                    type="text"
                    value={numero}
                    onChange={handleNumeroChange}
                    placeholder="0000 0000 0000 0000"
                    className="w-full h-14 px-6 rounded-2xl bg-zinc-50 border border-zinc-100 outline-none focus:border-emerald-500 transition-all font-mono"
                  />
                </div>
                
                <div className="col-span-2 space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-zinc-500">Nome no Cartão</label>
                  <input 
                    required
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="COMO ESTÁ IMPRESSO"
                    className="w-full h-14 px-6 rounded-2xl bg-zinc-50 border border-zinc-100 outline-none focus:border-emerald-500 transition-all font-bold uppercase"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-zinc-500">Validade</label>
                  <input 
                    required
                    type="text"
                    value={validade}
                    onChange={handleValidadeChange}
                    placeholder="MM/AA"
                    className="w-full h-14 px-6 rounded-2xl bg-zinc-50 border border-zinc-100 outline-none focus:border-emerald-500 transition-all text-center"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-zinc-500">CVV</label>
                  <input 
                    required
                    type="password"
                    maxLength={4}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                    placeholder="***"
                    className="w-full h-14 px-6 rounded-2xl bg-zinc-50 border border-zinc-100 outline-none focus:border-emerald-500 transition-all text-center"
                  />
                </div>

                <div className="col-span-2 pt-4">
                  <Botao loading={loading} className="w-full h-16 rounded-[1.5rem]">
                    Validar e Salvar Cartão
                  </Botao>
                </div>
              </form>

              <div className="flex items-center justify-center gap-3 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-[10px] font-black uppercase tracking-widest">Ambiente Seguro PCI-DSS Level 1</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
