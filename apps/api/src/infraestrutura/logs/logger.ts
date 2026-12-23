type NivelLog = 'debug' | 'info' | 'warn' | 'error';

type ContextoLog = Record<string, unknown>;

function escrever(nivel: NivelLog, mensagem: string, contexto?: ContextoLog) {
  const payload = {
    nivel,
    mensagem,
    contexto: contexto ?? {},
    timestamp: new Date().toISOString(),
  };

  const linha = JSON.stringify(payload);

  if (nivel === 'error') {
    console.error(linha);
    return;
  }
  if (nivel === 'warn') {
    console.warn(linha);
    return;
  }
  console.log(linha);
}

export const logger = {
  debug: (mensagem: string, contexto?: ContextoLog) => escrever('debug', mensagem, contexto),
  info: (mensagem: string, contexto?: ContextoLog) => escrever('info', mensagem, contexto),
  warn: (mensagem: string, contexto?: ContextoLog) => escrever('warn', mensagem, contexto),
  error: (mensagem: string, contexto?: ContextoLog) => escrever('error', mensagem, contexto),
};

