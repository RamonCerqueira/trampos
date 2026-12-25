'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../_lib/api';
export function Visibilidade({ capa }: { capa?: (url: string) => void }) {
  const [dados, set] = useState<any>(),
    [msg, avisar] = useState(''),
    [busy, aguarde] = useState(false);
  const path = '/api/usuarios/visibilidade';
  useEffect(() => {
    apiFetch(path)
      .then(set)
      .catch((e) => avisar(e.message));
  }, []);
  async function salvar(file?: File) {
    aguarde(true);
    try {
      if (file) {
        const form = new FormData();
        form.append('file', file);
        const r = await fetch('/api/upload', { method: 'POST', body: form });
        if (!r.ok) throw new Error('Use JPG, PNG ou WEBP com até 10 MB.');
        const { url } = await r.json();
        await apiFetch('/api/usuarios/me', {
          method: 'PATCH',
          body: JSON.stringify({ bannerUrl: url }),
        });
        capa?.(url);
      }
      await apiFetch(path, {
        method: 'PATCH',
        body: JSON.stringify({
          apelido: dados.apelido,
          disponivel: dados.disponivel,
          especialidades: dados.especialidades,
          visivel: dados.visivel,
        }),
      });
      avisar(
        dados.visivel
          ? 'Perfil público atualizado.'
          : 'Seu perfil está oculto.',
      );
    } catch (e) {
      avisar((e as Error).message);
    } finally {
      aguarde(false);
    }
  }
  return (
    <details className="p-5 rounded-2xl border border-slate-400/30">
      <summary className="cursor-pointer font-bold">
        Perfil público · Endereço, portfólio, favoritos e privacidade
      </summary>
      {dados && (
        <div className="space-y-4 mt-4">
          <label className="block">
            Endereço personalizado · 3 a 30 letras sem acentos, números ou
            hífens
            <span className="flex items-center mt-2">
              /{dados.tipo === 'EXECUTOR' ? 'agente' : 'contratante'}/
              <input
                className="min-w-0 flex-1 border rounded-lg p-2 bg-transparent"
                maxLength={30}
                placeholder="seu-nome"
                value={dados.apelido}
                onChange={(e) =>
                  set({ ...dados, apelido: e.target.value.toLowerCase() })
                }
              />
            </span>
          </label>
          {dados.tipo === 'EXECUTOR' && (
            <label className="block">
              <input
                type="checkbox"
                checked={dados.disponivel}
                onChange={(e) =>
                  set({ ...dados, disponivel: e.target.checked })
                }
              />{' '}
              Receber novas propostas exclusivas
            </label>
          )}
          <label className="block">
            <input
              type="checkbox"
              checked={dados.visivel}
              onChange={(e) => set({ ...dados, visivel: e.target.checked })}
            />{' '}
            Permitir acesso pelo link público
          </label>
          <p className="text-sm">
            Ao salvar com a opção ativa, qualquer pessoa com o link poderá ver
            seu nome, foto, capa, cidade, apresentação, avaliações e
            estatísticas. Evite dados de contato.
          </p>
          <label className="block">
            Especialidades ou interesses, separados por vírgulas
            <input
              maxLength={180}
              value={dados.especialidades}
              onChange={(e) =>
                set({ ...dados, especialidades: e.target.value })
              }
              className="block w-full rounded-xl my-2 border bg-transparent p-3"
              placeholder="Entregas, jardinagem, montagem"
            />
          </label>
          <label className="block">
            Atualizar capa e salvar
            <input
              disabled={busy}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="block w-full mt-2"
              onChange={(e) => {
                if (e.target.files?.[0]) void salvar(e.target.files[0]);
              }}
            />
          </label>
          <button
            disabled={busy}
            onClick={() => salvar()}
            className="bg-emerald-400 text-slate-950 px-4 py-2 rounded-xl font-bold"
          >
            Salvar perfil público
          </button>
          {dados.bloqueados.map((id: string) => (
            <a
              key={id}
              className="block text-sm underline break-all"
              href={'/perfil/' + id}
            >
              Gerenciar contato bloqueado · {id}
            </a>
          ))}
        </div>
      )}
      <p role="status">{msg}</p>
      {dados && <Acervo agente={dados.tipo === 'EXECUTOR'} />}
    </details>
  );
}

function Acervo({ agente }: { agente: boolean }) {
  const [lista, listar] = useState<any[]>([]),
    [msg, avisar] = useState(''),
    [busy, aguarde] = useState(false);
  const path = '/api/usuarios/' + (agente ? 'portfolio' : 'favoritos');
  useEffect(() => {
    apiFetch<any[]>(path)
      .then(listar)
      .catch((e) => avisar(e.message));
  }, [path]);
  async function alterar(id?: string, form?: HTMLFormElement) {
    aguarde(true);
    avisar('');
    try {
      if (form) {
        const r = await fetch(path, {
          method: 'POST',
          body: new FormData(form),
        });
        if (!r.ok) throw Error((await r.json()).mensagem);
        form.reset();
      } else if (agente)
        await apiFetch(path + '?id=' + id, { method: 'DELETE' });
      else
        await apiFetch(path, {
          method: 'PATCH',
          body: JSON.stringify({ agenteId: id, salvar: false }),
        });
      listar(await apiFetch<any[]>(path));
      avisar(form ? 'Foto adicionada.' : 'Item removido.');
    } catch (e) {
      avisar((e as Error).message);
    } finally {
      aguarde(false);
    }
  }
  return (
    <section className="mt-6 border-t pt-4 space-y-3">
      <h3 className="font-bold">
        {agente ? 'Portfólio · ' + lista.length + '/12' : 'Agentes favoritos'}
      </h3>
      {agente ? (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            alterar(undefined, e.currentTarget);
          }}
        >
          <p className="text-sm">
            Use fotos autorizadas, sem documentos nem endereços. Até 8 MB cada.
            Fotos adicionadas aparecem imediatamente no perfil visível.
          </p>
          <input
            className="w-full"
            name="foto"
            required
            type="file"
            accept="image/png,image/jpeg,image/webp"
          />
          <input
            name="legenda"
            required
            maxLength={140}
            placeholder="Descreva o serviço realizado"
            className="min-w-0 p-2 bg-transparent border rounded-lg"
          />
          <button
            disabled={busy}
            className="bg-emerald-700 rounded-xl p-3 text-white"
          >
            Adicionar foto
          </button>
        </form>
      ) : (
        !lista.length && (
          <p>Abra o perfil de um agente e toque em Favoritar agente.</p>
        )
      )}
      <p role="status">{msg}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {lista.map((i) => (
          <div className="break-words min-w-0" key={i.id}>
            {agente ? (
              <>
                <img
                  alt=""
                  className="aspect-video object-cover rounded-xl w-full"
                  src={path + '?id=' + i.id}
                />
                {i.legenda}
              </>
            ) : (
              <a href={'/perfil/' + i.id} className="font-bold">
                {i.nome} · {i.disponivel ? 'Disponível' : 'Indisponível'}
              </a>
            )}
            <button
              type="button"
              className="block underline text-sm mt-1"
              disabled={busy}
              onClick={() => {
                if (!agente || confirm('Excluir esta foto do portfólio?'))
                  alterar(i.id);
              }}
            >
              Remover
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
