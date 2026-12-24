import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { CONFIG_TARIFAS_PADRAO, ConfigTarifas } from '@/modulos/missoes/dominio/calcularPrecificacaoMissao';

export async function obterConfiguracaoSistema(): Promise<ConfigTarifas> {
  try {
    const registro = await clientePrisma.configuracaoSistema.findUnique({
      where: { id: 'default' },
    });
    if (!registro) return { ...CONFIG_TARIFAS_PADRAO };
    return {
      taxaBaseEntrega: registro.taxaBaseEntrega,
      valorPorKm: registro.valorPorKm,
      entregaMinima: registro.entregaMinima,
      distanciaMaximaKm: registro.distanciaMaximaKm,
      margemEntregaPercent: registro.margemEntregaPercent,
      comissaoPadraoPercent: registro.comissaoPadraoPercent,
      comissaoElitePercent: registro.comissaoElitePercent,
      taxaDestaqueUrgente: registro.taxaDestaqueUrgente,
    };
  } catch {
    return { ...CONFIG_TARIFAS_PADRAO };
  }
}

export async function registrarLogAdmin(
  adminId: string,
  acao: string,
  alvoTipo?: string,
  alvoId?: string,
  detalhes?: Record<string, any>
) {
  try {
    await clientePrisma.logAdmin.create({
      data: { adminId, acao, alvoTipo, alvoId, detalhes },
    });
  } catch {
    // Log de auditoria nunca deve bloquear a operação principal
  }
}
