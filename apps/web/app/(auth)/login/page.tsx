'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, ArrowRight, GitCommit } from 'lucide-react';
import { BrandLogo } from '../../_components/BrandLogo';
import { PasswordInput } from '../../_components/PasswordInput';
import { AlertaErro } from '../../_components/AlertaErro';
import { apiFetch } from '../../_lib/api';
import { Botao } from '../../_components/Botao';
import { Campo } from '../../_components/Campo';
import { clsx } from 'clsx';

const schema = z.object({
  email: z.string().min(1, 'O e-mail é obrigatório').email('E-mail inválido'),
  senha: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres'),
  lembrar: z.boolean().optional(),
});

type Formulario = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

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

      router.push('/painel');
    } catch (e: any) {
      setErro(e?.message ?? 'E-mail ou senha incorretos. Tente novamente.');
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white">
      {/* Left Side: Illustration/Branding */}
      <div className="hidden md:flex md:w-1/2 bg-zinc-900 p-12 flex-col justify-between text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500 rounded-full -mr-48 -mt-48 opacity-10 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-600 rounded-full -ml-48 -mb-48 opacity-10 blur-3xl"></div>

        <Link href="/" className="relative z-10">
          <BrandLogo size="lg" className="text-white" />
        </Link>

        <div className="relative z-10 space-y-6">
          <h2 className="text-6xl font-black leading-none tracking-tighter uppercase">
            Resolva tudo.<br />
            <span className="text-emerald-500">Ganhe com isso.</span>
          </h2>
          <p className="text-zinc-400 font-medium text-xl max-w-md leading-relaxed">
            A maior plataforma de serviços sob demanda do Brasil. Segurança, rapidez e liquidez em cada missão.
          </p>
        </div>

        <div className="relative z-10 flex gap-12 border-t border-white/5 pt-12">
          <div>
            <p className="text-4xl font-black text-emerald-500">10k+</p>
            <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mt-1">Missões Reais</p>
          </div>
          <div>
            <p className="text-4xl font-black text-white">4.9/5</p>
            <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mt-1">Satisfação</p>
          </div>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 md:p-16 lg:p-24 bg-gray-50">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-bold text-gray-900">Bem-vindo de volta</h1>
            <p className="mt-2 text-gray-600">
              Ainda não tem uma conta?{' '}
              <Link href="/cadastro" className="text-emerald-600 font-black uppercase tracking-widest text-[10px] hover:underline">
                Cadastre-se grátis
              </Link>
            </p>
          </div>

          <AlertaErro erro={erro} aoFechar={() => setErro(null)} />

          <form className="space-y-6" onSubmit={handleSubmit(aoEnviar)} method="POST">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 ml-1">E-mail</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-600 transition-colors" />
                <input
                  {...register('email')}
                  type="email"
                  placeholder="exemplo@email.com"
                  className={clsx(
                    "w-full h-12 pl-12 pr-4 rounded-xl border bg-white outline-none transition-all",
                    errors.email ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-gray-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50"
                  )}
                />
              </div>
              {errors.email && <p className="text-xs text-red-600 ml-1">{errors.email.message}</p>}
            </div>

            <PasswordInput 
              label="Senha"
              register={register('senha')}
              error={errors.senha?.message}
            />

            <div className="flex items-center gap-2 ml-1">
              <input
                {...register('lembrar')}
                type="checkbox"
                id="lembrar"
                className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600"
              />
              <label htmlFor="lembrar" className="text-sm text-gray-600 select-none cursor-pointer">
                Manter conectado por 30 dias
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 bg-zinc-900 text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-zinc-200 hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-70 active:scale-95"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  Entrar no Portal
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-gray-50 px-2 text-gray-500">Ou continue com</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all">
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Google
              </button>
              <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all">
                <GitCommit className="h-5 w-5" />
                GitHub
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
