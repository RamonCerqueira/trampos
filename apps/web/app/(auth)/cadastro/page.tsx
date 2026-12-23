'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Target, Mail, Lock, User, UserPlus, ArrowRight, ShieldCheck, Briefcase, UserCircle, Phone, MapPin } from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { clsx } from 'clsx';
import { PasswordInput } from '../../_components/PasswordInput';
import { BrandLogo } from '../../_components/BrandLogo';
import { AlertaErro } from '../../_components/AlertaErro';

const schema = z.object({
  nome: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
  email: z.string().min(1, 'O e-mail é obrigatório').email('E-mail inválido'),
  cpf: z.string().min(14, 'O CPF deve estar completo (000.000.000-00)'),
  telefone: z.string().min(14, 'O telefone deve estar completo'),
  cep: z.string().min(9, 'O CEP deve estar completo'),
  senha: z.string()
    .min(8, 'Mínimo 8 caracteres')
    .regex(/[A-Z]/, 'Deve conter uma letra maiúscula')
    .regex(/[0-9]/, 'Deve conter um número')
    .regex(/[^A-Za-z0-9]/, 'Deve conter um símbolo'),
  senhaConfirmacao: z.string(),
  tipo: z.enum(['CLIENTE', 'EXECUTOR'], {
    message: 'Selecione o tipo de conta',
  }),
  termos: z.boolean().refine(v => v === true, 'Você deve aceitar os termos'),
}).refine((data) => data.senha === data.senhaConfirmacao, {
  message: "As senhas não coincidem",
  path: ["senhaConfirmacao"],
});

const formatarCPF = (valor: string) => {
  return valor
    .replace(/\D/g, '')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1');
};

const formatarTelefone = (valor: string) => {
  return valor
    .replace(/\D/g, '')
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{4})\d+?$/, '$1');
};

const formatarCEP = (valor: string) => {
  return valor
    .replace(/\D/g, '')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{3})\d+?$/, '$1');
};

type Formulario = z.infer<typeof schema>;

