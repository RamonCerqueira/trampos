-- CreateTable
CREATE TABLE "trampos_connect" (
    "usuarioId" TEXT NOT NULL,
    "destino" TEXT NOT NULL,
    "automatico" BOOLEAN NOT NULL DEFAULT false,
    "minimo" INTEGER NOT NULL DEFAULT 5000,

    CONSTRAINT "trampos_connect_pkey" PRIMARY KEY ("usuarioId")
);

-- CreateTable
CREATE TABLE "trampos_repasses" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "destino" TEXT NOT NULL,
    "centavos" INTEGER NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'RESERVADO',
    "transferencia" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trampos_repasses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trampos_pix" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "centavos" INTEGER NOT NULL,
    "pago" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trampos_pix_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trampos_connect_destino_key" ON "trampos_connect"("destino");

-- CreateIndex
CREATE UNIQUE INDEX "trampos_repasses_transferencia_key" ON "trampos_repasses"("transferencia");

-- CreateIndex
CREATE INDEX "trampos_repasses_usuarioId_estado_idx" ON "trampos_repasses"("usuarioId", "estado");
