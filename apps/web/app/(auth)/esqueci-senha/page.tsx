'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { BrandLogo } from '../../_components/BrandLogo';

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    if (!email.trim()) {
      setErro('Informe o seu e-mail cadastrado.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; mensagem: string }>('/api/autenticacao/esqueci-senha', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setMensagem(
        res.mensagem ||
          'Se este e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.'
      );
      setEnviado(true);
    } catch (err: any) {
      setErro(err?.message ?? 'Não foi possível enviar o link. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#091321] text-[#F5F8FC] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/3 h-96 w-96 rounded-full bg-[#16C784]/12 blur-[130px]" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BrandLogo size="md" tone="light" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8290A5] hover:text-[#F5F8FC] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao login
          </Link>
        </div>

        <div className="p-7 sm:p-8 rounded-3xl bg-[#101D30]/90 border border-white/10 shadow-2xl space-y-6">
          {enviado ? (
            <div className="text-center space-y-5 py-3">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-[#16C784]/15 border border-[#16C784]/35 flex items-center justify-center text-[#16C784]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-black tracking-tight text-[#F5F8FC]">
                  Confira seu e-mail
                </h1>
                <p className="text-sm text-[#8290A5] leading-relaxed">{mensagem}</p>
              </div>
              <Link
                href="/login"
                className="w-full h-11 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                Voltar para o login
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="text-2xl font-black tracking-tight text-[#F5F8FC]">
                  Esqueceu sua senha?
                </h1>
                <p className="text-sm text-[#8290A5] leading-relaxed">
                  Informe seu e-mail cadastrado e enviaremos um link seguro para você criar uma nova senha.
                </p>
              </div>

              {erro && (
                <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-500/12 border border-red-500/30 text-red-400 text-xs font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{erro}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1] ml-1">
                    E-mail
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8290A5] group-focus-within:text-[#16C784] transition-colors" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="exemplo@email.com"
                      required
                      className="w-full h-12 pl-11 pr-4 rounded-xl border border-white/10 bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] text-sm outline-none focus:border-[#16C784] focus:ring-2 focus:ring-[#16C784]/20 transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-black text-sm shadow-lg shadow-[#16C784]/25 inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      Enviar link de redefinição
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
