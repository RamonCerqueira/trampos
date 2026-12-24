import { PrismaClient, TipoUsuario, StatusMissao } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const categorias = [
    'compras',
    'entregas',
    'serviços domésticos',
    'reparos',
    'pet',
    'transporte',
    'limpeza',
    'tecnologia',
    'fotografia',
    'turismo',
    'jardinagem',
    'organização',
    'missões digitais',
    'automóveis',
  ];

  await prisma.categoria.createMany({
    data: categorias.map((nome) => ({ nome })),
    skipDuplicates: true,
  });

  const senhaPadrao = await bcrypt.hash('12345678', 10);

  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@missao.com' },
    update: {},
    create: {
      nome: 'Administrador',
      email: 'admin@missao.com',
      cpf: '00000000001',
      senha: senhaPadrao,
      telefone: '11999990000',
      tipo: TipoUsuario.ADMIN,
      verificado: true,
      ativo: true,
      carteira: { create: { saldo: 0 } },
    },
    include: { carteira: true },
  });

  const cliente = await prisma.usuario.upsert({
    where: { email: 'cliente@missao.com' },
    update: {},
    create: {
      nome: 'Cliente Teste',
      email: 'cliente@missao.com',
      cpf: '00000000002',
      senha: senhaPadrao,
      telefone: '11999990001',
      tipo: TipoUsuario.CLIENTE,
      verificado: true,
      ativo: true,
      carteira: { create: { saldo: 250 } },
    },
    include: { carteira: true },
  });

  const executor = await prisma.usuario.upsert({
    where: { email: 'executor@missao.com' },
    update: {},
    create: {
      nome: 'Executor Teste',
      email: 'executor@missao.com',
      cpf: '00000000003',
      senha: senhaPadrao,
      telefone: '11999990002',
      tipo: TipoUsuario.EXECUTOR,
      verificado: true,
      ativo: true,
      carteira: { create: { saldo: 0 } },
    },
    include: { carteira: true },
  });

  const categoriaEntregas = await prisma.categoria.findFirst({ where: { nome: 'entregas' } });
  if (!categoriaEntregas) {
    throw new Error('Categoria entregas não encontrada.');
  }

  const missaoExistente = await prisma.missao.findFirst({
    where: { titulo: 'Entrega expressa de documento' },
  });

  if (!missaoExistente) {
    await prisma.missao.create({
      data: {
        titulo: 'Entrega expressa de documento',
        descricao: 'Levar um envelope do Centro para a Vila Mariana.',
        valor: 35,
        status: StatusMissao.ABERTA,
        clienteId: cliente.id,
        categoriaId: categoriaEntregas.id,
        latitude: -23.55052,
        longitude: -46.633308,
        endereco: 'São Paulo - SP',
        historico: {
          create: {
            statusNovo: StatusMissao.ABERTA,
            observacao: 'Missão criada via seed.',
          },
        },
      },
    });
  }

  await prisma.notificacao.createMany({
    data: [
      {
        usuarioId: admin.id,
        titulo: 'Seed concluída',
        mensagem: 'Ambiente inicial pronto para testes.',
        tipo: 'SISTEMA',
      },
      {
        usuarioId: cliente.id,
        titulo: 'Bem-vindo(a)!',
        mensagem: 'Seu usuário de teste foi criado com sucesso.',
        tipo: 'SISTEMA',
      },
      {
        usuarioId: executor.id,
        titulo: 'Bem-vindo(a)!',
        mensagem: 'Seu usuário de executor foi criado com sucesso.',
        tipo: 'SISTEMA',
      },
    ],
    skipDuplicates: true,
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    await prisma.$disconnect();
    throw e;
  });

