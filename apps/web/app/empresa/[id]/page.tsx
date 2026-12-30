import { notFound } from 'next/navigation';
export default async function Empresa({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound();
  const url = '/api/empresas?publico=' + id;
  const r = await fetch(
    (process.env.PERFIL_API_INTERNA || 'http://127.0.0.1:3815') + url,
    { cache: 'no-store' },
  );
  if (!r.ok) notFound();
  const e = await r.json();
  return (
    <main className="min-h-screen bg-slate-100 p-5 text-slate-900">
      <div className="max-w-3xl mx-auto py-8">
        <a className="text-2xl font-black" href="/">
          Trampos.
        </a>
        <section className="mt-8 p-7 rounded-3xl bg-white shadow-sm space-y-4 break-words">
          {e.logo && (
            <img
              src={url + '&logo=1'}
              className="size-24 rounded-xl"
              alt="Logo"
            />
          )}
          <p className="text-emerald-700 font-bold">
            ✓ Empresa aprovada · {e.segmento}
          </p>
          <h1 className="text-3xl font-black">{e.nome}</h1>
          <p>{e.cidade}</p>
          <p>{e.descricao}</p>
          <p>
            {e.concluidas} diárias concluídas ·{' '}
            {e.notas.length
              ? (
                  e.notas.reduce((a: number, b: number) => a + b, 0) /
                  e.notas.length
                ).toFixed(1) + ' ★'
              : 'Sem avaliações'}
          </p>
          <div className="bg-slate-50 rounded-2xl p-5 space-y-2">
            <h2 className="font-bold">Histórico de pagamentos</h2>
            {e.reputacao.respostas ? (
              <>
                <strong className="text-2xl">
                  {Math.round(
                    (100 * e.reputacao.integral) / e.reputacao.respostas,
                  )}
                  % conforme o acordo
                </strong>
                <p>
                  {e.reputacao.integral} de {e.reputacao.respostas} diárias com
                  resposta do profissional.
                </p>
                <p>
                  Parcial · {e.reputacao.parcial} / Não recebido ·{' '}
                  {e.reputacao.pendente} / Regularizado depois ·{' '}
                  {e.reputacao.regularizado}
                </p>
                <p className="text-sm">
                  Diárias sem resposta ficam fora do cálculo. Os pagamentos são
                  informados pelos profissionais e não verificados pelo Trampos.
                </p>
              </>
            ) : (
              <p>Ainda não há respostas dos profissionais sobre pagamentos.</p>
            )}
          </div>
          <a
            className="inline-block rounded-xl px-4 py-3 bg-[#16C784] font-bold"
            href={'/empresas?busca=' + encodeURIComponent(e.nome)}
          >
            Ver diárias
          </a>
        </section>
      </div>
    </main>
  );
}
