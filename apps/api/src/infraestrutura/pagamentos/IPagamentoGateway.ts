export type ProvedorPagamento = 'stripe' | 'mercadopago' | 'asaas' | 'sandbox';

export interface CriarCobrancaPixEntrada {
  usuarioId: string;
  email: string;
  nome: string;
  cpf: string;
  valor: number;
  descricao: string;
  idempotencyKey: string;
}

export interface CobrancaPixResultado {
  txId: string;
  qrCode: string;
  qrCodeBase64?: string;
  qrCodeUrl?: string;
  status: 'PENDENTE' | 'APROVADO';
  provedor: ProvedorPagamento;
  expiraEm?: string;
}

export interface SolicitarSaquePixEntrada {
  usuarioId: string;
  valor: number;
  chavePix: string;
  idempotencyKey: string;
}

export interface SaquePixResultado {
  transferenciaId: string;
  status: 'PROCESSANDO' | 'CONCLUIDO' | 'FALHOU';
  provedor: ProvedorPagamento;
}

export interface IPagamentoGateway {
  readonly nome: ProvedorPagamento;
  criarCobrancaPix(entrada: CriarCobrancaPixEntrada): Promise<CobrancaPixResultado>;
  solicitarSaquePix(entrada: SolicitarSaquePixEntrada): Promise<SaquePixResultado>;
}
