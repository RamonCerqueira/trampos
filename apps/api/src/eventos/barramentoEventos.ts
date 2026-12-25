export interface EventoDominio {
  nome: string;
  ocorridoEm: Date;
  dados: Record<string, unknown>;
}

type Handler = (evento: EventoDominio) => Promise<void> | void;

// O servidor customizado e as rotas do Next carregam cópias distintas deste módulo.
const runtime = globalThis as typeof globalThis & {
  tramposEventos?: { configurado: boolean; handlers: Map<string, Handler[]> };
};
export const eventos = runtime.tramposEventos ??= {
  configurado: false, handlers: new Map<string, Handler[]>(),
};
const handlersPorNome = eventos.handlers;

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

