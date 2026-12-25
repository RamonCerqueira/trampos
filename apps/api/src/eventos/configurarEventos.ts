import { eventos, registrarHandler } from './barramentoEventos';
import { EVENTOS } from './nomesEventos';
import { clientePrisma } from '../infraestrutura/bancoDeDados/clientePrisma';
import { logger } from '../infraestrutura/logs/logger';
import { enviarNotificacao, enviarMensagemChat, emitirMapaGlobal } from '../infraestrutura/websocket/servidorSocket';
import { distanciaKm } from '../utilitarios/geolocalizacao';



export function configurarEventos() {
  if (eventos.configurado) return;
  eventos.configurado = true;

  registrarHandler(EVENTOS.missaoCriada, async (evento) => {
    const missaoId = String(evento.dados.missaoId ?? '');
    const clienteId = String(evento.dados.clienteId ?? '');
    const latitude = typeof evento.dados.latitude === 'number' ? evento.dados.latitude : null;
    const longitude = typeof evento.dados.longitude === 'number' ? evento.dados.longitude : null;
    logger.info('Evento missaoCriada', { missaoId });
    
    // Notificar o cliente que criou
    const notificacaoCliente = await clientePrisma.notificacao.create({
      data: {
        usuarioId: clienteId,
        titulo: 'Missão publicada 🎯',
        mensagem:evento.dados.exclusivaParaId?'Proposta enviada somente ao agente escolhido.':'Sua missão já está visível para executores próximos.',
        tipo: 'MISSAO',
      },
    });
    enviarNotificacao(clienteId, notificacaoCliente);

    if(evento.dados.exclusivaParaId)return; // Atualiza o mapa de missões em tempo real para todos os usuários conectados
    emitirMapaGlobal('nova_missao_disponivel', { missaoId });

    // Notificar executores próximos (Loop de Vício)
    if (latitude && longitude) {
      const executores = await clientePrisma.usuario.findMany({
        where: { tipo: 'EXECUTOR', ativo: true, NOT: { id: clienteId } },
        select: { id: true, latitude: true, longitude: true }
      });

      for (const ex of executores) {
        if (ex.latitude && ex.longitude) {
          const km = distanciaKm(
            { latitude, longitude }, 
            { latitude: ex.latitude, longitude: ex.longitude }
          );

          if (km <= 50) {
            const notif = await clientePrisma.notificacao.create({
              data: {
                usuarioId: ex.id,
                titulo: 'Nova missão perto de você! 💸',
                mensagem: `Uma nova missão foi postada a ${km.toFixed(1)}km de distância.`,
                tipo: 'SISTEMA',
              }
            });
            enviarNotificacao(ex.id, notif);
          }
        }
      }
    }
  });

  registrarHandler(EVENTOS.missaoAceita, async (evento) => {
    const missaoId = String(evento.dados.missaoId);
    const clienteId = String(evento.dados.clienteId);
    const executorId = String(evento.dados.executorId);
    
    logger.info('Evento missaoAceita', { missaoId });
    
    const notificacao = await clientePrisma.notificacao.create({
      data: {
        usuarioId: clienteId,
        titulo: 'Missão aceita ✅',
        mensagem: 'Um executor aceitou sua missão e o chat foi liberado.',
        tipo: 'MISSAO',
      },
    });

    enviarNotificacao(clienteId, notificacao);
    if(await clientePrisma.missao.count({where:{id:missaoId,exclusivaParaId:null}})) emitirMapaGlobal('missao_status_alterado', { missaoId, status: 'ACEITA' });

    const chatExistente = await clientePrisma.chat.findFirst({ where: { missaoId } });
    if (!chatExistente) {
      await clientePrisma.chat.create({
        data: {
          missaoId,
          clienteId,
          executorId,
        },
      });
    }
  });

  registrarHandler(EVENTOS.missaoConcluida, async (evento) => {
    const missaoId = String(evento.dados.missaoId);
    const clienteId = String(evento.dados.clienteId);
    const executorId = String(evento.dados.executorId);
    
    logger.info('Evento missaoConcluida', { missaoId });
    
    const notificacoes = await Promise.all([
      clientePrisma.notificacao.create({
        data: {
          usuarioId: clienteId,
          titulo: 'Trabalho entregue! 📦',
          mensagem: 'O executor enviou as provas. Verifique e libere o pagamento.',
          tipo: 'MISSAO',
        },
      }),
      clientePrisma.notificacao.create({
        data: {
          usuarioId: executorId,
          titulo: 'Provas enviadas 📤',
          mensagem: 'Sua entrega foi registrada. Aguarde a liberação do pagamento.',
          tipo: 'MISSAO',
        },
      }),
    ]);

    enviarNotificacao(clienteId, notificacoes[0]);
    enviarNotificacao(executorId, notificacoes[1]);
    if(await clientePrisma.missao.count({where:{id:missaoId,exclusivaParaId:null}})) emitirMapaGlobal('missao_status_alterado', { missaoId, status: 'AGUARDANDO_APROVACAO' });
  });

  registrarHandler(EVENTOS.pagamentoLiberado, async (evento) => {
    const executorId = String(evento.dados.executorId ?? '');
    const valor = Number(evento.dados.valor ?? 0);
    const missaoId = String(evento.dados.missaoId ?? '');
    logger.info('Evento pagamentoLiberado', { missaoId });

    const notificacao = await clientePrisma.notificacao.create({
      data: {
        usuarioId: executorId,
        titulo: 'Dinheiro na conta! 💰',
        mensagem: `O pagamento de R$ ${valor.toFixed(2)} foi liberado para sua carteira.`,
        tipo: 'SISTEMA',
      },
    });

    enviarNotificacao(executorId, notificacao);
  });

  registrarHandler(EVENTOS.usuarioAvaliado, async (evento) => {
    const avaliadoId = String(evento.dados.avaliadoId);
    logger.info('Evento usuarioAvaliado', { avaliadoId });
    
    const notificacao = await clientePrisma.notificacao.create({
      data: {
        usuarioId: avaliadoId,
        titulo: 'Você foi avaliado! ⭐',
        mensagem: 'Sua reputação foi atualizada com um novo feedback.',
        tipo: 'AVALIACAO',
      },
    });

    enviarNotificacao(avaliadoId, notificacao);
  });

  registrarHandler(EVENTOS.mensagemEnviada, async (evento) => {
    const destinatarioId = String(evento.dados.destinatarioId);
    const chatId = String(evento.dados.chatId);
    
    logger.info('Evento mensagemEnviada', { chatId });
    
    const notificacao = await clientePrisma.notificacao.create({
      data: {
        usuarioId: destinatarioId,
        titulo: 'Nova mensagem no chat 💬',
        mensagem: 'Você recebeu uma nova mensagem.',
        tipo: 'CHAT',
      },
    });

    enviarNotificacao(destinatarioId, notificacao);
    
    enviarMensagemChat(chatId, evento.dados.mensagem);
  });
}
