'use client';
import { useEffect, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
const Mapa = dynamic(() => import('./Mapa'), { ssr: false });
import { QRCodeSVG } from 'qrcode.react';
import {
  Building2,
  CalendarDays,
  MapPin,
  ArrowRight,
  Plus,
  CheckCircle2,
  Clock3,
} from 'lucide-react';
import { apiFetch } from '../../_lib/api';
import { planilha } from './planilha';
import './empresas.css';
const br = (v: number) =>
  (v / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const data = (v: string) =>
  new Date(v).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  });
const dia = (v: string) =>
  new Date(+new Date(v) - 10800000).toISOString().slice(0, 10);
const instante = (v: string) => new Date(v + '-03:00').toISOString();
const api = '/api/empresas';
const distancia = (a: any, b: any) =>
  Math.round(
    1110 *
      Math.hypot(
        a.lat - b.lat,
        (a.lng - b.lng) * Math.cos((b.lat * Math.PI) / 180),
      ),
  ) / 10;
const media = (n: number[]) =>
  n?.length
    ? (n.reduce((a, b) => a + b, 0) / n.length).toFixed(1) + ' ★'
    : 'Sem avaliações';
const nomeDia = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function gps(): Promise<any> {
  return new Promise((ok, erro) =>
    navigator.geolocation.getCurrentPosition(
      (p) =>
        ok({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          precisao: p.coords.accuracy,
        }),
      () => erro(Error('Permita o GPS e tente novamente.')),
      { enableHighAccuracy: true, timeout: 18000, maximumAge: 0 },
    ),
  );
}
function campo(
  label: string,
  name: string,
  type = 'text',
  value: any = '',
  optional = false,
) {
  return (
    <label>
      {label}
      <input
        type={type}
        name={name}
        defaultValue={value}
        required={!optional}
        step={type === 'number' ? 'any' : undefined}
        maxLength={150}
      />
    </label>
  );
}
function Local() {
  const [pos, set] = useState<any>({});
  return (
    <>
      <h3 className="col-span-full">Local de trabalho</h3>
      {campo('Unidade', 'filial')}
      {campo('Cidade e UF', 'cidade')}
      {campo('Endereço completo', 'endereco')}
      <button
        type="button"
        onClick={() =>
          gps()
            .then(set)
            .catch((x) => alert(x.message))
        }
      >
        Usar GPS desta unidade
      </button>
      {['lat', 'lng'].map((k) => (
        <label key={k}>
          {k === 'lat' ? 'Latitude' : 'Longitude'}
          <input
            required
            name={k}
            type="number"
            step="any"
            value={pos[k] ?? ''}
            onChange={(ev) => set({ ...pos, [k]: ev.target.value })}
          />
        </label>
      ))}
    </>
  );
}
const local = (f: any) => ({
  nome: f.filial,
  cidade: f.cidade,
  endereco: f.endereco,
  lat: +f.lat,
  lng: +f.lng,
});
function ordem(f: any, i = 0) {
  const shift = (h: string) =>
    new Date(+new Date(instante(f.dia + 'T' + h)) + i * 604800000);
  const ini = shift(f.de),
    fim = shift(f.ate);
  if (+fim < +ini) fim.setUTCDate(fim.getUTCDate() + 1);
  return {
    ...f,
    inicio: ini.toISOString(),
    fim: fim.toISOString(),
    centavos: Math.round(Number(String(f.valor).replace(',', '.')) * 100),
    necessarios: +f.necessarios,
    equipe: +f.equipe,
    unidade: +f.unidade,
    intervalo: +f.intervalo,
  };
}
const form = (ev: FormEvent<HTMLFormElement>) => {
  ev.preventDefault();
  return Object.fromEntries(new FormData(ev.currentTarget)) as any;
};
function Escala({ e, run }: { e: any; run: any }) {
  const [l, set] = useState<any[]>([]),
    [msg, aviso] = useState('');
  const [modo, mudar] = useState<'AVULSA' | 'ESCALA' | null>(null);
  const avulsa = modo === 'AVULSA';
  if (!modo)
    return (
      <section>
        <h2>Como quer publicar?</h2>
        <div className="grid md:grid-cols-2 gap-3 mt-4">
          <button aria-label="Vaga avulsa" onClick={() => mudar('AVULSA')}>
            <Clock3 />
            <span className="text-left">
              <strong>Vaga avulsa</strong>
              <span className="block font-normal text-sm">
                Uma única diária para uma ou mais pessoas.
              </span>
            </span>
          </button>
          <button
            aria-label="Cobertura de escala 5x2"
            onClick={() => mudar('ESCALA')}
          >
            <CalendarDays />
            <span className="text-left">
              <strong>Cobertura de escala 5x2</strong>
              <span className="block font-normal text-sm">
                Cubra folgas, repita por semana ou importe uma planilha.
              </span>
            </span>
          </button>
        </div>
      </section>
    );
  function preparar(rows: any[]) {
    if (
      rows.some(
        (v) =>
          !v.funcao ||
          v.necessarios <= v.equipe ||
          !v.centavos ||
          !e.unidades[v.unidade],
      )
    )
      throw Error('Confira o modelo e as vagas descobertas.');
    set(rows.map((v) => ({ ...v, modalidade: modo })));
    aviso('');
  }
  return (
    <section>
      <div className="linha">
        <h2>{avulsa ? 'Vaga avulsa' : 'Cobertura de escala 5x2'}</h2>
        <button
          onClick={() => {
            set([]);
            aviso('');
            mudar(null);
          }}
        >
          Trocar modalidade
        </button>
      </div>
      <p>
        Horários de Brasília.{' '}
        {avulsa
          ? 'Informe os dados da diária e o valor por pessoa.'
          : 'Informe o total necessário e quantas pessoas da equipe já estão escaladas. Repita o turno no mesmo dia da semana por até 60 semanas.'}
      </p>
      <form
        onChange={() => {
          set([]);
          aviso('');
        }}
        onSubmit={(ev) => {
          const f = form(ev);
          if (avulsa) {
            f.equipe = 0;
            f.semanas = 1;
          }
          if (
            !Number.isInteger(+f.semanas) ||
            +f.semanas < 1 ||
            +f.semanas > 60
          )
            return aviso('Informe de 1 a 60 semanas.');
          if (+f.necessarios <= +f.equipe)
            return aviso(
              'O total necessário deve superar a equipe já escalada.',
            );
          try {
            preparar(Array.from({ length: +f.semanas }, (_, i) => ordem(f, i)));
          } catch {
            aviso('Verifique os dados da escala.');
          }
        }}
      >
        <label>
          Unidade
          <select name="unidade">
            {e.unidades.map((x: any, i: number) => (
              <option key={i} value={i}>
                {i} · {x.nome}
              </option>
            ))}
          </select>
        </label>
        {campo('Função', 'funcao')}
        {campo('Data', 'dia', 'date')}
        {campo('Entrada', 'de', 'time')}
        {campo('Saída', 'ate', 'time')}
        {campo('Intervalo em minutos', 'intervalo', 'number', 60)}
        {campo(
          avulsa ? 'Quantidade de vagas' : 'Necessários',
          'necessarios',
          'number',
          1,
        )}
        {!avulsa && campo('Equipe própria', 'equipe', 'number', 0)}
        {campo('Valor bruto por pessoa (R$)', 'valor', 'number')}
        {!avulsa && campo('Semanas (incluindo esta)', 'semanas', 'number', 1)}
        <label>
          Contratação
          <select name="regime">
            {['CLT', 'Intermitente', 'Temporário via agência', 'Autônomo'].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
        {campo('Atividades', 'descricao')}
        {campo('Requisitos', 'requisitos', 'text', '', true)}
        {campo('Benefícios e transporte', 'beneficios', 'text', '', true)}
        <button className="prim">
          {avulsa ? 'Revisar vaga' : 'Calcular cobertura'}
        </button>
      </form>
      {!avulsa && (
        <details>
          <summary>Importar escala do Excel</summary>
          <p>
            Use a primeira planilha com os cabeçalhos do modelo. Mantenha data e
            horas como texto. Até 60 linhas.
          </p>
          <a
            download="modelo.csv"
            href={
              'data:text/csv;charset=utf-8,' +
              encodeURIComponent(
                '\uFEFFunidade;funcao;dia;de;ate;intervalo;necessarios;equipe;valor;regime;descricao;beneficios;requisitos\n0;Atendente;2027-05-12;08:00;17:00;60;5;3;180;CLT;Atendimento;Almoço;Experiência',
              )
            }
          >
            Baixar modelo CSV
          </a>
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={async (ev) => {
              set([]);
              try {
                const f = ev.target.files?.[0];
                if (f) preparar((await planilha(f)).map((row) => ordem(row)));
              } catch {
                aviso(
                  'Não foi possível importar. Confira as colunas e os horários.',
                );
              }
            }}
          />
        </details>
      )}
      <p role="alert">{msg}</p>
      {l.length > 0 && (
        <>
          <h3>Revisar antes de publicar</h3>
          {l.map((x, i) => (
            <p key={i}>
              {e.unidades[x.unidade].nome} · {data(x.inicio)} até {data(x.fim)}{' '}
              · {br(x.centavos)} por pessoa · {x.funcao} · {x.regime} ·{' '}
              {x.necessarios - x.equipe} vagas ·{' '}
              {br(x.centavos * (x.necessarios - x.equipe))}
            </p>
          ))}
          <strong>
            Estimativa bruta de{' '}
            {br(
              l.reduce(
                (n, x) => n + x.centavos * (x.necessarios - x.equipe),
                0,
              ),
            )}
          </strong>
          <p>
            Sem encargos ou benefícios. A publicação inicia o recrutamento. A
            empresa deve validar o regime, formalizar a contratação e pagar
            diretamente ao profissional no fim da diária, sem taxa do Trampos.
            Não use trabalho autônomo para cobrir postos subordinados.
          </p>
          <button
            className="prim"
            onClick={async () => {
              if (await run('publicar', { turnos: l })) set([]);
            }}
          >
            {avulsa
              ? 'Publicar vaga agora'
              : 'Publicar ' +
                l.length +
                (l.length === 1 ? ' turno' : ' turnos')}
          </button>{' '}
          <button onClick={() => set([])}>Descartar</button>
        </>
      )}
    </section>
  );
}
function situacao(r: any) {
  return (
    (
      {
        INTEGRAL: 'Recebido conforme o acordo',
        PARCIAL: 'Recebimento parcial',
        NAO_RECEBI: 'Não recebido',
        REGULARIZADO: 'Regularizado depois',
      } as Record<string, string>
    )[r.recebimento] ||
    (r.pagamento
      ? 'Empresa informou pagamento · aguardando confirmação'
      : 'Sem confirmação de recebimento')
  );
}
function Etapas({ status }: any) {
  const passos = [
    'Candidatura',
    'Seleção',
    'Confirmação',
    'Trabalho',
    'Conclusão',
  ];
  const etapa = (
    {
      CANDIDATO: 1,
      RESERVA: 1,
      SELECIONADA: 2,
      CONFIRMADA: 3,
      TRABALHANDO: 4,
      PAUSA: 4,
      ENTREGUE: 4,
      CONCLUIDA: 5,
    } as Record<string, number>
  )[status];
  return etapa ? (
    <div className="grid grid-cols-5 gap-1 my-4">
      {passos.map((v, i) => (
        <div key={v} className="text-center text-[10px] sm:text-xs">
          <div
            className={
              'mb-2 h-1.5 rounded-full ' +
              (i < etapa ? 'bg-emerald-500' : 'bg-slate-400/25')
            }
          />
          {v}
        </div>
      ))}
    </div>
  ) : null;
}
function Candidatos({ t, fav, salvar, run, dono }: any) {
  const [ordem, ordenar] = useState('Avaliação'),
    [ids, marcar] = useState<string[]>([]);
  const nota = (c: any) =>
    c.notas.length
      ? c.notas.reduce((a: number, b: number) => a + b, 0) / c.notas.length
      : -1;
  const lista = [...t.candidatos].sort((a, b) =>
    ordem === 'Distância'
      ? (a.km ?? Infinity) - (b.km ?? Infinity)
      : ordem === 'Experiência'
        ? b.realizadas - a.realizadas
        : nota(b) - nota(a),
  );
  const selecao = lista.filter((c) => ids.includes(c.id));
  return (
    <>
      <div className="linha justify-between mt-5">
        <h2>Candidatos ({lista.length})</h2>
        <label>
          Ordenar por{' '}
          <select value={ordem} onChange={(ev) => ordenar(ev.target.value)}>
            {['Avaliação', 'Experiência', 'Distância'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Compare até três profissionais. A experiência considera as diárias
        concluídas. A distância usa a região que o agente autorizou
        compartilhar.
      </p>
      {selecao.length >= 2 && (
        <div className="overflow-x-auto my-4">
          <table className="text-sm w-full text-left">
            <thead>
              <tr>
                <th>Comparação</th>
                {selecao.map((c) => (
                  <th className="p-3 min-w-32" key={c.id}>
                    {c.pessoa.nome}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                'Avaliação',
                'Diárias',
                'Faltas',
                'Distância',
                'Experiência',
                'Certificados',
              ].map((v, i) => (
                <tr key={v} className="border-t border-slate-400/25">
                  <th>{v}</th>
                  {selecao.map((c) => (
                    <td className="p-3" key={c.id}>
                      {
                        [
                          media(c.notas),
                          c.realizadas,
                          c.faltas,
                          c.km == null ? '—' : '≈ ' + c.km + ' km',
                          c.cv?.experiencia || '—',
                          c.cv?.certificados || '—',
                        ][i]
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!lista.length && (
        <p>
          Ainda não há candidaturas. Convide um profissional dos seus favoritos.
        </p>
      )}
      {lista.map((c) => {
        const ativo = ids.includes(c.id),
          salvo = fav.some((f: any) => f.id === c.agente);
        return (
          <div key={c.id} className="mt-5 border-t border-slate-400/25 pt-4">
            <div className="linha">
              <label>
                <input
                  type="checkbox"
                  checked={ativo}
                  disabled={!ativo && ids.length >= 3}
                  onChange={() =>
                    marcar(
                      ativo ? ids.filter((i) => i !== c.id) : [...ids, c.id],
                    )
                  }
                />{' '}
                Comparar {c.pessoa.nome}
              </label>
              <button
                aria-pressed={salvo}
                onClick={() => salvar(c.agente, !salvo)}
              >
                {salvo
                  ? '★ Remover dos favoritos'
                  : '☆ Adicionar aos favoritos'}
              </button>
              {c.km != null && <b>≈ {c.km} km</b>}
            </div>
            <Inscrito {...{ t, c, run, dono }} />
          </div>
        );
      })}
    </>
  );
}
function Inscrito({ c, t, run, ag, admin, dono }: any) {
  const s = c.status,
    r = c.registro;
  const ac = (acao: string, x: any = {}) =>
    run(acao, {
      agente: c.agente,
      turnoId: t.id,
      empresaId: t.empresaId,
      ...x,
    });
  const input = (a: string, k: string, label: string, x: any = {}) => {
    const v = prompt(label);
    if (v) ac(a, { ...x, [k]: v });
  };
  const gest = !admin && !ag;
  return (
    <div className="inscrito">
      {ag && <Etapas status={s} />}
      <div className="linha">
        <a href={'/perfil/' + c.agente}>
          {c.pessoa.nome} {c.pessoa.verificado ? '✓' : ''}
        </a>
        <b>{s}</b>
      </div>
      <p>
        {media(c.notas)} · {c.realizadas} concluídas · {c.faltas} faltas
      </p>
      {c.cv && (
        <p>
          {[c.cv.funcoes, c.cv.experiencia, c.cv.certificados]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      {r.referencia && <p>Referência da contratação · {r.referencia}</p>}
      {r.entrada && (
        <p>
          Entrada {data(r.entrada)} · Atraso {r.atraso} min
        </p>
      )}
      {r.intervalos?.map((p: string[]) => (
        <p key={p[0]}>
          Pausa {data(p[0])} até {data(p[1])}
        </p>
      ))}
      {r.saida && <p>Saída {data(r.saida)}</p>}
      {r.pagamento && <p>Pagamento informado pela empresa · {r.pagamento}</p>}
      <p>{[r.motivo, r.contestacao, r.decisao].filter(Boolean).join(' · ')}</p>
      <div className="linha">
        {gest && ['CANDIDATO', 'RESERVA'].includes(s) && t.livres > 0 && (
          <button
            className="prim"
            onClick={() =>
              input(
                'selecionar',
                'referencia',
                'Informe a referência da contratação ou convocação formalizada fora do Trampos. Não informe documentos pessoais.',
              )
            }
          >
            Selecionar
          </button>
        )}
        {gest && s === 'CANDIDATO' && (
          <button onClick={() => ac('reserva')}>Lista de reserva</button>
        )}
        {ag && s === 'CONVITE' && (
          <button onClick={() => ac('candidatar')}>Aceitar convite</button>
        )}
        {ag && s === 'SELECIONADA' && (
          <button className="prim" onClick={() => ac('confirmar')}>
            Confirmar presença
          </button>
        )}
        {!admin &&
          (['CANDIDATO', 'SELECIONADA', 'CONVITE', 'RESERVA'].includes(s) ||
            (ag && s === 'CONFIRMADA')) && (
            <button
              onClick={() => input('recusar', 'motivo', 'Qual o motivo?')}
            >
              {ag ? 'Desistir' : 'Recusar'}
            </button>
          )}
        {gest && s === 'CONFIRMADA' && (
          <button onClick={() => confirm('Registrar ausência?') && ac('falta')}>
            Registrar falta
          </button>
        )}
        {ag && s === 'CONFIRMADA' && (
          <button
            className="prim"
            onClick={async () => {
              const codigo = prompt(
                'Código da unidade',
                new URLSearchParams(location.search).get('turno') === t.id
                  ? location.hash.slice(1)
                  : '',
              );
              if (!codigo) return;
              try {
                const p = await gps();
                ac('entrada', {
                  codigo,
                  latitude: p.lat,
                  longitude: p.lng,
                  precisao: p.precisao,
                });
              } catch (x) {
                alert((x as Error).message);
              }
            }}
          >
            Entrada com GPS
          </button>
        )}
        {ag && s === 'TRABALHANDO' && (
          <>
            <button onClick={() => ac('pausa')}>Iniciar pausa</button>
            <button onClick={() => confirm('Encerrar turno?') && ac('saida')}>
              Registrar saída
            </button>
          </>
        )}
        {ag && s === 'PAUSA' && (
          <button onClick={() => ac('retorno')}>Retornar</button>
        )}
        {gest && s === 'ENTREGUE' && (
          <button onClick={() => ac('aprovar')}>
            Aprovar e finalizar diária
          </button>
        )}
        {!admin &&
          [
            'FALTA',
            'ENTREGUE',
            'CONCLUIDA',
            'CONFIRMADA',
            'TRABALHANDO',
            'PAUSA',
          ].includes(s) && (
            <button
              onClick={() =>
                input('contestar', 'motivo', 'Descreva a divergência')
              }
            >
              Contestar
            </button>
          )}
        {admin &&
          s === 'DIVERGENCIA' &&
          ['CONCLUIDA', 'FALTA', 'CANCELADA'].map((status) => (
            <button
              key={status}
              onClick={() =>
                input('resolver', 'motivo', 'Justifique a decisão', { status })
              }
            >
              {status}
            </button>
          ))}
        {s === 'CONCLUIDA' && (
          <div className="w-full grid gap-3 py-3">
            <p>
              O contratante paga {br(t.centavos)} diretamente ao profissional ao
              finalizar a diária. O Trampos não recebe nem transfere esse valor.
            </p>
            {dono && !r.pagamento && (
              <form onSubmit={(ev) => ac('registrar', form(ev))}>
                <label>
                  Como você pagou?
                  <select name="meio" required defaultValue="">
                    <option value="" disabled>
                      Selecione
                    </option>
                    {['PIX', 'Dinheiro', 'Transferência', 'Outro'].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <button className="prim">Informar que já paguei</button>
              </form>
            )}
            <strong>{situacao(r)}</strong>
            {r.notaEmpresa && (
              <p>
                Nota da empresa · {r.notaEmpresa}/5 {r.feedbackEmpresa}
              </p>
            )}
            {r.notaAgente && (
              <p>
                Nota do profissional · {r.notaAgente}/5 {r.feedbackAgente}
              </p>
            )}
            {!admin &&
              (!r[ag ? 'notaEmpresa' : 'notaAgente'] ||
                (ag && !r.recebimento)) && (
                <form
                  onSubmit={(ev) => {
                    const f = form(ev);
                    ac(ag && r.notaEmpresa ? 'recebimento' : 'avaliar', {
                      ...f,
                      nota: +f.nota,
                    });
                  }}
                >
                  {ag && (
                    <label>
                      Você recebeu como combinado?
                      <select name="recebimento" required defaultValue="">
                        <option value="" disabled>
                          Selecione
                        </option>
                        <option value="INTEGRAL">
                          Sim, recebi tudo conforme o acordo
                        </option>
                        <option value="PARCIAL">Recebi apenas parte</option>
                        <option value="NAO_RECEBI">Não recebi</option>
                      </select>
                    </label>
                  )}
                  {!(ag && r.notaEmpresa) && (
                    <>
                      <label>
                        {ag ? 'Avalie a empresa' : 'Avalie o profissional'}
                        <select name="nota" required defaultValue="">
                          <option value="" disabled>
                            Escolha a nota
                          </option>
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {'★'.repeat(n)} · {n}/5
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Comentário opcional
                        <input
                          name="comentario"
                          maxLength={500}
                          placeholder="Descreva sua experiência"
                        />
                      </label>
                    </>
                  )}
                  <p>
                    O perfil mostra estatísticas. Os comentários ficam
                    disponíveis às partes e à administração. Cada lado avalia
                    uma vez.
                  </p>
                  <button className="prim">Enviar feedback</button>
                </form>
              )}
            {['PARCIAL', 'NAO_RECEBI'].includes(r.recebimento) && (
              <div className="linha">
                {ag && (
                  <button
                    onClick={() =>
                      confirm('Você recebeu todo o valor que faltava?') &&
                      ac('regularizar')
                    }
                  >
                    Confirmar regularização
                  </button>
                )}
                <a href="/suporte?novo=1">Pedir ajuda ao suporte</a>
              </div>
            )}
          </div>
        )}{' '}
      </div>
      <details>
        <summary>
          Chat individual · {c.pessoa.nome} ({r.chat?.length || 0})
        </summary>
        {r.chat?.map((m: any, i: number) => (
          <p
            className={
              'rounded-xl p-3 ' +
              (m.lado === (ag ? 'agente' : 'empresa')
                ? 'bg-emerald-500/15 text-right'
                : 'bg-slate-400/10')
            }
            key={i}
          >
            {m.de} · {data(m.hora)} — {m.texto}
          </p>
        ))}
        {!admin && (
          <form
            onSubmit={async (ev) => {
              const el = ev.currentTarget,
                f = form(ev);
              if (await ac('mensagem', f)) el.reset();
            }}
          >
            {campo('Mensagem', 'texto')}
            <button>Enviar</button>
          </form>
        )}
      </details>
    </div>
  );
}
function Cadastro({ run, nome }: any) {
  const [msg, erro] = useState('');
  return (
    <section>
      <h2>Cadastre sua empresa</h2>
      <p>
        Informe o CNPJ e a unidade. Após a aprovação, você poderá publicar
        vagas. O responsável administra as unidades e os gestores. O comprovante
        fica restrito ao titular e à administração.
      </p>
      <form
        onSubmit={async (ev) => {
          const f = form(ev);
          erro('Enviando…');
          try {
            const body = new FormData();
            body.append('file', f.arquivo);
            const r = await fetch('/api/upload', { method: 'POST', body });
            if (!r.ok) throw Error('Confira o arquivo do comprovante.');
            const { url } = await r.json();
            let logo;
            if (f.marca.size) {
              if (f.marca.size > 500000)
                throw Error('Use um logo de até 500 KB.');
              const reader = new FileReader();
              const imagem = await new Promise<string>((res, rej) => {
                reader.onload = () => res(String(reader.result).split(',')[1]);
                reader.onerror = rej;
                reader.readAsDataURL(f.marca);
              });
              logo = (
                await apiFetch<any>(api, {
                  method: 'POST',
                  body: JSON.stringify({ acao: 'logo', imagem }),
                })
              ).id;
            }
            await run('cadastrar', {
              ...f,
              local: local(f),
              documento: url,
              logo,
            });
            erro('');
          } catch (x) {
            erro((x as Error).message);
          }
        }}
      >
        {campo('Nome fantasia', 'nome')}
        {campo('Razão social', 'razao')}
        {campo('CNPJ', 'cnpj')}
        {campo('Responsável', 'responsavel', 'text', nome)}
        {campo('Segmento', 'segmento')}
        {campo('Apresentação pública', 'descricao')}
        <label>
          Comprovante de inscrição
          <input
            type="file"
            name="arquivo"
            accept="image/jpeg,image/png,application/pdf"
            required
          />
        </label>
        <label>
          Logo opcional
          <input type="file" name="marca" accept="image/png,image/jpeg" />
        </label>
        <Local />
        <button className="prim">Enviar para análise</button>
      </form>
      <p>{msg}</p>
    </section>
  );
}
function Agenda({ run, p = {} }: any) {
  const [centro, fixar] = useState<any>(p.centro);
  const [erro, aviso] = useState('');
  return (
    <section>
      <h2>Disponibilidade semanal</h2>
      <p>
        Selecione os períodos em que você pode trabalhar. Confira também os
        horários de outros empregos e seus descansos.
      </p>
      <form
        onSubmit={(ev) => {
          const h = new FormData(ev.currentTarget).getAll('hora').map(Number),
            f = form(ev);
          run('agenda', {
            ...f,
            horarios: h,
            centro: centro || null,
            compartilharDistancia: !!centro && !!f.compartilhar,
            minimo: +f.minimo,
            raio: +f.raio,
          });
        }}
      >
        <div className="agenda">
          {nomeDia.map((dia, i) => (
            <div key={dia}>
              <strong>{dia}</strong>
              {['Manhã', 'Tarde', 'Noite'].map((n, j) => (
                <label key={j}>
                  <input
                    type="checkbox"
                    name="hora"
                    value={i * 3 + j}
                    defaultChecked={p.horarios?.includes(i * 3 + j)}
                  />
                  {n}
                </label>
              ))}
            </div>
          ))}
        </div>
        {campo('Funções', 'funcoes', 'text', p.funcoes, true)}
        {campo('Experiência', 'experiencia', 'text', p.experiencia, true)}
        {campo(
          'Certificados declarados',
          'certificados',
          'text',
          p.certificados,
          true,
        )}
        {campo('Mínimo por diária (R$)', 'minimo', 'number', p.minimo || 0)}
        <div className="col-span-full">
          <h3>Alertas de diárias próximas</h3>
          <p>
            Receba até um aviso por dia no Trampos para vagas nos próximos sete
            dias, conforme seus horários e valor mínimo. O raio usa a região
            salva pelo GPS, mesmo se você mudar de lugar. Sem GPS, usamos a
            cidade informada abaixo. Apague ambos para desativar.
          </p>
          <button
            type="button"
            onClick={() =>
              gps()
                .then((v) => {
                  fixar({ lat: +v.lat.toFixed(2), lng: +v.lng.toFixed(2) });
                  aviso('');
                })
                .catch((e) => aviso(e.message))
            }
          >
            <MapPin size={16} />
            {centro ? 'Atualizar região' : 'Usar GPS para alertas'}
          </button>
          {centro && (
            <>
              {' '}
              <button type="button" onClick={() => fixar(null)}>
                Remover região
              </button>
              <label>
                <span>
                  <input
                    name="compartilhar"
                    type="checkbox"
                    defaultChecked={p.compartilharDistancia}
                  />{' '}
                  Mostrar às empresas das minhas candidaturas a distância
                  aproximada da região salva até a unidade, em km. As
                  coordenadas ficam privadas.
                </span>
              </label>
            </>
          )}
          <p role="status">{erro}</p>
        </div>
        {campo('Raio em km', 'raio', 'number', p.raio || 25)}
        <p>
          As empresas recebem os dados profissionais ao consultar sua
          candidatura.
        </p>
        {campo(
          'Cidade e UF para aviso diário (opcional)',
          'cidadeAvisos',
          'text',
          p.cidadeAvisos,
          true,
        )}
        <p>
          Informe a cidade como na vaga para receber até um aviso diário sobre
          turnos nos próximos 7 dias. Deixe em branco para desativar.
        </p>
        <button className="prim">Salvar disponibilidade</button>
      </form>
    </section>
  );
}
export default function Empresas() {
  const [detalhe, abrir] = useState(''),
    [mapa, mostrar] = useState(false),
    [minimo, valor] = useState(''),
    [tipo, alterar] = useState('');
  const [d, set] = useState<any>(),
    [id, selecionar] = useState(''),
    [aba, tab] = useState('Turnos'),
    [msg, aviso] = useState(''),
    [busy, esperar] = useState(false),
    [fav, favoritos] = useState<any[]>([]),
    [pos, localizar] = useState<any>(),
    [busca, buscar] = useState(''),
    [date, datar] = useState(''),
    [filtro, filtrar] = useState(false);
  async function carregar() {
    const resp = await apiFetch<any>(api);
    set(resp);
    const alvo = resp.turnos.find(
      (t: any) =>
        t.id ===
        (new URLSearchParams(location.search).get('vaga') ||
          new URLSearchParams(location.search).get('turno')),
    );
    if (alvo) selecionar(alvo.empresaId);
    if (resp.u.tipo === 'CLIENTE')
      apiFetch<any[]>('/api/usuarios/favoritos')
        .then(favoritos)
        .catch(() => {});
  }
  useEffect(() => {
    buscar(new URLSearchParams(location.search).get('busca') || '');
    const q = new URLSearchParams(location.search);
    abrir(q.get('vaga') || q.get('turno') || '');
    carregar().catch((e) => aviso(e.message));
  }, []);
  if (!d) return <p>{msg || 'Carregando oportunidades…'}</p>;
  const { u, empresas, turnos } = d,
    ag = u.tipo === 'EXECUTOR',
    admin = u.tipo === 'ADMIN',
    e = empresas.find((x: any) => x.id === id) || empresas[0],
    dono = u.id === e?.dono;
  async function run(acao: string, x: any = {}) {
    if (busy) return false;
    esperar(true);
    aviso('');
    try {
      const res = await apiFetch<any>(api, {
        method: 'POST',
        body: JSON.stringify({ empresaId: e?.id, ...x, acao }),
      });
      if (res?.url) {
        location.assign(res.url);
        return true;
      }
      await carregar();
      if (acao === 'publicar') {
        buscar('');
        datar('');
      }
      aviso(
        acao === 'publicar'
          ? 'Publicação concluída. As vagas já estão disponíveis.'
          : 'Alterações salvas.',
      );
      if (['publicar', 'cadastrar'].includes(acao)) tab('Turnos');
      return true;
    } catch (err) {
      aviso((err as Error).message);
      return false;
    } finally {
      esperar(false);
    }
  }
  async function salvar(agenteId: string, salvar: boolean) {
    esperar(true);
    try {
      await apiFetch('/api/usuarios/favoritos', {
        method: 'PATCH',
        body: JSON.stringify({ agenteId, salvar }),
      });
      favoritos(await apiFetch<any[]>('/api/usuarios/favoritos'));
      aviso(
        salvar
          ? 'Profissional salvo nos favoritos.'
          : 'Removido dos favoritos.',
      );
    } catch (err) {
      aviso((err as Error).message);
    } finally {
      esperar(false);
    }
  }
  const todos = turnos.filter(
    (t: any) =>
      ag || (admin && aba === 'Divergências') || t.empresaId === e?.id,
  );
  const ativos = todos.filter((t: any) => t.status === 'ABERTO');
  const inscricoes = ativos.flatMap((t: any) =>
    t.candidatos.map((c: any) => ({ ...c, t })),
  );
  const concluidas = inscricoes.filter((c: any) => c.status === 'CONCLUIDA');
  const total = (l: any[]) => br(l.reduce((v, c) => v + c.t.centavos, 0));
  const tabs = ag
    ? ['Turnos', 'Minha agenda', 'Disponibilidade', 'Financeiro']
    : admin
      ? ['Empresas', 'Turnos', 'Divergências', 'Financeiro', 'Auditoria']
      : ['Turnos', 'Favoritos', 'Empresa', 'Financeiro'];
  const lista = ativos
    .filter((t: any) => {
      if (detalhe) return t.id === detalhe;
      if (
        ag &&
        aba === 'Turnos' &&
        (t.centavos < Number(minimo) * 100 ||
          (tipo && (t.detalhes.modalidade || 'ESCALA') !== tipo))
      )
        return false;
      if (aba === 'Minha agenda' && !t.candidatos.length) return false;
      if (
        aba === 'Divergências' &&
        !t.candidatos.some(
          (c: any) =>
            c.status === 'DIVERGENCIA' ||
            ['PARCIAL', 'NAO_RECEBI'].includes(c.registro.recebimento),
        )
      )
        return false;
      if (ag && aba === 'Turnos' && +new Date(t.inicio) < Date.now())
        return false;
      if (date && dia(t.inicio) !== date) return false;
      const l = t.detalhes.local;
      if (filtro && ag && aba === 'Turnos') {
        const i = new Date(+new Date(t.inicio) - 10800000),
          h = i.getUTCHours(),
          a = d.agenda;
        if (
          !a?.horarios.includes(
            i.getUTCDay() * 3 + (h < 6 || h >= 18 ? 2 : h < 12 ? 0 : 1),
          ) ||
          t.centavos < a.minimo * 100 ||
          (pos && distancia(pos, l) > a.raio)
        )
          return false;
      }
      return [t.funcao, l.nome, l.cidade, t.empresa.nome]
        .join(' ')
        .toLowerCase()
        .includes(busca.toLowerCase());
    })
    .sort((a: any, b: any) => a.inicio.localeCompare(b.inicio));
  return (
    <div className="te space-y-5 pb-16">
      <header className="linha">
        <div>
          <b className="inline-flex items-center gap-2">
            <Building2 size={16} />
            TRAMPOS EMPRESAS
          </b>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight">
            {detalhe
              ? ag
                ? 'Detalhes da diária'
                : 'Gestão da vaga'
              : ag
                ? 'Diárias'
                : admin
                  ? 'Gestão de empresas'
                  : 'Escala e diárias'}
          </h1>
        </div>
        {!detalhe && !ag && empresas.length > 0 && (
          <select
            aria-label="Empresa"
            value={e.id}
            onChange={(ev) => {
              selecionar(ev.target.value);
              datar('');
              buscar('');
            }}
          >
            {empresas.map((v: any) => (
              <option value={v.id} key={v.id}>
                {v.nome} · {v.status}
              </option>
            ))}
          </select>
        )}
        {!detalhe && !ag && !admin && e && aba !== 'Publicar' && (
          <button
            disabled={busy}
            className="prim"
            onClick={() => {
              aviso('');
              tab('Publicar');
            }}
          >
            <Plus size={18} />
            Publicar vaga
          </button>
        )}
        {detalhe && <a href="/empresas">← Voltar aos turnos</a>}
        <button onClick={() => carregar().catch((err) => aviso(err.message))}>
          Atualizar
        </button>
      </header>
      {msg && (
        <div
          role="status"
          className="sticky top-2 z-20 rounded-xl bg-slate-900 text-white p-4 shadow-lg"
        >
          {msg}
          <button className="float-right" onClick={() => aviso('')}>
            ×
          </button>
        </div>
      )}
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {!ag &&
          !admin &&
          (!empresas.some((v: any) => v.dono === u.id) ||
            (dono && e.status === 'RECUSADA')) && (
            <Cadastro nome={u.nome} run={run} />
          )}
        {(ag || e || admin) && (
          <>
            <div
              hidden={!!detalhe || aba === 'Publicar'}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3"
            >
              {[
                [
                  ag ? 'Oportunidades' : 'Vagas abertas',
                  ativos
                    .filter((t: any) => +new Date(t.inicio) > Date.now())
                    .reduce((n: number, t: any) => n + t.livres, 0),
                ],
                [
                  'Confirmadas',
                  inscricoes.filter((c: any) => c.status === 'CONFIRMADA')
                    .length,
                ],
                ['Concluídas', concluidas.length],
                ['Valor concluído', total(concluidas)],
              ].map(([k, v]) => (
                <section key={k}>
                  <p>{k}</p>
                  <strong className="text-xl">{v}</strong>
                </section>
              ))}
            </div>
            <nav className="linha">
              {!detalhe &&
                tabs.map((x) => (
                  <button
                    key={x}
                    className={x === aba ? 'prim' : ''}
                    onClick={() => {
                      tab(x);
                      buscar('');
                      datar('');
                    }}
                  >
                    {x}
                  </button>
                ))}
            </nav>
            {e && (
              <div className="linha">
                <b>
                  {e.nome} · {e.status}
                </b>
                <span>{e.parecer}</span>
                {e.status === 'APROVADA' && (
                  <a href={'/empresa/' + e.id}>Perfil público →</a>
                )}
              </div>
            )}
            {aba === 'Publicar' &&
              (e.status === 'APROVADA' ? (
                <Escala key={e.id} e={e} run={run} />
              ) : (
                <p>Aguarde a aprovação do cadastro para publicar.</p>
              ))}
            {aba === 'Favoritos' && (
              <section>
                <h2>Meus profissionais favoritos</h2>
                <p>
                  Salve profissionais ao consultar candidatos. Para convidar,
                  abra uma vaga e escolha o profissional em Código da unidade e
                  convites.
                </p>
                {!fav.length && <p>Nenhum favorito salvo.</p>}
                {fav.map((f) => (
                  <div key={f.id} className="inscrito linha justify-between">
                    <a href={'/perfil/' + f.id}>{f.nome}</a>
                    <span>{f.especialidades}</span>
                    <b>{f.disponivel ? 'Disponível' : 'Indisponível'}</b>
                    <button onClick={() => salvar(f.id, false)}>Remover</button>
                  </div>
                ))}
              </section>
            )}
            {aba === 'Disponibilidade' && (
              <Agenda p={d.agenda || {}} run={run} />
            )}
            {aba === 'Empresa' && (
              <section>
                <h2>Unidades e gestão</h2>
                {e.unidades.map((v: any) => (
                  <p key={v.nome}>
                    {v.nome} · {v.endereco} · {v.cidade}
                  </p>
                ))}
                {dono && (
                  <>
                    <details>
                      <summary>Adicionar unidade</summary>
                      <form onSubmit={(ev) => run('unidade', local(form(ev)))}>
                        <Local />
                        <button>Salvar unidade</button>
                      </form>
                    </details>
                    <details>
                      <summary>Gestores ({e.gestores.length})</summary>
                      <p>
                        Gestores podem publicar e acompanhar os turnos de todas
                        as unidades. Repita o e-mail para revogar o acesso.
                      </p>
                      {e.gestores.map((id: string) => (
                        <a className="block" key={id} href={'/perfil/' + id}>
                          Ver gestor · {id}
                        </a>
                      ))}
                      <form
                        onSubmit={(ev) => {
                          const f = form(ev);
                          if (confirm('Alterar permissão de ' + f.email + '?'))
                            run('gestor', f);
                        }}
                      >
                        {campo('E-mail de contratante', 'email', 'email')}
                        <button>Conceder ou revogar</button>
                      </form>
                    </details>
                    <h3>Plano atual · {e.plano}</h3>
                    {d.assinaturas && e.status === 'APROVADA' && (
                      <div className="linha">
                        {e.clienteStripe && (
                          <button onClick={() => run('portal')}>
                            Gerenciar cobrança
                          </button>
                        )}
                        {!e.assinatura &&
                          ['Profissional', 'Business'].map((plano) => (
                            <button
                              key={plano}
                              onClick={() => run('assinar', { plano })}
                            >
                              {plano} ·{' '}
                              {plano === 'Business' ? 'R$ 249,90' : 'R$ 99,90'}
                              /mês
                            </button>
                          ))}
                        <p>
                          Confira os dados no checkout da Stripe antes de
                          assinar. Ativação em até 10 minutos.
                        </p>
                      </div>
                    )}
                    <p>
                      Solicite uma proposta comercial. Não há cobrança
                      automática.{' '}
                      {e.solicitado && 'Em análise · ' + e.solicitado}
                    </p>
                    <form onSubmit={(ev) => run('plano', form(ev))}>
                      <select name="plano">
                        {['Básico', 'Profissional', 'Business', 'Rede'].map(
                          (x) => (
                            <option key={x}>{x}</option>
                          ),
                        )}
                      </select>
                      <button>Solicitar proposta</button>
                    </form>
                  </>
                )}
              </section>
            )}
            {aba === 'Empresas' &&
              empresas.map((v: any) => (
                <section key={v.id}>
                  <h2>
                    {v.nome} · {v.status}
                  </h2>
                  <p>
                    {v.perfil.razao} · {v.cnpj} · {v.perfil.responsavel}
                  </p>
                  <p>
                    {v.perfil.segmento} · {v.perfil.descricao}
                  </p>
                  <a href={v.perfil.documento} target="_blank" rel="noreferrer">
                    Ver comprovante
                  </a>
                  <div className="linha">
                    <button
                      onClick={() => {
                        selecionar(v.id);
                        tab('Turnos');
                      }}
                    >
                      Ver escala
                    </button>
                    {['APROVADA', 'RECUSADA', 'SUSPENSA'].map((status) => (
                      <button
                        key={status}
                        onClick={() => {
                          const parecer = prompt(
                            'Informe o parecer para a empresa',
                          );
                          if (parecer)
                            run('moderar', {
                              empresaId: v.id,
                              status,
                              parecer,
                            });
                        }}
                      >
                        {status}
                      </button>
                    ))}
                    {v.solicitado && (
                      <button
                        onClick={() =>
                          run('plano', { empresaId: v.id, plano: v.solicitado })
                        }
                      >
                        Registrar plano · {v.solicitado}
                      </button>
                    )}
                  </div>
                </section>
              ))}
            {aba === 'Auditoria' && (
              <section>
                <h2>Últimas 50 ações</h2>
                {d.historico.map((x: any) => (
                  <p key={x.id}>
                    {data(x.criado)} · {x.acao} · {x.autor} → {x.alvo}
                  </p>
                ))}
              </section>
            )}
            {aba === 'Financeiro' && (
              <section>
                <h2>Relatório de diárias</h2>
                {[
                  ...new Set<string>(
                    concluidas.map((c: any) => dia(c.t.inicio).slice(0, 7)),
                  ),
                ]
                  .sort()
                  .reverse()
                  .map((m) => (
                    <div key={m} className="linha justify-between">
                      <b>{m.split('-').reverse().join('/')}</b>
                      <strong>
                        {total(
                          concluidas.filter((c: any) =>
                            dia(c.t.inicio).startsWith(m),
                          ),
                        )}
                      </strong>
                    </div>
                  ))}
                <p>
                  O pagamento é feito diretamente ao profissional. Os valores
                  abaixo representam o valor combinado de cada diária, agrupado
                  conforme a resposta do profissional.
                </p>
                {['INTEGRAL', 'REGULARIZADO', 'PARCIAL', 'NAO_RECEBI', ''].map(
                  (k) => {
                    const l = concluidas.filter(
                      (c: any) => (c.registro.recebimento || '') === k,
                    );
                    return (
                      <p key={k}>
                        {situacao({ recebimento: k })} · {l.length} · {total(l)}
                      </p>
                    );
                  },
                )}
                <p>
                  Faltas{' '}
                  {inscricoes.filter((c: any) => c.status === 'FALTA').length} ·
                  Atrasos{' '}
                  {inscricoes.filter((c: any) => c.registro.atraso > 0).length}
                </p>
                {concluidas.map((c: any) => (
                  <p key={c.id}>
                    {data(c.t.inicio)} · {c.pessoa.nome} · {c.t.funcao} ·{' '}
                    {br(c.t.centavos)} · {situacao(c.registro)}
                  </p>
                ))}
                <a
                  download="diarias.csv"
                  href={
                    'data:text/csv;charset=utf-8,' +
                    encodeURIComponent(
                      '\uFEFFData;Inscrição;Centavos;Status;Atraso (min);Informado pela empresa;Resposta do profissional\n' +
                        inscricoes
                          .map((c: any) =>
                            [
                              dia(c.t.inicio),
                              c.id,
                              c.t.centavos,
                              c.status,
                              c.registro.atraso || 0,
                              c.registro.pagamento ? 'Sim' : 'Não',
                              c.registro.recebimento || 'SEM RESPOSTA',
                            ].join(';'),
                          )
                          .join('\n'),
                    )
                  }
                >
                  Baixar relatório CSV
                </a>
              </section>
            )}
            {['Turnos', 'Minha agenda', 'Divergências'].includes(aba) && (
              <>
                {!detalhe && (
                  <>
                    {ag && aba === 'Turnos' && (
                      <section>
                        <div className="linha justify-between">
                          <h2>Encontrar diárias</h2>
                          <button
                            className={mapa ? 'prim' : ''}
                            aria-pressed={mapa}
                            onClick={() => mostrar(!mapa)}
                          >
                            <MapPin size={16} />
                            {mapa ? 'Ocultar mapa' : 'Ver mapa'}
                          </button>
                        </div>
                        <div className="linha">
                          <select
                            aria-label="Modalidade"
                            value={tipo}
                            onChange={(ev) => alterar(ev.target.value)}
                          >
                            <option value="">Todas as modalidades</option>
                            <option value="AVULSA">Vaga avulsa</option>
                            <option value="ESCALA">Cobertura de escala</option>
                          </select>
                          <input
                            aria-label="Valor mínimo"
                            type="number"
                            min="0"
                            placeholder="Mínimo em R$"
                            value={minimo}
                            onChange={(ev) => valor(ev.target.value)}
                          />
                          <button
                            onClick={() => {
                              buscar('');
                              datar('');
                              alterar('');
                              valor('');
                              filtrar(false);
                            }}
                          >
                            Limpar filtros
                          </button>
                          <button onClick={() => tab('Disponibilidade')}>
                            Configurar alertas
                          </button>
                        </div>
                        {mapa && lista.length > 0 && (
                          <>
                            <p>
                              Posições aproximadas. Toque no número de diárias
                              para ver os detalhes.
                            </p>
                            <Mapa lista={lista} pos={pos} />
                          </>
                        )}
                      </section>
                    )}
                    <div className="linha">
                      <input
                        type="search"
                        aria-label="Pesquisar"
                        placeholder="Função, unidade ou cidade"
                        value={busca}
                        onChange={(ev) => buscar(ev.target.value)}
                      />
                      <input
                        aria-label="Dia da escala"
                        type="date"
                        value={date}
                        onChange={(ev) => datar(ev.target.value)}
                      />
                      {ag && (
                        <>
                          <button
                            onClick={() =>
                              gps()
                                .then(localizar)
                                .catch((x) => aviso(x.message))
                            }
                          >
                            <MapPin size={16} />
                            Distância por GPS
                          </button>
                          <button
                            className={filtro ? 'prim' : ''}
                            onClick={() =>
                              d.agenda
                                ? filtrar(!filtro)
                                : tab('Disponibilidade')
                            }
                          >
                            Compatíveis com meu início de turno
                          </button>
                        </>
                      )}
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                      {Array.from({ length: 7 }, (_, i) => {
                        const k = dia(
                          new Date(Date.now() + 86400000 * i).toISOString(),
                        );
                        return (
                          <button
                            key={i}
                            className={date === k ? 'prim' : ''}
                            onClick={() => datar(date === k ? '' : k)}
                          >
                            {nomeDia[new Date(k).getUTCDay()]} {k.slice(-2)} ·{' '}
                            {
                              ativos.filter((t: any) => dia(t.inicio) === k)
                                .length
                            }
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {!lista.length && (
                  <section>
                    <CalendarDays />
                    <h2>Nenhum turno encontrado</h2>
                    <p>
                      Confira a data e os filtros.{' '}
                      {ag
                        ? 'Complete sua disponibilidade para encontrar diárias compatíveis.'
                        : 'Use Publicar para planejar a próxima cobertura.'}
                    </p>
                  </section>
                )}
                <div
                  className={
                    detalhe
                      ? 'grid min-w-0'
                      : 'grid xl:grid-cols-2 items-start gap-4'
                  }
                >
                  {lista.map((t: any) => {
                    const x = t.detalhes,
                      l = x.local;
                    return (
                      <section key={t.id}>
                        <div className="linha justify-between">
                          <a href={'/empresa/' + t.empresaId}>
                            {t.empresa.nome}{' '}
                            {t.empresa.reputacao?.quantidade > 0 &&
                              ' · ' +
                                t.empresa.reputacao.media.toFixed(1) +
                                ' ★'}
                          </a>
                          <b>
                            {t.livres} de {t.vagas} livres
                          </b>
                        </div>
                        {t.empresa.reputacao?.respostas > 0 && (
                          <p>
                            Pagamento conforme o acordo ·{' '}
                            {t.empresa.reputacao.integral} de{' '}
                            {t.empresa.reputacao.respostas} respostas
                          </p>
                        )}
                        <b>
                          {t.detalhes.modalidade === 'AVULSA'
                            ? 'Vaga avulsa'
                            : 'Cobertura de escala'}
                        </b>
                        <h2>{t.funcao}</h2>
                        <strong className="text-xl">
                          {br(t.centavos)}
                        </strong> · {x.regime}
                        <p>
                          {data(t.inicio)} até {data(t.fim)} · Brasília
                        </p>
                        <p>
                          {x.intervalo} min de intervalo · {l.nome} · {l.cidade}{' '}
                          {l.endereco}{' '}
                          {pos && ' · ≈ ' + distancia(pos, l) + ' km'}
                        </p>
                        <p>
                          {[x.descricao, x.requisitos, x.beneficios]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        {!ag && (
                          <p>
                            Necessários {x.necessarios} · Equipe própria{' '}
                            {x.equipe} · Previsão {br(t.vagas * t.centavos)}
                          </p>
                        )}
                        {!detalhe && !admin && (
                          <a
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/15 p-3 mr-2 mb-2"
                            href={'/empresas?vaga=' + t.id}
                          >
                            {ag
                              ? 'Ver detalhes'
                              : 'Ver candidatos (' + t.candidatos.length + ')'}
                            <ArrowRight size={16} />
                          </a>
                        )}
                        {ag && detalhe && (
                          <p>
                            A empresa paga diretamente no fim da diária. A
                            candidatura depende da seleção pela empresa e da sua
                            confirmação.
                          </p>
                        )}
                        {ag && !t.candidatos.length && (
                          <button
                            className="prim"
                            onClick={() =>
                              run('candidatar', {
                                turnoId: t.id,
                                empresaId: t.empresaId,
                              })
                            }
                          >
                            {t.livres ? 'Quero trabalhar' : 'Entrar na reserva'}
                            <ArrowRight size={17} />
                          </button>
                        )}
                        {!ag && !admin && (
                          <details>
                            <summary>Código da unidade e convites</summary>
                            <p>Apresente no local · {t.codigo}</p>
                            <QRCodeSVG
                              value={
                                'https://trampos.genioplay.com.br/empresas?turno=' +
                                t.id +
                                '#' +
                                t.codigo
                              }
                              size={162}
                              marginSize={4}
                            />
                            {fav.map((f) => (
                              <button
                                key={f.id}
                                disabled={!f.disponivel}
                                onClick={() =>
                                  run('convidar', {
                                    turnoId: t.id,
                                    agente: f.id,
                                  })
                                }
                              >
                                Convidar {f.nome}
                              </button>
                            ))}
                          </details>
                        )}
                        {!ag && +new Date(t.inicio) > Date.now() && (
                          <button
                            onClick={() =>
                              confirm('Cancelar este turno?') &&
                              run('cancelar', { turnoId: t.id })
                            }
                          >
                            Cancelar turno
                          </button>
                        )}
                        {detalhe && !admin && !ag && (
                          <Candidatos {...{ t, fav, salvar, run, dono }} />
                        )}
                        {(ag || admin) &&
                          t.candidatos.map((c: any) => (
                            <Inscrito
                              key={c.id}
                              {...{ c, t, run, admin, ag, dono }}
                            />
                          ))}
                      </section>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}
      </fieldset>
    </div>
  );
}
