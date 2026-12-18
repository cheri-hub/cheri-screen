export type TokenResposta = { token: string; wsUrl: string }

// Token da sala, guardado por pedirToken: as rotas da vez provam quem é você
// por ele (o servidor não aceita identidade no corpo).
const tokens = new Map<string, string>()

async function post<T>(caminho: string, corpo: unknown, sala?: string): Promise<T> {
  const token = sala ? tokens.get(sala) : undefined
  const r = await fetch(`/api${caminho}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(corpo),
  })
  if (!r.ok) throw Object.assign(new Error('falha'), { status: r.status })
  return r.json() as Promise<T>
}

async function get<T>(caminho: string): Promise<T> {
  const r = await fetch(`/api${caminho}`)
  if (!r.ok) throw Object.assign(new Error('falha'), { status: r.status })
  return r.json() as Promise<T>
}

export type StatusSala = { existe: boolean; participantes: number }

export const statusSala = (id: string) => get<StatusSala>(`/rooms/${id}`)

export const criarSala = (nome: string) =>
  post<{ id: string }>('/rooms', { nome }).then((r) => r.id)

export const pedirToken = (sala: string, identity: string, apelido: string) =>
  post<TokenResposta>(`/rooms/${sala}/token`, { identity, apelido }).then((r) => {
    tokens.set(sala, r.token)
    return r
  })

export type Decisao =
  | { resultado: 'concedido'; para: string; revogarDe: string | null }
  | { resultado: 'aguardando'; dono: string }
  | { resultado: 'ocupado' }
  | { resultado: 'recusado' }
  | { resultado: 'liberado'; revogarDe: string }
  | { resultado: 'ignorado'; motivo: string }

export const pedirVez = (sala: string) =>
  post<{ decisao: Decisao }>(`/rooms/${sala}/floor/request`, {}, sala)

export const responderVez = (sala: string, aceita: boolean) =>
  post<{ decisao: Decisao }>(`/rooms/${sala}/floor/answer`, { aceita }, sala)

export const liberarVez = (sala: string) =>
  post<{ decisao: Decisao }>(`/rooms/${sala}/floor/release`, {}, sala)
