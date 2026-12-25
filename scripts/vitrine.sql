-- AlterTable
ALTER TABLE "missoes" ADD COLUMN     "exclusivaParaId" TEXT;

-- AlterTable
ALTER TABLE "trampos_perfis_publicos" ADD COLUMN     "apelido" TEXT,
ADD COLUMN     "disponivel" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "trampos_portfolio" (
    "id" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "legenda" TEXT NOT NULL,
    "imagem" BYTEA NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trampos_portfolio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trampos_favoritos" (
    "clienteId" TEXT NOT NULL,
    "agenteId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trampos_favoritos_pkey" PRIMARY KEY ("clienteId","agenteId")
);

-- CreateIndex
CREATE INDEX "trampos_portfolio_autorId_criadoEm_idx" ON "trampos_portfolio"("autorId", "criadoEm");

-- CreateIndex
CREATE INDEX "missoes_exclusivaParaId_status_idx" ON "missoes"("exclusivaParaId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "trampos_perfis_publicos_apelido_key" ON "trampos_perfis_publicos"("apelido");
