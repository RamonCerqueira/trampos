import { z } from 'zod';
import { publicarEvento } from '@/eventos/barramentoEventos';
import { EVENTOS } from '@/eventos/nomesEventos';
import { Missao } from '../dominio/Missao';
import { IRepositorioMissoes } from '../infraestrutura/IRepositorioMissoes';
import { clientePrisma } from '@/infraestrutura/bancoDeDados/clientePrisma';
import { obterConfiguracaoSistema } from '@/infraestrutura/configuracoes/obterConfiguracaoSistema';
import { calcularPrecificacaoMissao } from '../dominio/calcularPrecificacaoMissao';

export const schemaCriarMissao = z.object({
  titulo: z.string().min(3),
  descricao: z.string().min(10),
  categoriaId: z.string().uuid(),
  exclusivaParaId:z.string().uuid().optional(),valor: z.number().min(10, { message: 'O valor mínimo da missão é R$ 10,00' }),
  prazo: z.coerce.date().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  origemLatitude: z.number().min(-90).max(90).optional(),
  origemLongitude: z.number().min(-180).max(180).optional(),
  origemEndereco: z.string().optional(),
  distanciaEstimadaKm: z.number().min(0).optional(),
  tipoOperacao: z.enum(['LOCAL', 'LEVA_E_TRAZ', 'COMPRA']).default('LOCAL'),
  valorEstimadoItens: z.number().min(0).optional(),
  itensLista: z
    .array(
      z.object({
        id: z.string(),
        nome: z.string().min(1),
        qtd: z.string().optional(),
        concluido: z.boolean().optional(),
      })
    )
    .optional(),
  porteItem: z.enum(['PEQUENO', 'MEDIO', 'GRANDE']).optional(),
  contatoColetaNome: z.string().optional(),
  contatoColetaTel: z.string().optional(),
  lojaPreferida: z.string().optional(),
  endereco: z.string().optional(),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  referencia: z.string().optional(),
  contatoNome: z.string().optional(),
  contatoTel: z.string().optional(),
  horarioInicio: z.coerce.date().optional(),
  horarioFim: z.coerce.date().optional(),
  urgente: z.boolean().default(false),
});

export type CriarMissaoEntrada = z.infer<typeof schemaCriarMissao> & { clienteId: string };

export const TAXA_DESTAQUE_URGENTE = 4.9;

export function calcularCustoPublicacaoMissao(valorMissao: number, urgente: boolean) {
  const taxaDestaque = urgente ? TAXA_DESTAQUE_URGENTE : 0;
  const valorTotalDebito = Number((valorMissao + taxaDestaque).toFixed(2));
  return { taxaDestaque, valorTotalDebito };
}

export class CriarMissaoUseCase {
  constructor(private readonly repositorioMissoes: IRepositorioMissoes) {}

