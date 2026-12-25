-- CreateTable
CREATE TABLE "trampos_chamados" (
    "numero" SERIAL NOT NULL,
    "autorId" TEXT NOT NULL,
    "assunto" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'ABERTO',
    "referencia" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trampos_chamados_pkey" PRIMARY KEY ("numero")
);

-- CreateTable
CREATE TABLE "trampos_respostas" (
    "id" SERIAL NOT NULL,
    "chamadoId" INTEGER NOT NULL,
    "autorId" TEXT NOT NULL,
    "equipe" BOOLEAN NOT NULL,
    "texto" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trampos_respostas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trampos_bloqueios" (
    "autorId" TEXT NOT NULL,
    "alvoId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trampos_bloqueios_pkey" PRIMARY KEY ("autorId","alvoId")
);

-- CreateTable
CREATE TABLE "trampos_perfis_publicos" (
    "usuarioId" TEXT NOT NULL,
    "visivel" BOOLEAN NOT NULL DEFAULT true,
    "especialidades" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "trampos_perfis_publicos_pkey" PRIMARY KEY ("usuarioId")
);

-- CreateIndex
CREATE INDEX "trampos_chamados_autorId_atualizadoEm_idx" ON "trampos_chamados"("autorId", "atualizadoEm");

-- CreateIndex
CREATE INDEX "trampos_chamados_estado_atualizadoEm_idx" ON "trampos_chamados"("estado", "atualizadoEm");

-- CreateIndex
CREATE INDEX "trampos_respostas_chamadoId_id_idx" ON "trampos_respostas"("chamadoId", "id");

-- CreateIndex
CREATE INDEX "trampos_bloqueios_alvoId_idx" ON "trampos_bloqueios"("alvoId");

-- AddForeignKey
ALTER TABLE "trampos_respostas" ADD CONSTRAINT "trampos_respostas_chamadoId_fkey" FOREIGN KEY ("chamadoId") REFERENCES "trampos_chamados"("numero") ON DELETE RESTRICT ON UPDATE CASCADE;
