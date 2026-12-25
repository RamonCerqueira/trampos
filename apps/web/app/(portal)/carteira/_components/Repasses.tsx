'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { apiFetch } from '../../../_lib/api';

const url = '/api/carteira/connect';
const rotulos: Record<string, string> = {
  RESERVADO: 'Reservado para envio',
  TRANSFERIDO: 'Enviado à conta Stripe',
  DEVOLVIDO: 'Devolvido à carteira',
  REVISAO: 'Em análise',
};
type Conta = {
  verificado: boolean;
  pronto: boolean;
  conectado: boolean;
  automatico: boolean;
  disponivel: number;
  minimo: number;
  historico: {
    id: string;
    centavos: number;
    estado: string;
    criadoEm: string;
  }[];
};
const moeda = (valor: number) =>
  (valor / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function Repasses({ atualizar }: { atualizar: () => Promise<void> }) {
  const [dados, setDados] = useState<Conta>();
  const [senha, setSenha] = useState('');
  const [valor, setValor] = useState('');
  const [minimo, setMinimo] = useState('50');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const pedido = useRef('');
  const carregar = useCallback(async () => {
    try {
      const d = await apiFetch<Conta>(url);
      setDados(d);
      setMinimo(String(d.minimo / 100));
    } catch {
      setAviso('Não foi possível consultar os repasses. Atualize a página.');
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);
  async function executar(acao: string) {
    if (!senha) {
      setAviso('Digite sua senha do Trampos para confirmar.');
      return;
    }
    if (ocupado) return;
    setOcupado(true);
    setAviso('');
    try {
      if (acao === 'sacar' && !pedido.current)
        pedido.current = crypto.randomUUID();
      const resposta = await apiFetch<{
        url?: string;
        estado?: string;
        mensagem?: string;
      }>(url, {
        method: 'POST',
        body: JSON.stringify({
          acao,
          senha,
          automatico: !dados?.automatico,
          minimo: Math.round(Number(minimo) * 100),
          id: pedido.current,
          centavos: Math.round(Number(valor) * 100),
        }),
      });
      if (resposta.url) {
        window.location.assign(resposta.url);
        return;
      }
      setAviso(
        resposta.estado ? rotulos[resposta.estado] : (resposta.mensagem ?? ''),
      );
      setValor('');
      pedido.current = '';
      await Promise.all([carregar(), atualizar()]);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Falha no repasse.');
    } finally {
      setSenha('');
      setOcupado(false);
    }
  }
  const campo =
    'block rounded-xl border border-slate-400/40 bg-transparent px-3 py-2 mt-1 w-full';
  const botao =
    'rounded-xl bg-emerald-400 text-slate-950 px-4 py-3 font-bold disabled:opacity-50';
  return (
    <section
      id="repasses"
      className="scroll-mt-24 rounded-3xl p-6 bg-white dark:bg-[#101D30] space-y-4 text-sm"
    >
      <h2 className="font-bold text-lg">Repasses bancários · Stripe Connect</h2>
      <p>
        Somente ganhos de missões podem ser enviados ao banco. Após a
        transferência à conta Stripe, acompanhe o prazo e o crédito bancário no
        painel da Stripe.
      </p>
      {dados &&
        (!dados.verificado ? (
          <a className="text-emerald-600 underline" href="/perfil/verificar">
            Verificar identidade para receber
          </a>
        ) : (
          <>
            <p className="font-semibold">
              Disponível para repasse · {moeda(dados.disponivel)}
            </p>
            <label className="block max-w-sm">
              Senha do Trampos para confirmar
              <input
                className={campo}
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </label>
            {!dados.pronto ? (
              <button
                className={botao}
                disabled={ocupado}
                onClick={() => executar('cadastro')}
              >
                {dados.conectado
                  ? 'Continuar cadastro na Stripe'
                  : 'Cadastrar conta bancária na Stripe'}
              </button>
            ) : (
              <>
                <div className="flex flex-wrap items-end gap-3">
                  <label>
                    Valor do repasse (R$)
                    <input
                      className={campo}
                      type="number"
                      min="20"
                      step="0.01"
                      value={valor}
                      onChange={(e) => {
                        setValor(e.target.value);
                        pedido.current = '';
                      }}
                    />
                  </label>
                  <button
                    className={botao}
                    disabled={
                      ocupado ||
                      Number(valor) < 20 ||
                      Math.round(Number(valor) * 100) > dados.disponivel
                    }
                    onClick={() => executar('sacar')}
                  >
                    Transferir para Stripe
                  </button>
                  <button
                    className="underline p-2"
                    disabled={ocupado}
                    onClick={() => executar('painel')}
                  >
                    Abrir painel da Stripe
                  </button>
                </div>
                <p>
                  O repasse automático envia todos os ganhos disponíveis
                  diariamente às 04h de Brasília quando atingirem o mínimo
                  escolhido.
                </p>
              </>
            )}
            {(dados.pronto || dados.automatico) && (
              <div className="flex flex-wrap gap-3 items-end">
                <label>
                  Mínimo automático (R$)
                  <input
                    className={campo}
                    disabled={dados.automatico}
                    type="number"
                    step="0.01"
                    min="20"
                    value={minimo}
                    onChange={(e) => setMinimo(e.target.value)}
                  />
                </label>
                <button
                  disabled={
                    ocupado || (!dados.automatico && Number(minimo) < 20)
                  }
                  className={botao}
                  onClick={() => executar('programar')}
                >
                  {dados.automatico ? 'Desativar' : 'Ativar'} repasse automático
                </button>
              </div>
            )}
          </>
        ))}
      <p role="status" className="font-semibold">
        {ocupado ? 'Aguarde…' : aviso}
      </p>
      {dados?.historico.map((h) => (
        <p key={h.id}>
          {new Date(h.criadoEm).toLocaleDateString('pt-BR')} ·{' '}
          {moeda(h.centavos)} · {rotulos[h.estado]}
        </p>
      ))}
    </section>
  );
}