export default function CadastroPage() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({
    resolver: zodResolver(schema),
    defaultValues: { tipo: 'CLIENTE', termos: false, senha: '', senhaConfirmacao: '' },
  });

  const tipoSelecionado = watch('tipo');
  const valorSenha = watch('senha');

  async function aoEnviar(valores: Formulario) {
    setErro(null);
    try {
      await apiFetch('/api/autenticacao/cadastro', {
        method: 'POST',
        body: JSON.stringify({
          nome: valores.nome,
          email: valores.email,
          senha: valores.senha,
          cpf: valores.cpf.replace(/\D/g, ''),
          telefone: valores.telefone.replace(/\D/g, ''),
          cep: valores.cep.replace(/\D/g, ''),
          tipo: valores.tipo,
        }),
      });
      
      router.push('/login');
    } catch (e: any) {
      setErro(e?.message ?? 'Falha ao criar conta. Tente novamente.');
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white">
      {/* Left Side: Branding */}
      <div className="hidden md:flex md:w-1/3 bg-zinc-900 p-12 flex-col justify-between text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500 rounded-full -mr-32 -mt-32 opacity-10 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-600 rounded-full -ml-48 -mb-48 opacity-10 blur-3xl"></div>
        
        <Link href="/" className="relative z-10">
          <BrandLogo size="md" className="text-white" />
        </Link>

        <div className="relative z-10 space-y-8">
          <h2 className="text-4xl font-black leading-tight tracking-tighter uppercase">
            Junte-se à revolução do <span className="text-emerald-500">trabalho local.</span>
          </h2>
          <div className="space-y-6">
            <Feature icon={ShieldCheck} title="Segurança Total" description="Pagamentos garantidos via Escrow." />
            <Feature icon={Briefcase} title="Oportunidades" description="Centenas de missões perto de você." />
            <Feature icon={UserCircle} title="Reputação" description="Cresça na plataforma com avaliações." />
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest">© {new Date().getFullYear()} Trampos Tech Ecosystem</p>
        </div>
      </div>

      {/* Right Side: Cadastro Form */}
      <div className="w-full md:w-2/3 flex items-center justify-center p-8 md:p-16 lg:p-24 bg-gray-50 overflow-y-auto">
        <div className="w-full max-w-lg space-y-8">
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-black text-gray-900 uppercase tracking-tighter">Criar sua conta</h1>
            <p className="mt-2 text-gray-500 font-medium">
              Já tem uma conta?{' '}
              <Link href="/login" className="text-emerald-600 font-black uppercase tracking-widest text-[10px] hover:underline">
                Fazer login
              </Link>
            </p>
          </div>

          <AlertaErro erro={erro} aoFechar={() => setErro(null)} />

          <form className="space-y-6" onSubmit={handleSubmit(aoEnviar)} method="POST">
            {/* Account Type Selection */}
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setValue('tipo', 'CLIENTE')}
                className={clsx(
                  "flex flex-col items-center gap-3 p-6 rounded-3xl border-2 transition-all text-center",
                  tipoSelecionado === 'CLIENTE' 
                    ? "border-emerald-600 bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50" 
                    : "border-gray-100 bg-white text-gray-400 hover:border-gray-200"
                )}
              >
                <User className="h-6 w-6" />
                <div>
                  <p className="font-black text-[10px] uppercase tracking-widest">Sou Cliente</p>
                  <p className="text-[10px] opacity-70 font-medium">Quero contratar</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setValue('tipo', 'EXECUTOR')}
                className={clsx(
                  "flex flex-col items-center gap-3 p-6 rounded-3xl border-2 transition-all text-center",
                  tipoSelecionado === 'EXECUTOR' 
                    ? "border-emerald-600 bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50" 
                    : "border-gray-100 bg-white text-gray-400 hover:border-gray-200"
                )}
              >
                <Briefcase className="h-6 w-6" />
                <div>
                  <p className="font-black text-[10px] uppercase tracking-widest">Sou Executor</p>
                  <p className="text-[10px] opacity-70 font-medium">Quero realizar</p>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 ml-1">Nome Completo</label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-600 transition-colors" />
                  <input
                    {...register('nome')}
                    type="text"
                    placeholder="Seu nome"
                    className={clsx(
                      "w-full h-12 pl-12 pr-4 rounded-xl border bg-white outline-none transition-all",
                      errors.nome ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-gray-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50"
                    )}
                  />
                </div>
                {errors.nome && <p className="text-xs text-red-600 ml-1">{errors.nome.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 ml-1">Identidade (CPF)</label>
                <div className="relative group">
                  <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-600 transition-colors" />
                  <input
                    {...register('cpf')}
                    type="text"
                    placeholder="000.000.000-00"
                    onChange={(e) => {
                      const formatado = formatarCPF(e.target.value);
                      setValue('cpf', formatado);
                    }}
                    className={clsx(
                      "w-full h-12 pl-12 pr-4 rounded-xl border bg-white outline-none transition-all",
                      errors.cpf ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-gray-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50"
                    )}
                  />
                </div>
                {errors.cpf && <p className="text-xs text-red-600 ml-1">{errors.cpf.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 ml-1">WhatsApp (Celular)</label>
                <div className="relative group">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-600 transition-colors" />
                  <input
                    {...register('telefone')}
                    type="text"
                    placeholder="(00) 00000-0000"
                    onChange={(e) => {
                      const formatado = formatarTelefone(e.target.value);
                      setValue('telefone', formatado);
                    }}
                    className={clsx(
                      "w-full h-12 pl-12 pr-4 rounded-xl border bg-white outline-none transition-all",
                      errors.telefone ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-gray-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50"
                    )}
                  />
                </div>
                {errors.telefone && <p className="text-xs text-red-600 ml-1">{errors.telefone.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 ml-1">CEP (Localização)</label>
                <div className="relative group">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-600 transition-colors" />
                  <input
                    {...register('cep')}
                    type="text"
                    placeholder="00000-000"
                    onChange={(e) => {
                      const formatado = formatarCEP(e.target.value);
                      setValue('cep', formatado);
                    }}
                    className={clsx(
                      "w-full h-12 pl-12 pr-4 rounded-xl border bg-white outline-none transition-all",
                      errors.cep ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-gray-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50"
                    )}
                  />
                </div>
                {errors.cep && <p className="text-xs text-red-600 ml-1">{errors.cep.message}</p>}
              </div>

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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <PasswordInput 
                label="Senha de Acesso"
                register={register('senha')}
                error={errors.senha?.message}
                value={valorSenha}
                showStrength
              />
              <PasswordInput 
                label="Confirmar Senha"
                register={register('senhaConfirmacao')}
                error={errors.senhaConfirmacao?.message}
              />
            </div>

            <div className="flex items-start gap-2 ml-1">
              <input
                {...register('termos')}
                type="checkbox"
                id="termos"
                className="mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600"
              />
              <label htmlFor="termos" className="text-sm text-gray-600 select-none cursor-pointer">
                Eu aceito os <Link href="/termos" className="text-emerald-600 font-bold hover:underline">Termos de Uso</Link> e a <Link href="/privacidade" className="text-emerald-600 font-bold hover:underline">Política de Privacidade</Link>.
              </label>
            </div>
            {errors.termos && <p className="text-xs text-red-600 ml-1">{errors.termos.message}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 bg-zinc-900 text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-zinc-200 hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-70 active:scale-95"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  Criar minha conta agora
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon: Icon, title, description }: any) {
  return (
    <div className="flex gap-4">
      <div className="h-10 w-10 shrink-0 rounded-xl bg-blue-500/20 flex items-center justify-center">
        <Icon className="h-5 w-5 text-blue-100" />
      </div>
      <div>
        <p className="font-bold text-white text-sm">{title}</p>
        <p className="text-blue-100 text-xs">{description}</p>
      </div>
    </div>
  );
}
