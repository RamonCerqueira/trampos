export interface EventoDominio {
  nome: string;
  ocorridoEm: Date;
  dados: Record<string, unknown>;
}

type Handler = (evento: EventoDominio) => Promise<void> | void;

const handlersPorNome = new Map<string, Handler[]>();

export function registrarHandler(nomeEvento: string, handler: Handler) {
  const atuais = handlersPorNome.get(nomeEvento) ?? [];
  handlersPorNome.set(nomeEvento, [...atuais, handler]);
}

export async function publicarEvento(evento: EventoDominio) {
  const handlers = handlersPorNome.get(evento.nome) ?? [];
  for (const handler of handlers) {
    await handler(evento);
  }
}

