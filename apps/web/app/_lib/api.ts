const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3815';

export async function apiFetch<T>(
  caminho: string,
  opts?: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> },
): Promise<T> {
  const url = caminho.startsWith('http') 
    ? caminho 
    : `${API_URL}${caminho.startsWith('/') ? caminho : `/${caminho}`}`;

  const res = await fetch(url, {
    ...opts,
    headers: {
      'content-type': 'application/json',
      ...(opts?.headers ?? {}),
    },
    credentials: 'include',
  });

  const texto = await res.text();
  let json = null;
  
  try {
    json = texto ? JSON.parse(texto) : null;
  } catch (e) {
    console.error('Erro ao parsear JSON:', texto);
  }

  if (!res.ok) {
    const mensagem = json?.mensagem ?? json?.message ?? `Erro HTTP ${res.status}`;
    throw new Error(mensagem);
  }

  return json as T;
}

