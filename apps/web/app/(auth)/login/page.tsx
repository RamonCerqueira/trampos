'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, ArrowRight, ShieldCheck, Camera, Wallet, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../../_components/BrandLogo';
import { PasswordInput } from '../../_components/PasswordInput';
import { AlertaErro } from '../../_components/AlertaErro';
import { apiFetch } from '../../_lib/api';
import { clsx } from 'clsx';

const schema = z.object({
  email: z.string().min(1, 'O e-mail é obrigatório').email('E-mail inválido'),
  senha: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres'),
  lembrar: z.boolean().optional(),
});

type Formulario = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const [empresa,setEmpresa]=useState(false);
  useEffect(()=>{setEmpresa(new URLSearchParams(location.search).get('voltar')?.split('?')[0]==='/empresas')},[]);
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', senha: '', lembrar: false },
  });

  async function aoEnviar(valores: Formulario) {
    setErro(null);
    try {
      await apiFetch('/api/autenticacao/login', {
        method: 'POST',
        body: JSON.stringify({
          email: valores.email,
          senha: valores.senha,
        }),
      });

      const voltar=new URLSearchParams(window.location.search).get('voltar')||'';
      router.push(/^\/(empresas|suporte|missoes\/criar|perfil\/[a-f\d-]{36})(\?|$)/i.test(voltar)?voltar:'/painel');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'E-mail ou senha incorretos. Tente novamente.';
      setErro(msg);
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#091321] text-[#F5F8FC]">
      {/* Lado Esquerdo: Cidade 3D Cinemática + Identidade */}
      <div className="hidden md:flex md:w-[50%] bg-[#07101C] border-r border-white/[0.08] p-10 lg:p-14 flex-col justify-between relative overflow-hidden">
        {/* Render 3D real da cidade com vinheta e contraste */}
        <img
          src="/assets/3d/frames/frame_045.webp"
          alt="Cidade Missão Cumprida 3D"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-105 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#091321] via-[#091321]/65 to-[#091321]/80 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#091321]/85 via-transparent to-[#091321]/60 pointer-events-none" />
        <div className="absolute -bottom-24 right-0 w-96 h-96 bg-[#16C784]/15 rounded-full blur-[120px] pointer-events-none" />

        <Link href="/" className="relative z-10 inline-flex items-center gap-3 w-fit">
          <BrandLogo size="md" tone="light" />
        </Link>

        <div className="relative z-10 space-y-6 max-w-lg my-auto py-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#091321]/75 backdrop-blur-md border border-[#16C784]/35 text-[#54F5B0] text-xs font-semibold shadow-lg">
            <span className="h-2 w-2 rounded-full bg-[#16C784] animate-pulse" />
            Marketplace hiperlocal de missões
          </div>

          <h2 className="text-4xl lg:text-5xl font-black leading-[1.04] tracking-tight text-[#F5F8FC] drop-shadow-sm">
            Resolva tudo.
            <br />
            <span className="text-[#16C784]">Ganhe com isso.</span>
          </h2>

          <p className="text-[#C5D0DF] text-sm lg:text-base leading-relaxed max-w-md">
            Publique tarefas em segundos, acompanhe o agente no mapa em tempo real e pague com
            proteção em Escrow via PIX.
          </p>

          {/* Mini cards glassmorphism da interface real */}
          <div className="flex flex-wrap gap-3 pt-2">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#0D192B]/80 backdrop-blur-xl border border-white/10 shadow-xl">
              <div className="h-8 w-8 rounded-xl bg-[#16C784]/15 flex items-center justify-center text-[#16C784]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#F5F8FC] leading-none">Escrow Ativo</p>
                <p className="text-[10px] text-[#8290A5] mt-0.5 leading-none">Pagamento protegido</p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#0D192B]/80 backdrop-blur-xl border border-white/10 shadow-xl">
              <div className="h-8 w-8 rounded-xl bg-sky-500/15 flex items-center justify-center text-sky-400">
                <Camera className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#F5F8FC] leading-none">Prova GPS</p>
                <p className="text-[10px] text-[#8290A5] mt-0.5 leading-none">Entrega auditável</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-[11px] text-[#9AA8BD]">
          <span className="inline-flex items-center gap-1.5">
            <Wallet className="h-3.5 w-3.5 text-[#16C784]" />
            PIX nativo na carteira
          </span>
          <span>Trampos • Missão Cumprida</span>
        </div>
      </div>

      {/* Lado Direito: Formulário Limpo */}
      <div className="w-full md:w-[50%] flex flex-col justify-center items-center p-6 sm:p-10 lg:p-16 bg-[#091321] relative">
        <div className="w-full max-w-md space-y-8">
          <div className="flex items-center justify-between md:hidden pb-2">
            <Link href="/">
              <BrandLogo size="md" tone="light" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8290A5] hover:text-[#F5F8FC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </Link>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight text-[#F5F8FC]">
              Bem-vindo de volta
            </h1>
            <p className="text-sm text-[#8290A5]">
              Ainda não tem uma conta?{' '}
              <Link
                href={empresa?'/cadastro?tipo=empresa':'/cadastro'}
                className="text-[#54F5B0] font-bold hover:underline"
              >
                Cadastre-se grátis
              </Link>
            </p>
          </div>

          <div className="p-7 sm:p-8 rounded-3xl bg-[#101D30]/90 border border-white/10 shadow-2xl space-y-6">
            <AlertaErro erro={erro} aoFechar={() => setErro(null)} />

            <form className="space-y-5" onSubmit={handleSubmit(aoEnviar)} method="POST">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1] ml-1">
                  E-mail
                </label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8290A5] group-focus-within:text-[#16C784] transition-colors" />
                  <input
                    {...register('email')}
                    type="email"
                    placeholder="exemplo@email.com"
                    className={clsx(
                      'w-full h-12 pl-11 pr-4 rounded-xl border bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] text-sm outline-none transition-all',
                      errors.email
                        ? 'border-red-500/60 focus:ring-2 focus:ring-red-500/20'
                        : 'border-white/10 focus:border-[#16C784] focus:ring-2 focus:ring-[#16C784]/20'
                    )}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-400 ml-1">{errors.email.message}</p>
                )}
              </div>

              <PasswordInput
                label="Senha"
                register={register('senha')}
                error={errors.senha?.message}
                dark
              />

              <div className="flex items-center justify-between pt-1">
                <label
                  htmlFor="lembrar"
                  className="flex items-center gap-2.5 text-xs text-[#9AA8BD] select-none cursor-pointer"
                >
                  <input
                    {...register('lembrar')}
                    type="checkbox"
                    id="lembrar"
                    className="h-4 w-4 rounded border-white/20 bg-[#091321] accent-[#16C784]"
                  />
                  Manter conectado
                </label>
                <Link
                  href="/esqueci-senha"
                  className="text-xs font-semibold text-[#54F5B0] hover:underline transition-colors"
                >
                  Esqueci minha senha
                </Link>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-13 py-3.5 bg-[#16C784] text-[#091321] rounded-2xl font-bold text-sm tracking-wide hover:bg-[#54F5B0] transition-all flex items-center justify-center gap-2 disabled:opacity-70 active:scale-[0.98] shadow-[0_16px_40px_-12px_rgba(22,199,132,0.5)]"
              >
                {isSubmitting ? (
                  <div className="h-5 w-5 border-2 border-[#091321]/30 border-t-[#091321] rounded-full animate-spin" />
                ) : (
                  <>
                    Entrar no Portal
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[#64748B]">
            <Link href="/" className="hover:text-[#9AA8BD] transition-colors">
              ← Voltar para a página inicial
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
