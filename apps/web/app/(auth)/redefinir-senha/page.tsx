'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { BrandLogo } from '../../_components/BrandLogo';
import { PasswordInput } from '../../_components/PasswordInput';

const schema = z
  .object({
    senha: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .regex(/[A-Z]/, 'Deve conter uma letra maiúscula')
      .regex(/[0-9]/, 'Deve conter um número')
      .regex(/[^A-Za-z0-9]/, 'Deve conter um símbolo'),
    confirmarSenha: z.string(),
  })
  .refine((d) => d.senha === d.confirmarSenha, {
    message: 'As senhas não coincidem',
    path: ['confirmarSenha'],
  });

type FormValues = z.infer<typeof schema>;

function RedefinirSenhaForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const aoEnviar = async (valores: FormValues) => {
    setErro(null);
    if (!token) {
      setErro('Link inválido ou incompleto. Solicite um novo link.');
      return;
    }

    try {
      await apiFetch('/api/autenticacao/redefinir-senha', {
        method: 'POST',
        body: JSON.stringify({ token, senha: valores.senha }),
      });
      setSucesso(true);
      setTimeout(() => router.push('/login'), 2500);
    } catch (err: any) {
      setErro(err?.message ?? 'Erro ao redefinir senha. Tente novamente.');
    }
  };

  if (!token) {
    return (
      <div className="p-7 rounded-3xl bg-[#101D30]/90 border border-white/10 shadow-2xl text-center space-y-4">
        <AlertCircle className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="text-xl font-black text-[#F5F8FC]">Link inválido</h1>
        <p className="text-sm text-[#8290A5]">
          O link de redefinição está incompleto ou expirou. Solicite um novo e-mail.
        </p>
        <Link
          href="/esqueci-senha"
          className="w-full h-11 rounded-xl bg-[#16C784] text-[#091321] font-bold text-sm inline-flex items-center justify-center"
        >
          Solicitar novo link
        </Link>
      </div>
    );
  }

  return (
    <div className="p-7 sm:p-8 rounded-3xl bg-[#101D30]/90 border border-white/10 shadow-2xl space-y-6">
      {sucesso ? (
        <div className="text-center space-y-4 py-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-[#16C784]/15 border border-[#16C784]/35 flex items-center justify-center text-[#16C784]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-black text-[#F5F8FC]">Senha atualizada!</h1>
          <p className="text-sm text-[#8290A5]">
            Sua nova senha foi salva com segurança. Redirecionando para o login...
          </p>
          <Link
            href="/login"
            className="w-full h-11 rounded-xl bg-[#16C784] text-[#091321] font-bold text-sm inline-flex items-center justify-center gap-2"
          >
            Entrar agora
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <h1 className="text-2xl font-black tracking-tight text-[#F5F8FC]">
              Criar nova senha
            </h1>
            <p className="text-sm text-[#8290A5]">
              Use pelo menos 8 caracteres, uma letra maiúscula, um número e um símbolo.
            </p>
          </div>

          {erro && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-500/12 border border-red-500/30 text-red-400 text-xs font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(aoEnviar)} className="space-y-5">
            <PasswordInput
              label="Nova senha"
              register={register('senha')}
              error={errors.senha?.message}
              dark
            />

            <PasswordInput
              label="Confirmar nova senha"
              register={register('confirmarSenha')}
              error={errors.confirmarSenha?.message}
              dark
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl bg-[#16C784] hover:bg-[#19d98f] text-[#091321] font-black text-sm shadow-lg shadow-[#16C784]/25 inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  Salvar nova senha
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default function RedefinirSenhaPage() {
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

        <Suspense
          fallback={
            <div className="p-10 rounded-3xl bg-[#101D30]/90 border border-white/10 flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#16C784]" />
            </div>
          }
        >
          <RedefinirSenhaForm />
        </Suspense>
      </div>
    </div>
  );
}
