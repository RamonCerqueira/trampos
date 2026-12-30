-- CreateTable
CREATE TABLE "te_empresas" (
    "assinatura" TEXT,
    "clienteStripe" TEXT,
    "checkout" TEXT,
    "id" TEXT NOT NULL,
    "dono" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "perfil" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "parecer" TEXT NOT NULL DEFAULT '',
    "plano" TEXT NOT NULL DEFAULT 'Básico',
    "solicitado" TEXT,
    "gestores" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "unidades" JSONB NOT NULL DEFAULT '[]',
    "criado" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "te_empresas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "te_turnos" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3) NOT NULL,
    "funcao" TEXT NOT NULL,
    "vagas" INTEGER NOT NULL,
    "centavos" INTEGER NOT NULL,
    "detalhes" JSONB NOT NULL,
    "codigo" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ABERTO',

    CONSTRAINT "te_turnos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "te_inscricoes" (
    "id" TEXT NOT NULL,
    "turnoId" TEXT NOT NULL,
    "agente" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CANDIDATO',
    "registro" JSONB NOT NULL DEFAULT '{}',
    "criado" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "te_inscricoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "te_agendas" (
    "usuarioId" TEXT NOT NULL,
    "dados" JSONB NOT NULL,

    CONSTRAINT "te_agendas_pkey" PRIMARY KEY ("usuarioId")
);

-- CreateTable
CREATE TABLE "te_historico" (
    "id" TEXT NOT NULL,
    "autor" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "alvo" TEXT NOT NULL,
    "criado" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "te_historico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "te_empresas_assinatura_key" ON "te_empresas"("assinatura");

-- CreateIndex
CREATE UNIQUE INDEX "te_empresas_clienteStripe_key" ON "te_empresas"("clienteStripe");

-- CreateIndex
CREATE UNIQUE INDEX "te_empresas_checkout_key" ON "te_empresas"("checkout");

-- CreateIndex
CREATE UNIQUE INDEX "te_empresas_dono_key" ON "te_empresas"("dono");

-- CreateIndex
CREATE UNIQUE INDEX "te_empresas_cnpj_key" ON "te_empresas"("cnpj");

-- CreateIndex
CREATE INDEX "te_turnos_empresaId_inicio_idx" ON "te_turnos"("empresaId", "inicio");

-- CreateIndex
CREATE INDEX "te_turnos_status_inicio_idx" ON "te_turnos"("status", "inicio");

-- CreateIndex
CREATE INDEX "te_inscricoes_agente_status_idx" ON "te_inscricoes"("agente", "status");

-- CreateIndex
CREATE UNIQUE INDEX "te_inscricoes_turnoId_agente_key" ON "te_inscricoes"("turnoId", "agente");

-- CreateIndex
CREATE INDEX "te_historico_alvo_criado_idx" ON "te_historico"("alvo", "criado");

-- AddForeignKey
ALTER TABLE "te_turnos" ADD CONSTRAINT "te_turnos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "te_empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "te_inscricoes" ADD CONSTRAINT "te_inscricoes_turnoId_fkey" FOREIGN KEY ("turnoId") REFERENCES "te_turnos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
