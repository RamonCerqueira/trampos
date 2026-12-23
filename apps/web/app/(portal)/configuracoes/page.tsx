'use client';

import { useState, useEffect } from 'react';
import {
  Shield,
  Bell,
  CreditCard,
  UserX,
  Lock,
  Smartphone,
  Mail,
  ChevronRight,
  Loader2,
  AlertTriangle,
  LogOut,
  PlusCircle,
  X,
  Activity,
  Laptop,
  CheckCircle2,
  Trash2,
  Download,
  ArrowUpRight,
  ArrowDownLeft,
  Key,
  Star,
  Zap,
  Fingerprint,
  Wallet,
  TrendingUp,
  Clock,
  Banknote,
  ShieldCheck,
  Settings2,
  Target
} from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { PasswordInput } from '../../_components/PasswordInput';
import { Botao } from '../../_components/Botao';
import { clsx } from 'clsx';
import { useRouter } from 'next/navigation';

// Components
import { ModalCartao } from '../../_components/ModalCartao';
import { TabButton } from '../../_components/TabButton';
import { ToggleItem } from '../../_components/ToggleItem';
import { AlertaFeedback } from '@/_components/AlertaFeedback';

type Tab = 'seguranca' | 'notificacoes' | 'financeiro' | 'conta';