  public async executar(entrada: CriarMissaoEntrada) {
    const dados = schemaCriarMissao.parse(entrada);
    const config = await obterConfiguracaoSistema();
    const possuiEntrega = dados.tipoOperacao === 'LEVA_E_TRAZ' || dados.tipoOperacao === 'COMPRA';
    const preco = calcularPrecificacaoMissao({
      recompensaMissao: dados.valor,
      distanciaKm: dados.distanciaEstimadaKm ?? 0,
      possuiEntrega,
      urgente: dados.urgente,
      config,
    });

    if (preco.foraDeCobertura) {
      throw new Error('A distância informada está fora da área de cobertura atual.');
    }

    const taxaDestaque = preco.taxaDestaqueUrgente;
    const valorTotalDebito = preco.valorTotalCobrado;

    // Lógica de Escrow + Entrega (km + margem sistema) + Destaque Urgente
    const carteira = await clientePrisma.carteiraUsuario.findUnique({ 
      where: { usuarioId: entrada.clienteId } 
    });

    if (!carteira || carteira.saldo < valorTotalDebito) {
      throw new Error('Saldo insuficiente para publicar esta missão.');
    }

    const missao = Missao.criar({
      titulo: dados.titulo,
      descricao: dados.descricao,
      valor: dados.valor,
      status: 'ABERTA',
      prazo: dados.prazo ?? null,
      categoriaId: dados.categoriaId,
      clienteId: entrada.clienteId,
      executorId: null,
      latitude: dados.latitude ?? null,
      longitude: dados.longitude ?? null,
      origemLatitude: dados.origemLatitude ?? null,
      origemLongitude: dados.origemLongitude ?? null,
      origemEndereco: dados.origemEndereco ?? null,
      distanciaEstimadaKm: dados.distanciaEstimadaKm ?? null,
      tipoOperacao: dados.tipoOperacao,
      valorEstimadoItens: dados.valorEstimadoItens ?? null,
      itensLista: dados.itensLista ?? null,
      porteItem: dados.porteItem ?? null,
      contatoColetaNome: dados.contatoColetaNome ?? null,
      contatoColetaTel: dados.contatoColetaTel ?? null,
      lojaPreferida: dados.lojaPreferida ?? null,
      valorTotalCobrado: preco.valorTotalCobrado,
      valorEntrega: preco.valorEntrega,
      valorEntregaExecutor: preco.valorEntregaExecutor,
      taxaEntregaPlataforma: preco.taxaEntregaPlataforma,
      endereco: dados.endereco ?? null,
      numero: dados.numero ?? null,
      complemento: dados.complemento ?? null,
      referencia: dados.referencia ?? null,
      contatoNome: dados.contatoNome ?? null,
      contatoTel: dados.contatoTel ?? null,
      horarioInicio: dados.horarioInicio ?? null,
      horarioFim: dados.horarioFim ?? null,
      urgente: dados.urgente,
      criadoEm: new Date(),
    });

    // Transação para garantir consistência entre criação da missão e débito no saldo
    await clientePrisma.$transaction([
...(dados.exclusivaParaId?[clientePrisma.notificacao.create({data:{usuarioId:dados.exclusivaParaId,tipo:"CONVITE",titulo:"Proposta exclusiva",mensagem:"Confira a proposta "+missao.id}})]:[]),
      clientePrisma.missao.create({
        data: {
          id: missao.id,
          titulo: missao.props.titulo,
          descricao: missao.props.descricao,
          valor: missao.props.valor,
          status: 'ABERTA',
          prazo: missao.props.prazo,
          categoriaId: missao.props.categoriaId,
          clienteId: missao.props.clienteId,exclusivaParaId:dados.exclusivaParaId,
          latitude: missao.props.latitude,
          longitude: missao.props.longitude,
          origemLatitude: missao.props.origemLatitude,
          origemLongitude: missao.props.origemLongitude,
          origemEndereco: missao.props.origemEndereco,
          distanciaEstimadaKm: missao.props.distanciaEstimadaKm,
          tipoOperacao: missao.props.tipoOperacao ?? 'LOCAL',
          valorEstimadoItens: missao.props.valorEstimadoItens,
          itensLista: missao.props.itensLista ? (missao.props.itensLista as any) : undefined,
          porteItem: missao.props.porteItem,
          contatoColetaNome: missao.props.contatoColetaNome,
          contatoColetaTel: missao.props.contatoColetaTel,
          lojaPreferida: missao.props.lojaPreferida,
          valorTotalCobrado: missao.props.valorTotalCobrado ?? preco.valorTotalCobrado,
          valorEntrega: missao.props.valorEntrega ?? preco.valorEntrega,
          valorEntregaExecutor: missao.props.valorEntregaExecutor ?? preco.valorEntregaExecutor,
          taxaEntregaPlataforma: missao.props.taxaEntregaPlataforma ?? preco.taxaEntregaPlataforma,
          endereco: missao.props.endereco,
          numero: missao.props.numero,
          complemento: missao.props.complemento,
          referencia: missao.props.referencia,
          contatoNome: missao.props.contatoNome,
          contatoTel: missao.props.contatoTel,
          horarioInicio: missao.props.horarioInicio,
          horarioFim: missao.props.horarioFim,
          urgente: missao.props.urgente,
          historico: {
            create: {
              statusNovo: 'ABERTA',
              observacao: 'Missão criada e saldo bloqueado.',
            },
          },
        },
      }),
      clientePrisma.carteiraUsuario.update({
        where: { id: carteira.id, saldo: { gte: valorTotalDebito } },
        data: { saldo: { decrement: valorTotalDebito } }
      }),
      clientePrisma.transacaoCarteira.create({
        data: {
          carteiraId: carteira.id,
          valor: valorTotalDebito,
          tipo: 'PAGAMENTO_MISSAO',
          descricao: dados.urgente
            ? `Bloqueio para missão urgente (+R$ ${taxaDestaque.toFixed(2)} destaque): ${dados.titulo}`
            : `Bloqueio para missão: ${dados.titulo}`
        }
      })
    ]);

    await publicarEvento({
      nome: EVENTOS.missaoCriada,
      ocorridoEm: new Date(),
      dados: { 
        missaoId: missao.id,exclusivaParaId:dados.exclusivaParaId, 
        clienteId: entrada.clienteId, 
        categoriaId: dados.categoriaId,
        latitude: dados.latitude,
        longitude: dados.longitude
      },
    });

    return { id: missao.id, valorTotalDebito, taxaDestaque };
  }
}

