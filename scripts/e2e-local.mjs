import { PrismaClient } from '@prisma/client';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { io } from 'socket.io-client';
const db = new PrismaClient({
  datasourceUrl: 'postgresql://qa@127.0.0.1:55482/postgres',
});
const base = 'http://127.0.0.1:3816';
async function api(
  path,
  token,
  body,
  negative = false,
  method = body ? 'POST' : 'GET',
) {
  const r = await fetch(base + '/api/' + path, {
    method,
    redirect: 'error',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  console.log(path, r.status, data.mensagem?.slice(0, 130) ?? '');
  assert(negative ? r.status >= 400 && r.status < 500 : r.ok, path);
  return data;
}
let socket;
try {
  assert.equal((await api('saude')).provedorPagamento, 'sandbox');
  const { id: categoriaId } = await db.categoria.upsert({
    where: { nome: 'Teste' },
    create: { nome: 'Teste' },
    update: {},
  });
  async function conta(tipo, cpf) {
    const email = tipo.toLowerCase() + randomUUID() + '@example.test',
      senha = randomUUID() + 'Aa1!';
    const cad = {
      email,
      senha,
      tipo,
      cpf,
      nome: 'QA ' + tipo,
      telefone: '11000000000',
      cep: '01001000',
    };
    const { id } = await api('autenticacao/cadastro', null, cad);
    assert(await db.usuario.findUnique({ where: { id } }));
    await api('autenticacao/cadastro', null, cad, true);
    const { token } = await api('autenticacao/login', null, { email, senha });
    assert(token);
    await api('usuarios/me', token);
    return { id, token, email, senha };
  }
  function cpf() {
    let s = String(Math.floor(Math.random() * 9e8) + 1e8);
    for (let i = 0; i < 2; i++)
      s +=
        (([...s].reduce((n, d, j) => n + Number(d) * (s.length + 1 - j), 0) *
          10) %
          11) %
        10;
    return s;
  }
  const cliente = await conta('CLIENTE', cpf()),
    executor = await conta('EXECUTOR', cpf());
  const c = cliente.token,
    e = executor.token;
  await api('admin/metricas', c, undefined, true);
  const gps = { latitude: -23.55, longitude: -46.63 };
  const tarefa = {
    titulo: 'Missão QA',
    descricao: 'Teste de integração local',
    categoriaId,
    valor: 100,
    ...gps,
  };
  const saldo = async (t) => (await api('carteira/saldo', t)).saldo;
  await api('missoes', c, tarefa, true);
  await api('carteira/depositar', c, { valor: 500 });
  assert.equal(await saldo(c), 500);
  const { id, valorTotalDebito } = await api('missoes', c, tarefa);
  assert.equal(await saldo(c), 500 - valorTotalDebito);
  const acao = (nome, t = e, d = {}, neg = false) =>
    api('missoes/' + id + '/' + nome, t, d, neg);
  await acao('aceitar');
  await acao('aceitar', e, {}, true);
  const chat = (await api('chats', c)).find((x) => x.missaoId === id);
  if (chat) {
    socket = io('http://127.0.0.1:3815', {
      auth: { token: e },
      transports: ['websocket'],
      reconnection: false,
    });
    const eventos = [];
    socket.onAny((ev) => eventos.push(ev));
    await new Promise((resolve) => {
      socket.once('connect', resolve);
      setTimeout(resolve, 1500);
    });
    socket.emit('entrar_chat', chat.id);
    const path = 'chats/' + chat.id + '/mensagens';
    await api(path, c, { conteudo: 'Teste QA' });
    assert(JSON.stringify(await api(path, e)).includes('Teste QA'));
    await new Promise((r) => setTimeout(r, 500));
    assert(
      socket.connected &&
        eventos.includes('chat:' + chat.id) &&
        eventos.includes('notificacao'),
    );
  } else assert.fail('chat ausente');
  await acao('iniciar');
  await acao('checkin', e, gps);
  await acao('provas', e, {
    url: 'https://example.test/qa.jpg',
    tipo: 'FOTO',
    ...gps,
  });
  await acao('concluir');
  async function simultaneas(path) {
    const respostas = await Promise.all(
      [1, 2].map(() =>
        fetch(base + '/api/' + path, {
          method: 'POST',
          headers: {
            authorization: 'Bearer ' + c,
            'content-type': 'application/json',
          },
          body: '{}',
        }),
      ),
    );
    const codigos = respostas.map((r) => r.status).sort();
    console.log(path, codigos);
    assert.deepEqual(codigos, [200, 400]);
  }
  await simultaneas('missoes/' + id + '/pagar');
  await acao('pagar', c, {}, true);
  const recebido = await saldo(e);
  console.log({ recebido, valorTotalDebito });
  assert(recebido > 0 && recebido <= valorTotalDebito);
  await api('avaliacoes', c, {
    missaoId: id,
    avaliadoId: executor.id,
    nota: 5,
    comentario: 'Teste',
  });
  await api('carteira/sacar', e, { valor: 20, chavePix: executor.email });
  assert.equal(await saldo(e), recebido - 20);
  await api('notificacoes', e);
  const outra = await api('missoes', c, tarefa);
  await simultaneas('missoes/' + outra.id + '/cancelar');
  assert.equal(await saldo(c), 500 - valorTotalDebito);
  const admin = await conta('CLIENTE', cpf());
  await db.usuario.update({ where: { id: admin.id }, data: { tipo: 'ADMIN' } });
  const { token: a } = await api('autenticacao/login', null, {
    email: admin.email,
    senha: admin.senha,
  });
  await api('admin/metricas', a);
  async function enviarImagem(dono = e, visitante = c) {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    );
    const form = new FormData();
    form.append('file', new Blob([png], { type: 'image/png' }), 'teste.png');
    const headers = { authorization: 'Bearer ' + dono };
    const resposta = await fetch(base + '/api/upload', {
      method: 'POST',
      headers,
      body: form,
    });
    assert(resposta.ok);
    const { url } = await resposta.json();
    assert(url.startsWith('/api/arquivos/'));
    const arquivo = await fetch(base + url, { headers });
    assert.deepEqual(Buffer.from(await arquivo.arrayBuffer()), png);
    assert.equal(
      (
        await fetch(base + url, {
          headers: { authorization: 'Bearer ' + visitante },
        })
      ).status,
      403,
    );
    console.log('Upload PNG, leitura e privacidade OK');
    return url;
  }
  await api('usuarios/verificacao', e, {
    documentoUrl: await enviarImagem(),
    selfieUrl: await enviarImagem(),
  });
  assert(
    JSON.stringify(await api('admin/verificacoes', a)).includes(executor.id),
  );
  await api(
    'admin/verificacoes/' + executor.id,
    a,
    { status: 'APPROVED' },
    false,
    'PATCH',
  );
  assert(
    (await db.usuario.findUnique({ where: { id: executor.id } })).verificado,
  );
  const disputa = await api('missoes', c, tarefa);
  await api('missoes/' + disputa.id + '/aceitar', e, {});
  await api('missoes/' + disputa.id + '/disputar', c, {
    motivo: 'Teste de mediação',
  });
  await api('admin/missoes/' + disputa.id + '/resolver', a, {
    decisao: 'ESTORNAR_CLIENTE',
    motivo: 'Teste local',
  });
  assert.equal(await saldo(c), 500 - valorTotalDebito);
  const assunto = 'Ajuda com a missão de teste';
  const aberto = await api('suporte', c, {
    assunto,
    categoria: 'Missões',
    texto: 'Minha dúvida de integração.',
    referencia: id,
  });
  const n = aberto.numero;
  assert(n > 0);
  const detalhe = 'suporte?numero=' + n;
  const fila = 'suporte?equipe=1';
  assert.equal((await api(detalhe, c)).mensagens.length, 1);
  await api(detalhe, e, undefined, true);
  await api(fila, e, undefined, true);
  await api('suporte', e, { numero: n, texto: 'sem permissão' }, true, 'PATCH');
  assert((await api(fila + '&q=' + n, a)).itens.some((x) => x.numero === n));
  assert.equal(
    (
      await api(
        fila,
        a,
        { numero: n, estado: 'EM_ATENDIMENTO' },
        false,
        'PATCH',
      )
    ).estado,
    'EM_ATENDIMENTO',
  );
  assert.equal(
    (
      await api(
        fila,
        a,
        { numero: n, texto: 'Resposta de teste' },
        false,
        'PATCH',
      )
    ).estado,
    'AGUARDANDO_USUARIO',
  );
  assert.equal(
    (await api(detalhe, c)).mensagens.at(-1).texto,
    'Resposta de teste',
  );
  assert.equal(
    (await api('suporte', c, { numero: n, texto: 'Obrigado!' }, false, 'PATCH'))
      .estado,
    'ABERTO',
  );
  await api(fila, a, { numero: n, estado: 'RESOLVIDO' }, false, 'PATCH');
  assert.equal(
    (await api('suporte', c, { numero: n, estado: 'ABERTO' }, false, 'PATCH'))
      .estado,
    'ABERTO',
  );
  assert((await api('notificacoes', c)).some((x) => x.tipo === 'SUPORTE'));
  assert(
    (await api('notificacoes', a)).some((x) => x.tipo === 'SUPORTE_ADMIN'),
  );
  const perfil = 'usuarios/' + executor.id + '/publico';
  const pub = await api(perfil);
  assert(pub.stats.totalAvaliacoes >= 1);
  assert(
    !('cpf' in pub || 'email' in pub || 'telefone' in pub || 'latitude' in pub),
  );
  const priv = 'usuarios/visibilidade';
  await api(
    priv,
    e,
    { visivel: false, especialidades: 'Compras' },
    false,
    'PATCH',
  );
  await api(perfil, null, undefined, true);
  await api(
    priv,
    e,
    { visivel: true, especialidades: 'Compras' },
    false,
    'PATCH',
  );
  assert.equal((await api(perfil)).especialidades, 'Compras');
  await api(priv, c, { alvoId: executor.id, bloquear: true }, false, 'PATCH');
  await api(
    'chats/' + chat.id + '/mensagens',
    e,
    { conteudo: 'Bloqueado' },
    true,
  );
  await api('missoes', c, { ...tarefa, convidadoId: executor.id }, true);
  await api(priv, c, { alvoId: executor.id, bloquear: false }, false, 'PATCH');
  const convite = await api('missoes', c, {
    ...tarefa,
    convidadoId: executor.id,
  });
  assert(
    (await api('notificacoes', e)).some(
      (x) => x.tipo === 'CONVITE' && x.mensagem.includes(convite.id),
    ),
  );
  await api('missoes/' + convite.id + '/cancelar', c, {});
  assert.equal(await saldo(c), 500 - valorTotalDebito);
  console.log(
    'Atendimento, permissões, perfis, bloqueios, convites e notificações OK',
  );
  const slug = 'qa-' + randomUUID().slice(0, 8);
  const pref = {
    visivel: true,
    apelido: slug,
    especialidades: 'Compras',
    disponivel: false,
  };
  await api(priv, e, pref, false, 'PATCH');
  await api(priv, c, pref, true, 'PATCH');
  await api(priv, c, { ...pref, apelido: 'c-' + slug }, false, 'PATCH');
  const direto = { ...tarefa, convidadoId: executor.id, exclusiva: true };
  await api('missoes', c, direto, true);
  await api(priv, e, { ...pref, disponivel: true }, false, 'PATCH');
  const fav = 'usuarios/favoritos',
    publico = 'usuarios/' + slug + '/publico';
  await api(fav, c, { agenteId: executor.id, salvar: true }, false, 'PATCH');
  assert((await api(fav, c)).some((x) => x.id === executor.id));
  const album = new FormData();
  album.append(
    'foto',
    new Blob(
      [
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          'base64',
        ),
      ],
      { type: 'image/png' },
    ),
    'qa.png',
  );
  album.append('legenda', 'Serviço de teste');
  const uploadV = await fetch(base + '/api/usuarios/portfolio', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + e },
    body: album,
  });
  assert.equal(uploadV.status, 201);
  const fotoV = (await uploadV.json()).id;
  assert.equal((await api(publico)).portfolio[0].id, fotoV);
  const imagemV = base + '/api/' + publico + '?trabalho=' + fotoV;
  assert.equal(
    (await fetch(imagemV)).headers.get('content-type'),
    'image/jpeg',
  );
  await api(priv, e, { ...pref, visivel: false }, false, 'PATCH');
  assert.equal((await fetch(imagemV)).status, 404);
  await api(priv, e, { ...pref, disponivel: true }, false, 'PATCH');
  const terceiro = await conta('EXECUTOR', cpf());
  const antes = await saldo(c);
  const proposta = await api('missoes', c, direto);
  const caminho = 'missoes/' + proposta.id;
  await api(caminho, terceiro.token, undefined, true);
  await api(caminho + '/aceitar', terceiro.token, {}, true);
  assert(
    !(await api('missoes', terceiro.token)).some((x) => x.id === proposta.id),
  );
  assert((await api('missoes/minhas', e)).some((x) => x.id === proposta.id));
  await api(caminho + '/cancelar', e, {});
  await api(caminho + '/cancelar', e, {}, true);
  assert.equal(await saldo(c), antes);
  const aceita = await api('missoes', c, direto);
  await api('missoes/' + aceita.id + '/aceitar', e, {});
  await api('missoes/' + aceita.id + '/iniciar', e, {});
  assert.equal((await api('missoes/' + aceita.id, e)).status, 'EM_EXECUCAO');
  await db.avaliacao.createMany({
    data: Array.from({ length: 6 }, (_, i) => ({
      avaliadoId: executor.id,
      avaliadorId: cliente.id,
      nota: 1 + (i % 5),
    })),
  });
  const pag1 = await api(publico),
    pag2 = await api(publico + '?pagina=2');
  assert.equal(pag1.avaliacoes.length, 5);
  assert.equal(pag2.avaliacoes.length, 2);
  assert.equal(
    new Set([...pag1.avaliacoes, ...pag2.avaliacoes].map((a) => a.id)).size,
    7,
  );
  assert.equal(
    pag1.distribuicao.reduce((n, x) => n + x._count, 0),
    7,
  );
  console.log('VITRINE', slug);
  {
    const org = (token, acao, body = {}, neg = false) =>
      api('empresas', token, { acao, ...body }, neg);
    const local = {
      nome: 'Centro',
      cidade: 'São Paulo',
      lat: -23.55,
      lng: -46.63,
      endereco: 'Rua de teste',
    };
    const cadastro = {
      nome: 'Mercado QA',
      razao: 'Mercado QA Ltda',
      cnpj: (() => {
        let n =
          String(Math.floor(Math.random() * 90000000) + 10000000) + '0001';
        for (let i = 0; i < 2; i++) {
          let sum = 0;
          for (let j = 0; j < n.length; j++)
            sum += Number(n[j]) * (((n.length - j - 1) % 8) + 2);
          n += String(((11 - (sum % 11)) % 11) % 10);
        }
        return n;
      })(),
      segmento: 'Varejo',
      responsavel: 'QA',
      documento: await enviarImagem(c, e),
      local,
    };
    await org(e, 'cadastrar', cadastro, true);
    const empresaId = (await org(c, 'cadastrar', cadastro)).id;
    const cmd = (token, acao, params = {}, neg = false) =>
      org(token, acao, { empresaId, ...params }, neg);
    const turno = {
      funcao: 'Atendente',
      inicio: new Date(Date.now() + 600000).toISOString(),
      fim: new Date(Date.now() + 36000000).toISOString(),
      centavos: 18000,
      necessarios: 4,
      equipe: 3,
      unidade: 0,
      intervalo: 60,
      regime: 'CLT',
    };
    await cmd(c, 'publicar', { turnos: [turno] }, true);
    await cmd(c, 'moderar', { status: 'APROVADA', parecer: 'Teste' }, true);
    await cmd(a, 'moderar', { status: 'APROVADA', parecer: 'Teste' });
    await cmd(c, 'publicar', {
      turnos: [turno, { ...turno, funcao: 'Caixa' }],
    });
    await cmd(c, 'publicar', { turnos: [turno] }, true);
    const { turnos } = await api('empresas', c);
    const [t, t2] = turnos;
    const turnoId = t.id;
    assert.equal(t.vagas, 1);
    const vitrine = await api('empresas?publico=' + empresaId);
    assert(!vitrine.cnpj && !vitrine.perfil);
    const feed = await api('empresas', e);
    assert(!feed.turnos[0].codigo && !feed.turnos[0].detalhes.local.endereco);
    const pref = {horarios:[1],minimo:0,raio:25,centro:{lat:-23.5551,lng:-46.6123},compartilharDistancia:false};
    await cmd(e,'agenda',pref);
    await cmd(e, 'candidatar', { turnoId });
    const inscricao = async()=> (await api('empresas', c)).turnos.find(x=>x.id===turnoId).candidatos[0];
    assert.equal((await inscricao()).km,null);
    await cmd(e,'agenda',{...pref,compartilharDistancia:true});
    assert(Number.isInteger((await inscricao()).km));
    assert(!JSON.stringify(await inscricao()).includes('centro'));
    await cmd(e,'mensagem',{turnoId,texto:'Posso levar uniforme?'});
    assert.equal((await inscricao()).registro.chat.at(-1).lado,'agente');
    await cmd(terceiro.token, 'candidatar', { turnoId });
    const res = await Promise.all(
      [executor.id, terceiro.id].map((agente) =>
        fetch(base + '/api/empresas', {
          method: 'POST',
          headers: {
            authorization: 'Bearer ' + c,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            empresaId,
            turnoId,
            acao: 'selecionar',
            agente,
            referencia: 'QA-1',
          }),
        }),
      ),
    );
    assert.equal(res.filter((r) => r.ok).length, 1);
    const [escolhido, outro] = res[0].ok
      ? [executor, terceiro]
      : [terceiro, executor];
    const passo = (token, acao, obj = {}, neg = false) =>
      cmd(token, acao, { turnoId, agente: escolhido.id, ...obj }, neg);
    const tok = escolhido.token;
    await passo(outro.token, 'confirmar', {}, true);
    await passo(tok, 'confirmar');
    await cmd(tok, 'candidatar', { turnoId: t2.id }, true);
    const pos = {
      codigo: t.codigo,
      latitude: local.lat,
      longitude: local.lng,
      precisao: 10,
    };
    await passo(tok, 'entrada', { ...pos, latitude: 0 }, true);
    await passo(tok, 'entrada', { ...pos, codigo: 'erro' }, true);
    for (const acao of ['entrada', 'pausa', 'retorno', 'saida'])
      await passo(tok, acao, pos);
    await passo(c, 'registrar', { meio: 'PIX' }, true);
    await passo(tok, 'avaliar', { nota: 5, recebimento: 'INTEGRAL' }, true);
    await passo(c, 'aprovar');
    await passo(tok, 'avaliar', { nota: 5 }, true);
    await passo(tok, 'avaliar', {
      nota: 5,
      recebimento: 'INTEGRAL',
      comentario: 'privado-qa',
    });
    await passo(tok, 'avaliar', { nota: 1, recebimento: 'PARCIAL' }, true);
    await passo(c, 'avaliar', { nota: 4 });
    await passo(c, 'registrar', { meio: 'PIX' });
    await passo(c, 'registrar', { meio: 'PIX' }, true);
    await passo(c, 'avaliar', { nota: 1 }, true);
    assert.equal(
      (await api('usuarios/' + escolhido.id + '/publico')).diarias.media,
      4,
    );
    const rep = await api('empresas?publico=' + empresaId);
    assert.equal(rep.reputacao.integral, 1);
    assert(!JSON.stringify(rep).includes('privado-qa'));
    assert.equal((await api('empresas?publico=' + empresaId)).notas[0], 5);

    const prof = await conta('CLIENTE', cpf());
    await cmd(prof.token, 'unidade', local, true);
    await cmd(c, 'gestor', { email: prof.email });
    await cmd(prof.token, 'unidade', local, true);
    await cmd(c, 'unidade', local);
    await cmd(c, 'plano', { plano: 'Business' });
    await cmd(a, 'plano', { plano: 'Business' });
    await cmd(c, 'publicar', {
      turnos: [{ ...turno, regime: 'Autônomo', funcao: 'Fotografia' }],
    });
    const foto = (await api('empresas', prof.token)).turnos.find(
      (x) => x.funcao === 'Fotografia',
    );
    const op = (token, acao, body = {}, neg = false) =>
      cmd(token, acao, { agente: outro.id, turnoId: foto.id, ...body }, neg);
    await op(outro.token, 'candidatar');
    await op(prof.token, 'selecionar', { referencia: 'Contrato de teste' });
    await op(outro.token, 'confirmar');
    await op(outro.token, 'entrada', { ...pos, codigo: foto.codigo });
    await op(outro.token, 'saida');
    await op(prof.token, 'contestar', { motivo: 'Conferir horas' });
    await op(a, 'resolver', { status: 'CONCLUIDA', motivo: 'Teste resolvido' });
    const sc = await saldo(c),
      se = await saldo(outro.token);
    await op(prof.token, 'pagar', { total: 20700 }, true);
    await op(c, 'pagar', { total: 18000 }, true);
    await op(c, 'pagar', { total: 20700 }, true);
    await op(c, 'registrar', { meio: 'Transferência' });
    const ver = async () =>
      (await api('empresas?publico=' + empresaId)).reputacao;
    assert.equal((await ver()).respostas, 1);
    await op(outro.token, 'avaliar', { nota: 2, recebimento: 'PARCIAL' });
    assert.equal((await ver()).parcial, 1);
    await op(c, 'regularizar', {}, true);
    await op(outro.token, 'regularizar');
    await op(outro.token, 'regularizar', {}, true);
    assert.equal((await ver()).regularizado, 1);
    assert.equal((await ver()).media, 3.5);
    assert.equal(await saldo(c), sc);
    assert.equal(await saldo(outro.token), se);
    await cmd(c, 'gestor', { email: prof.email });
    assert.equal((await api('empresas', prof.token)).empresas.length, 0);
    assert.equal(t.detalhes.modalidade, 'ESCALA');
    const avulsa = { ...turno, modalidade: 'AVULSA', funcao: 'Recepção', equipe: 0, necessarios: 2 };
    await cmd(e, 'publicar', { turnos: [avulsa] }, true);
    await cmd(c, 'publicar', { turnos: [{ ...avulsa, equipe: 1 }] }, true);
    await cmd(c, 'publicar', { turnos: [avulsa, { ...turno, funcao: 'Barista' }] }, true);
    await cmd(c, 'publicar', { turnos: [avulsa] });
    const diaria = (await api('empresas', c)).turnos.find(x => x.funcao === avulsa.funcao);
    assert.equal(diaria.detalhes.modalidade, 'AVULSA');
    assert.equal(diaria.vagas, 2);
    console.log('EMPRESAS OK');
  }
  await api('autenticacao/logout', c, {});
  console.log('Fluxo concluído');
} finally {
  socket?.disconnect();
  await db.$disconnect();
}