export default function ConfiguracoesPage() {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<Tab>('seguranca');
  const [loading, setLoading] = useState(false);
  const [saldo, setSaldo] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [showModalCartao, setShowModalCartao] = useState(false);
  const [cartoes, setCartoes] = useState<any[]>([]);
  const [transacoes, setTransacoes] = useState<any[]>([]);
  const [pixType, setPixType] = useState('cpf');
  const [pixKey, setPixKey] = useState('');
  const [saqueAutomatico, setSaqueAutomatico] = useState(false);
  const [valorMinimoSaque, setValorMinimoSaque] = useState('50');
  
  const [sessions, setSessions] = useState([
    { id: '1', device: 'Windows Desktop', location: 'São Paulo, Brasil', status: 'Sessão Atual', icon: Laptop, current: true, ip: '189.121.xx.xx' },
    { id: '2', device: 'iPhone 15 Pro', location: 'Rio de Janeiro, Brasil', status: 'Ativo há 2h', icon: Smartphone, current: false, ip: '177.42.xx.xx' },
  ]);
  
  const router = useRouter();

  useEffect(() => {
    async function loadData() {
      try {
        const [userData, balanceData, txData] = await Promise.all([
          apiFetch<any>('/api/usuarios/me'),
          apiFetch<any>('/api/carteira/saldo'),
          apiFetch<any[]>('/api/carteira/transacoes')
        ]);

        setUser(userData);
        setSaldo(balanceData.saldo);
        setTransacoes(txData || []);
        
        if (userData.pixKey) setPixKey(userData.pixKey);
        setSaqueAutomatico(userData.saqueAutomatico || false);
        if (userData.valorMinimoSaque) setValorMinimoSaque(userData.valorMinimoSaque.toString());
      } catch (e) {
        console.error('Erro ao carregar dados:', e);
      }
    }
    loadData();
  }, []);

  const isCliente = user?.tipo === 'CLIENTE';
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmaSenha, setConfirmaSenha] = useState('');
  
  const [notificacoes, setNotificacoes] = useState({
    push: true,
    email: true,
    sms: false
  });

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenha !== confirmaSenha) {
      setErro('As senhas não coincidem');
      return;
    }
    setLoading(true); setErro(null); setSucesso(null);
    try {
      await apiFetch('/api/usuarios/seguranca/senha', {
        method: 'PATCH',
        body: JSON.stringify({ senhaAtual, novaSenha }),
      });
      setSucesso('Senha atualizada com sucesso.');
      setSenhaAtual(''); setNovaSenha(''); setConfirmaSenha('');
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateFinanceiro = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setErro(null);
    try {
      await apiFetch('/api/carteira/configuracoes/pix', {
        method: 'PATCH',
        body: JSON.stringify({ pixKey, pixType, saqueAutomatico, valorMinimoSaque: Number(valorMinimoSaque) }),
      });
      setSucesso('Configurações financeiras sincronizadas.');
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    document.cookie = 'token=; Max-Age=0; path=/;';
    router.push('/login');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-12 w-12 text-emerald-500 animate-spin" />
        <p className="text-zinc-500 font-black text-[10px] uppercase tracking-[0.4em]">Sincronizando Sistema...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-40">
      <ModalCartao aberto={showModalCartao} aoFechar={() => setShowModalCartao(false)} aoSalvar={(card) => setCartoes([...cartoes, card])} />

      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 -right-24 w-80 h-80 bg-blue-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-7xl mx-auto pt-12 px-6 relative z-10">
        
        {/* Elite Header Banner */}
        <div className="bg-gradient-to-br from-zinc-900 to-black p-12 rounded-[3rem] border border-white/5 mb-12 relative overflow-hidden group shadow-2xl">
          <div className="absolute top-0 right-0 p-12 opacity-5 group-hover:scale-110 transition-transform duration-1000">
            <Fingerprint className="h-48 w-48 text-emerald-500" />
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-8">
              <div className="h-28 w-28 rounded-[2.5rem] bg-zinc-800 border-[6px] border-zinc-900 shadow-2xl flex items-center justify-center overflow-hidden">
                {user.fotoUrl ? <img src={user.fotoUrl} alt={user.nome} className="h-full w-full object-cover" /> : <UserX className="h-12 w-12 text-zinc-600" />}
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">{user.nome}</h1>
                  <div className="px-3 py-1 rounded-full bg-emerald-500 text-zinc-950 text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20">Elite</div>
                </div>
                <p className="text-zinc-500 font-bold text-xs uppercase tracking-[0.2em]">{user.tipo === 'EXECUTOR' ? 'Especialista em Missões' : 'Contratante de Elite'}</p>
              </div>
            </div>
            
            <div className="flex gap-4">
              <div className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10 text-center min-w-[120px]">
                <p className="text-3xl font-black tracking-tighter text-emerald-500 leading-none">{user.reputacao?.toFixed(1) || '5.0'}</p>
                <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-2">Reputação</p>
              </div>
              <div className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10 text-center min-w-[120px]">
                <p className="text-3xl font-black tracking-tighter text-blue-500 leading-none">{user.nivel || 1}</p>
                <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-2">Nível Pro</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Sidebar */}
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-600 px-4 mb-6">Configurações</h2>
            <TabButton active={activeTab === 'seguranca'} onClick={() => setActiveTab('seguranca')} icon={Lock} label="Segurança" />
            <TabButton active={activeTab === 'notificacoes'} onClick={() => setActiveTab('notificacoes')} icon={Bell} label="Alertas" />
            <TabButton active={activeTab === 'financeiro'} onClick={() => setActiveTab('financeiro')} icon={CreditCard} label="Financeiro" />
            <TabButton active={activeTab === 'conta'} onClick={() => setActiveTab('conta')} icon={Zap} label="Operações" />
            
            <div className="mt-12 pt-8 border-t border-white/5">
              <button onClick={handleLogout} className="flex items-center justify-between w-full p-5 rounded-2xl text-red-500/60 font-black uppercase tracking-[0.2em] text-[10px] hover:text-red-500 hover:bg-red-500/5 transition-all group">
                Encerrar Sessão
                <LogOut className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-9 space-y-8">
            {/* Feedback HUD */}
            <div className="relative">
              {erro && <AlertaFeedback mensagem={erro} tipo="erro" aoFechar={() => setErro(null)} />}
              {sucesso && <AlertaFeedback mensagem={sucesso} tipo="sucesso" aoFechar={() => setSucesso(null)} />}
            </div>

            {activeTab === 'seguranca' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in zoom-in-95 duration-500">
                <div className="bg-zinc-900/50 backdrop-blur-2xl p-10 rounded-[3rem] border border-white/5 space-y-10 shadow-2xl">
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black tracking-tighter uppercase">Senha</h3>
                    <div className="h-1 w-12 bg-emerald-500 rounded-full" />
                  </div>
                  <form onSubmit={handleUpdatePassword} className="space-y-6">
                    <PasswordInput label="Senha Atual" register={{ onChange: (e: any) => setSenhaAtual(e.target.value), value: senhaAtual }} />
                    <PasswordInput label="Nova Senha" register={{ onChange: (e: any) => setNovaSenha(e.target.value), value: novaSenha }} showStrength />
                    <PasswordInput label="Confirmar" register={{ onChange: (e: any) => setConfirmaSenha(e.target.value), value: confirmaSenha }} />
                    <Botao loading={loading} variante="esmeralda" className="w-full h-14 rounded-2xl">Atualizar</Botao>
                  </form>
                </div>

                <div className="bg-zinc-900/50 backdrop-blur-2xl p-10 rounded-[3rem] border border-white/5 space-y-10 shadow-2xl">
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black tracking-tighter uppercase">Dispositivos</h3>
                    <div className="h-1 w-12 bg-blue-500 rounded-full" />
                  </div>
                  <div className="space-y-4">
                    {sessions.map((s) => (
                      <div key={s.id} className={clsx(
                        "p-6 rounded-3xl border transition-all flex items-center justify-between",
                        s.current ? "bg-emerald-500/10 border-emerald-500/20 shadow-inner" : "bg-white/5 border-white/5"
                      )}>
                        <div className="flex items-center gap-5">
                          <div className={clsx("h-12 w-12 rounded-2xl flex items-center justify-center", s.current ? "bg-emerald-500 text-zinc-950" : "bg-white/10 text-zinc-500")}>
                            <s.icon className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="font-black text-white uppercase tracking-tight text-xs">{s.device}</p>
                            <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">{s.location} • {s.ip}</p>
                          </div>
                        </div>
                        {s.current ? <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> : <button className="text-zinc-600 hover:text-red-500 transition-colors"><Trash2 className="h-4 w-4" /></button>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'financeiro' && (
              <div className="space-y-8 animate-in zoom-in-95 duration-500 max-w-4xl mx-auto">
                {!isCliente ? (
                  <div className="space-y-8">
                    {/* Real Balance Header */}
                    <div className="bg-zinc-900/50 backdrop-blur-3xl p-12 rounded-[3.5rem] border border-white/5 shadow-2xl relative overflow-hidden group">
                       <div className="absolute top-0 right-0 p-12 opacity-5 group-hover:rotate-12 transition-transform duration-1000">
                          <Wallet className="h-48 w-48" />
                       </div>
                       <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                          <div className="space-y-2">
                             <p className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-500">Saldo Disponível</p>
                             <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-emerald-500 tracking-tighter uppercase">R$</span>
                                <h2 className="text-7xl font-black tracking-tighter uppercase leading-none">
                                  {saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </h2>
                             </div>
                          </div>
                          <div className="flex flex-col gap-4 w-full md:w-auto">
                             <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                                <Clock className="h-5 w-5 text-emerald-500" />
                                <div>
                                   <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest leading-none">Status de Saque</p>
                                   <p className="text-sm font-black text-white tracking-tight uppercase mt-1">
                                      {saldo > 0 ? 'Próximo Saque: Hoje' : 'Aguardando Ganhos'}
                                   </p>
                                </div>
                             </div>
                          </div>
                       </div>
                    </div>

                    {/* New Professional Auto-Withdrawal Panel */}
                    <div className="bg-zinc-900/50 backdrop-blur-3xl p-12 rounded-[3.5rem] border border-white/5 space-y-12 shadow-xl">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="space-y-2">
                          <h3 className="text-3xl font-black tracking-tighter uppercase leading-none">Saque Automático</h3>
                          <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.3em]">Automação Bancária de Elite</p>
                        </div>
                        
                        {/* Professional Toggle Switch */}
                        <div 
                          onClick={() => setSaqueAutomatico(!saqueAutomatico)}
                          className={clsx(
                            "relative w-24 h-12 rounded-full cursor-pointer transition-all duration-500 p-1.5",
                            saqueAutomatico ? "bg-emerald-500" : "bg-zinc-800"
                          )}
                        >
                          <div className={clsx(
                            "h-9 w-9 rounded-full bg-white shadow-lg transition-all duration-500 flex items-center justify-center",
                            saqueAutomatico ? "translate-x-12" : "translate-x-0"
                          )}>
                             {saqueAutomatico ? <Zap className="h-4 w-4 text-emerald-500" /> : <Settings2 className="h-4 w-4 text-zinc-400" />}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="space-y-6">
                            <div className="space-y-3">
                               <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Limite para Transferência</label>
                               <div className="relative group">
                                  <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-lg text-emerald-500">R$</span>
                                  <input 
                                    type="number" 
                                    value={valorMinimoSaque}
                                    onChange={(e) => setValorMinimoSaque(e.target.value)}
                                    className="w-full h-16 pl-16 pr-6 rounded-2xl bg-white/5 border border-white/5 outline-none focus:border-emerald-500 transition-all font-black text-xl tracking-tight text-white"
                                  />
                               </div>
                               <p className="text-[9px] text-zinc-500 font-medium px-2">O sistema disparará o saque sempre que seu saldo ultrapassar este valor.</p>
                            </div>
                         </div>

                         <div className="p-8 rounded-[2.5rem] bg-white/[0.03] border border-white/5 space-y-4">
                            <div className="flex items-center gap-3 text-emerald-500">
                               <ShieldCheck className="h-6 w-6 shadow-[0_0_10px_rgba(16,185,129,0.3)]" />
                               <h4 className="text-xs font-black uppercase tracking-widest">Protocolo de Segurança</h4>
                            </div>
                            <p className="text-[10px] text-zinc-400 font-medium leading-relaxed">
                               A varredura ocorre diariamente às 04:00 AM. Caso o limite seja atingido, os fundos são enviados instantaneamente para a chave configurada abaixo.
                            </p>
                            <div className="flex items-center gap-2 pt-2">
                               <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                               <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Sistema Operacional</p>
                            </div>
                         </div>
                      </div>
                    </div>

                    {/* Enhanced Destination HUD */}
                    <div className="bg-zinc-900/50 backdrop-blur-3xl p-12 rounded-[3.5rem] border border-white/5 space-y-10 shadow-xl">
                      <div className="flex justify-between items-center">
                        <div className="space-y-2">
                          <h3 className="text-3xl font-black tracking-tighter uppercase leading-none">Destino de Recebimento</h3>
                          <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.3em]">Sincronização de Gateway</p>
                        </div>
                        <Banknote className="h-8 w-8 text-zinc-800" />
                      </div>

                      <form onSubmit={handleUpdateFinanceiro} className="space-y-8">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {['cpf', 'email', 'telefone', 'aleatoria'].map(t => (
                            <button 
                              key={t} 
                              type="button" 
                              onClick={() => setPixType(t)} 
                              className={clsx(
                                "py-5 rounded-2xl border-2 text-[10px] font-black uppercase tracking-widest transition-all", 
                                pixType === t ? "border-emerald-500 bg-emerald-500/10 text-emerald-500" : "border-white/5 bg-white/5 text-zinc-600 hover:border-white/10"
                              )}
                            >
                               {t}
                            </button>
                          ))}
                        </div>
                        
                        <div className="flex flex-col md:flex-row gap-4">
                           <div className="flex-1 relative group">
                             <input 
                               type="text" 
                               value={pixKey} 
                               onChange={(e) => setPixKey(e.target.value)} 
                               placeholder={`Digite sua chave ${pixType.toUpperCase()}`} 
                               className="w-full h-20 px-10 rounded-[1.5rem] bg-white/5 border border-white/5 outline-none focus:border-emerald-500 transition-all font-black text-sm uppercase tracking-widest text-white placeholder:text-zinc-800" 
                             />
                             <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-3">
                                <div className="h-10 w-[1px] bg-white/10"></div>
                                <Key className="h-6 w-6 text-zinc-800 group-focus-within:text-emerald-500 transition-colors" />
                             </div>
                           </div>
                           <Botao loading={loading} variante="esmeralda" className="h-20 px-12 rounded-[1.5rem] text-sm">
                             Sincronizar Central
                           </Botao>
                        </div>
                      </form>

                      {pixKey && (
                        <div className="flex items-center gap-4 p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 animate-in fade-in duration-700">
                           <div className="h-10 w-10 rounded-xl bg-emerald-500 flex items-center justify-center text-zinc-950">
                              <Target className="h-6 w-6" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest leading-none">Chave Verificada</p>
                              <p className="text-sm font-black text-white mt-1 uppercase tracking-tight">{pixKey}</p>
                           </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-zinc-900/50 backdrop-blur-2xl p-12 rounded-[3.5rem] border border-white/5 text-center space-y-8">
                     <CreditCard className="h-20 w-20 text-zinc-800 mx-auto" />
                     <h3 className="text-3xl font-black uppercase tracking-tighter">Pagamentos</h3>
                     <Botao onClick={() => setShowModalCartao(true)} variante="esmeralda" className="h-16 px-12 rounded-2xl">Adicionar Cartão de Crédito</Botao>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notificacoes' && (
              <div className="max-w-3xl space-y-8 animate-in zoom-in-95 duration-500">
                <div className="bg-zinc-900/50 backdrop-blur-2xl p-12 rounded-[3rem] border border-white/5 space-y-12 shadow-2xl">
                  <div className="space-y-2">
                    <h3 className="text-3xl font-black tracking-tighter uppercase leading-none">Comunicação</h3>
                    <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.3em]">Alertas Táticos</p>
                  </div>
                  <div className="grid gap-6">
                    <ToggleItem icon={Smartphone} title="Notificações Push" desc="Alertas instantâneos no dispositivo." active={notificacoes.push} onToggle={() => setNotificacoes({...notificacoes, push: !notificacoes.push})} />
                    <ToggleItem icon={Mail} title="E-mails Operacionais" desc="Comprovantes e relatórios de fluxo." active={notificacoes.email} onToggle={() => setNotificacoes({...notificacoes, email: !notificacoes.email})} />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'conta' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in zoom-in-95 duration-500">
                <div className="bg-zinc-900/50 backdrop-blur-2xl p-10 rounded-[3rem] border border-white/5 space-y-8 shadow-2xl">
                  <h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Dados</h3>
                  <button className="w-full p-6 rounded-3xl bg-white/5 border border-white/5 flex items-center justify-between group hover:bg-emerald-500/10 hover:border-emerald-500/20 transition-all">
                    <div className="flex items-center gap-5">
                      <div className="h-12 w-12 rounded-2xl bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-emerald-500 transition-colors">
                        <Download className="h-6 w-6" />
                      </div>
                      <div className="text-left">
                        <p className="font-black text-white uppercase tracking-tight text-xs">Exportar Manifesto</p>
                        <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Download de todos os logs</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-700 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

                <div className="bg-red-500/5 backdrop-blur-2xl p-10 rounded-[3rem] border border-red-500/10 space-y-8 shadow-2xl">
                  <h3 className="text-2xl font-black tracking-tighter uppercase text-red-500">Zona de Perigo</h3>
                  <p className="text-[10px] font-bold text-red-600/60 uppercase tracking-widest leading-relaxed italic">Ações irreversíveis de encerramento de acesso.</p>
                  <Botao variante="perigo" className="w-full h-16 rounded-2xl">Eliminar Conta de Elite</Botao>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
