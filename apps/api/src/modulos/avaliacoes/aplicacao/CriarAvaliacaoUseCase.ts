import { z } from 'zod';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';

export const schemaAvaliacao = z.object({
  missaoId: z.string().uuid(),
  avaliadoId: z.string().uuid(),
  nota: z.number().min(1).max(5),
  comentario: z.string().max(500).optional(),
});

export type CriarAvaliacaoEntrada = z.infer<typeof schemaAvaliacao> & { avaliadorId: string };

export class CriarAvaliacaoUseCase {
  public async executar(entrada: CriarAvaliacaoEntrada) {
    const dados = schemaAvaliacao.parse(entrada);

    // 1. Criar a avaliação
    const avaliacao = await clientePrisma.avaliacao.create({
      data: {
        nota: dados.nota,
        comentario: dados.comentario,
        avaliadorId: entrada.avaliadorId,
        avaliadoId: dados.avaliadoId,
      },
    });

    // 2. Atualizar a reputação do usuário avaliado
    const mediaAvaliacoes = await clientePrisma.avaliacao.aggregate({
      where: { avaliadoId: dados.avaliadoId },
      _avg: { nota: true },
      _count: { id: true },
    });

    await clientePrisma.usuario.update({
      where: { id: dados.avaliadoId },
      data: {
        reputacao: mediaAvaliacoes._avg.nota || 0,
        // Podemos aumentar o nível do usuário com base no número de avaliações/missões
      },
    });

    return avaliacao;
  }
}
