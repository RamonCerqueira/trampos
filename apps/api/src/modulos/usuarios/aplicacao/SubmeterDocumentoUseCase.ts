import { z } from 'zod';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { IRepositorioUsuarios } from '../infraestrutura/IRepositorioUsuarios';

const arquivo = z.union([
  z.string().regex(/^\/api\/arquivos\/[a-zA-Z0-9_-]+\.(jpg|png|webp|pdf)$/),
  z.string().url().regex(/^https?:\/\//),
]);

export const schemaDocumento = z.object({
  tipoDocumento: z.enum(['RG', 'CNH', 'PASSAPORTE']).default('CNH'),
  documentoUrl: arquivo,
  documentoVersoUrl: arquivo.optional(),
  selfieUrl: arquivo,
});

export type SubmeterDocumentoEntrada = z.infer<typeof schemaDocumento> & { usuarioId: string };

export class SubmeterDocumentoUseCase {
  constructor(private readonly repositorioUsuarios: IRepositorioUsuarios) {}

  public async executar(entrada: SubmeterDocumentoEntrada) {
    const dados = schemaDocumento.parse(entrada);

    // 1. Atualizar o status do Usuário para PENDING
    for (const url of [dados.documentoUrl, dados.documentoVersoUrl, dados.selfieUrl]) {
      if (url?.startsWith('/') && !url.startsWith('/api/arquivos/' + entrada.usuarioId + '_')) {
        throw new Error('Arquivo não pertence ao usuário.');
      }
    }
    await clientePrisma.usuario.update({
      where: { id: entrada.usuarioId },
      data: { 
        verificacaoStatus: 'PENDING',
        documentoUrl: dados.documentoUrl,
        selfieUrl: dados.selfieUrl,
        verificado: false // Garante que não está verificado até aprovação
      },
    });

    // 2. Registrar no Histórico de Verificação
    await clientePrisma.verificacaoHistorico.create({
      data: {
        usuarioId: entrada.usuarioId,
        statusAnterior: 'IDLE',
        statusNovo: 'PENDING',
        motivo: 'Submissão de documentos via portal.'
      }
    });

    // 3. Criar log operacional (opcional, dependendo do sistema de logs)
    console.log(`[KYC] Usuário ${entrada.usuarioId} submeteu documentos para análise.`);

    return { 
      sucesso: true, 
      mensagem: 'Documentos recebidos. Sua conta está em fase de análise tática.',
      status: 'PENDING' 
    };
  }
}
