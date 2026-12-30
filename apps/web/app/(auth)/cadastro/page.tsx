'use client';

import { Building2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  UserCircle,
  Phone,
  MapPin,
  ArrowLeft,
} from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { clsx } from 'clsx';
import { PasswordInput } from '../../_components/PasswordInput';
import { BrandLogo } from '../../_components/BrandLogo';
import { AlertaErro } from '../../_components/AlertaErro';

const schema = z
  .object({
    nome: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
    email: z.string().min(1, 'O e-mail é obrigatório').email('E-mail inválido'),
    cpf: z.string().min(14, 'O CPF deve estar completo (000.000.000-00)'),
    telefone: z.string().min(14, 'O telefone deve estar completo'),
    cep: z.string().min(9, 'O CEP deve estar completo'),
    senha: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .regex(/[A-Z]/, 'Deve conter uma letra maiúscula')
      .regex(/[0-9]/, 'Deve conter um número')
      .regex(/[^A-Za-z0-9]/, 'Deve conter um símbolo'),
    senhaConfirmacao: z.string(),
    tipo: z.enum(['CLIENTE', 'EXECUTOR'], {
      message: 'Selecione o tipo de conta',
    }),
    termos: z.boolean().refine((v) => v === true, 'Você deve aceitar os termos'),
  })
  .refine((data) => data.senha === data.senhaConfirmacao, {
    message: 'As senhas não coincidem',
    path: ['senhaConfirmacao'],
  });

const formatarCPF = (valor: string) =>
  valor
    .replace(/\D/g, '')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1');

const formatarTelefone = (valor: string) =>
  valor
    .replace(/\D/g, '')
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{4})\d+?$/, '$1');

const formatarCEP = (valor: string) =>
  valor
    .replace(/\D/g, '')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{3})\d+?$/, '$1');

type Formulario = z.infer<typeof schema>;

export default function CadastroPage() {
  const router = useRouter();
  const [empresa,setEmpresa]=useState(false);
  useEffect(()=>{setEmpresa(new URLSearchParams(location.search).get('tipo')==='empresa')},[]);
  const login=empresa?'/login?voltar=%2Fempresas':'/login';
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

      router.push(login);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Falha ao criar conta. Tente novamente.';
      setErro(msg);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#091321] text-[#F5F8FC]">
      {/* Lado Esquerdo: Identidade */}
      <div className="hidden lg:flex lg:w-[38%] bg-[#0B1626] border-r border-white/10 p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#16C784]/12 rounded-full blur-[110px] pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#54F5B0]/8 rounded-full blur-[120px] pointer-events-none" />

        <Link href="/" className="relative z-10 w-fit">
          <BrandLogo size="md" tone="light" />
        </Link>

        <div className="relative z-10 space-y-8">
          <h2 className="text-4xl font-black leading-tight tracking-tight text-[#F5F8FC]">
            Comece no ecossistema de{' '}
            <span className="text-[#16C784]">trabalho local</span>.
          </h2>
          <div className="space-y-5">
            <Feature
              icon={ShieldCheck}
              title="Pagamento em Escrow"
              description="Saldo protegido antes da execução até a confirmação da entrega."
            />
            <Feature
              icon={Briefcase}
              title="Missões por Proximidade"
              description="Filtros por categoria, urgência e localização na sua região."
            />
            <Feature
              icon={UserCircle}
              title="Programa Elite (5%)"
              description="Agentes verificados via KYC pagam metade da taxa padrão."
            />
          </div>
        </div>

        <p className="relative z-10 text-[#64748B] font-semibold text-xs">
          © {new Date().getFullYear()} Missão Cumprida (Trampos)
        </p>
      </div>

      {/* Lado Direito: Formulário Limpo e Alinhado */}
      <div className="w-full lg:w-[62%] flex items-center justify-center p-6 sm:p-10 lg:p-14 overflow-y-auto">
        <div className="w-full max-w-xl space-y-7">
          <div className="flex items-center justify-between lg:hidden">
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

          <div className="space-y-1.5">
            <h1 className="text-3xl font-black text-[#F5F8FC] tracking-tight">Criar sua conta</h1>
            <p className="text-sm text-[#8290A5]">
              Já tem uma conta?{' '}
              <Link href={login} className="text-[#54F5B0] font-bold hover:underline">
                Fazer login
              </Link>
            </p>
          </div>

          <div className="p-6 sm:p-8 rounded-3xl bg-[#101D30]/90 border border-white/10 shadow-2xl space-y-6">
            <AlertaErro erro={erro} aoFechar={() => setErro(null)} />

            <form className="space-y-5" onSubmit={handleSubmit(aoEnviar)} method="POST">
              {/* Seleção de Perfil */}
              <div className="grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => {setEmpresa(false);setValue('tipo', 'CLIENTE')}}
                  className={clsx(
                    'flex items-center gap-3.5 p-4 rounded-2xl border transition-all text-left',
                    !empresa && tipoSelecionado === 'CLIENTE'
                      ? 'border-[#16C784] bg-[#16C784]/12 text-[#F5F8FC]'
                      : 'border-white/10 bg-[#091321]/70 text-[#8290A5] hover:border-white/20'
                  )}
                >
                  <div
                    className={clsx(
                      'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
                      !empresa && tipoSelecionado === 'CLIENTE'
                        ? 'bg-[#16C784] text-[#091321]'
                        : 'bg-white/5 text-[#8290A5]'
                    )}
                  >
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-xs uppercase tracking-wider">Sou Cliente</p>
                    <p className="text-[11px] text-[#8290A5]">Quero contratar</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {setEmpresa(false);setValue('tipo', 'EXECUTOR')}}
                  className={clsx(
                    'flex items-center gap-3.5 p-4 rounded-2xl border transition-all text-left',
                    tipoSelecionado === 'EXECUTOR'
                      ? 'border-[#16C784] bg-[#16C784]/12 text-[#F5F8FC]'
                      : 'border-white/10 bg-[#091321]/70 text-[#8290A5] hover:border-white/20'
                  )}
                >
                  <div
                    className={clsx(
                      'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
                      tipoSelecionado === 'EXECUTOR'
                        ? 'bg-[#16C784] text-[#091321]'
                        : 'bg-white/5 text-[#8290A5]'
                    )}
                  >
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-xs uppercase tracking-wider">Sou Agente</p>
                    <p className="text-[11px] text-[#8290A5]">Quero realizar</p>
                  </div>
                </button>
                <button type="button" aria-pressed={empresa} onClick={()=>{setEmpresa(true);setValue('tipo','CLIENTE')}} className={'col-span-full rounded-2xl border flex items-center gap-3 p-4 text-left '+(empresa?'border-[#54F5B0] bg-[#54F5B0]/10 text-[#54F5B0]':'border-white/10 text-white')}>
                  <Building2 size={22}/><span><strong className="block uppercase text-xs tracking-wider">Sou empresa</strong><span className="text-xs text-[#abb8cb]">Quero contratar para diárias e cobrir folgas da escala 5x2</span></span>
                </button>
                {empresa && <p className="col-span-full text-sm text-[#c4d2e6]">Etapa 1 de 2 · Crie a conta do responsável. Depois de entrar, cadastre o CNPJ, o comprovante e a unidade. A publicação é liberada após aprovação.</p>}
              </div>

              {/* Linha 1: Nome + CPF */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1] ml-1">
                    {empresa?'Nome do responsável':'Nome Completo'}
                  </label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8290A5] group-focus-within:text-[#16C784] transition-colors" />
                    <input
                      {...register('nome')}
                      type="text"
                      placeholder="Seu nome completo"
                      className={clsx(
                        'w-full h-12 pl-11 pr-4 rounded-xl border bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] text-sm outline-none transition-all',
                        errors.nome
                          ? 'border-red-500/60 focus:ring-2 focus:ring-red-500/20'
                          : 'border-white/10 focus:border-[#16C784] focus:ring-2 focus:ring-[#16C784]/20'
                      )}
                    />
                  </div>
                  {errors.nome && <p className="text-xs text-red-400 ml-1">{errors.nome.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1] ml-1">
                    {empresa?'CPF do responsável':'CPF'}
                  </label>
                  <div className="relative group">
                    <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8290A5] group-focus-within:text-[#16C784] transition-colors" />
                    <input
                      {...register('cpf')}
                      type="text"
                      placeholder="000.000.000-00"
                      onChange={(e) => setValue('cpf', formatarCPF(e.target.value))}
                      className={clsx(
                        'w-full h-12 pl-11 pr-4 rounded-xl border bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] text-sm outline-none transition-all',
                        errors.cpf
                          ? 'border-red-500/60 focus:ring-2 focus:ring-red-500/20'
                          : 'border-white/10 focus:border-[#16C784] focus:ring-2 focus:ring-[#16C784]/20'
                      )}
                    />
                  </div>
                  {errors.cpf && <p className="text-xs text-red-400 ml-1">{errors.cpf.message}</p>}
                </div>
              </div>

              {/* Linha 2: WhatsApp + CEP */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1] ml-1">
                    WhatsApp
                  </label>
                  <div className="relative group">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8290A5] group-focus-within:text-[#16C784] transition-colors" />
                    <input
                      {...register('telefone')}
                      type="text"
                      placeholder="(00) 00000-0000"
                      onChange={(e) => setValue('telefone', formatarTelefone(e.target.value))}
                      className={clsx(
                        'w-full h-12 pl-11 pr-4 rounded-xl border bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] text-sm outline-none transition-all',
                        errors.telefone
                          ? 'border-red-500/60 focus:ring-2 focus:ring-red-500/20'
                          : 'border-white/10 focus:border-[#16C784] focus:ring-2 focus:ring-[#16C784]/20'
                      )}
                    />
                  </div>
                  {errors.telefone && (
                    <p className="text-xs text-red-400 ml-1">{errors.telefone.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1] ml-1">
                    CEP
                  </label>
                  <div className="relative group">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8290A5] group-focus-within:text-[#16C784] transition-colors" />
                    <input
                      {...register('cep')}
                      type="text"
                      placeholder="00000-000"
                      onChange={(e) => setValue('cep', formatarCEP(e.target.value))}
                      className={clsx(
                        'w-full h-12 pl-11 pr-4 rounded-xl border bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] text-sm outline-none transition-all',
                        errors.cep
                          ? 'border-red-500/60 focus:ring-2 focus:ring-red-500/20'
                          : 'border-white/10 focus:border-[#16C784] focus:ring-2 focus:ring-[#16C784]/20'
                      )}
                    />
                  </div>
                  {errors.cep && <p className="text-xs text-red-400 ml-1">{errors.cep.message}</p>}
                </div>
              </div>

              {/* Linha 3: E-mail (largura total para ótima leitura) */}
              <div className="space-y-1.5">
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

              {/* Linha 4: Senhas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PasswordInput
                  label="Senha de Acesso"
                  register={register('senha')}
                  error={errors.senha?.message}
                  value={valorSenha}
                  showStrength
                  dark
                />
                <PasswordInput
                  label="Confirmar Senha"
                  register={register('senhaConfirmacao')}
                  error={errors.senhaConfirmacao?.message}
                  dark
                />
              </div>

              {/* Termos */}
              <div className="space-y-1">
                <label
                  htmlFor="termos"
                  className="flex items-start gap-2.5 text-xs text-[#9AA8BD] select-none cursor-pointer"
                >
                  <input
                    {...register('termos')}
                    type="checkbox"
                    id="termos"
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#091321] accent-[#16C784]"
                  />
                  <span>
                    Concordo com as regras de uso, retenção em Escrow e política de privacidade da
                    plataforma{' '}
                    <Link href="/#seguranca" className="text-[#54F5B0] font-semibold hover:underline">
                      (saiba mais)
                    </Link>
                    .
                  </span>
                </label>
                {errors.termos && (
                  <p className="text-xs text-red-400 ml-1">{errors.termos.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-[#16C784] text-[#091321] rounded-2xl font-bold text-sm tracking-wide hover:bg-[#54F5B0] transition-all flex items-center justify-center gap-2 disabled:opacity-70 active:scale-[0.98] shadow-[0_16px_40px_-12px_rgba(22,199,132,0.5)]"
              >
                {isSubmitting ? (
                  <div className="h-5 w-5 border-2 border-[#091321]/30 border-t-[#091321] rounded-full animate-spin" />
                ) : (
                  <>
                    {empresa?'Criar conta do responsável':'Criar minha conta agora'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4 items-start">
      <div className="h-10 w-10 shrink-0 rounded-xl bg-[#16C784]/15 border border-[#16C784]/30 flex items-center justify-center">
        <Icon className="h-5 w-5 text-[#54F5B0]" />
      </div>
      <div>
        <p className="font-bold text-[#F5F8FC] text-sm">{title}</p>
        <p className="text-[#8290A5] text-xs leading-relaxed mt-0.5">{description}</p>
      </div>
    </div>
  );
}
