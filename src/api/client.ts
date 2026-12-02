export type Session = {
  id: string
  email: string
  id_perfil: string
  must_change_password: boolean
}

export type Page<T> = {
  data: T[]
  total: number
  offset: number
  limit: number
}

export type RecordRow = Record<string, unknown> & { id: string }

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

function extractError(payload: unknown): string {
  if (payload && typeof payload === 'object' && 'detail' in payload) {
    const detail = (payload as { detail?: unknown }).detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) return detail.map((item) => item.msg || JSON.stringify(item)).join('; ')
  }
  return 'A solicitação não pôde ser concluída.'
}

export async function api<T>(
  path: string,
  token: string | null,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao backend. Verifique se a API está ativa.')
  }
  if (response.status === 204) return undefined as T
  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    // O backend pode devolver um erro sem JSON.
  }
  if (!response.ok) throw new ApiError(response.status, extractError(payload))
  return payload as T
}

export const catalogApi = {
  list: (entity: string, token: string, offset = 0) =>
    api<Page<RecordRow>>(`/${entity}/page?offset=${offset}&limit=50`, token),
  create: (entity: string, token: string, body: Record<string, unknown>) =>
    api<RecordRow>(`/${entity}/`, token, { method: 'POST', body: JSON.stringify(body) }),
  update: (entity: string, token: string, id: string, body: Record<string, unknown>) =>
    api<RecordRow>(`/${entity}/${encodeURIComponent(id)}`, token, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (entity: string, token: string, id: string) =>
    api<void>(`/${entity}/${encodeURIComponent(id)}`, token, { method: 'DELETE' }),
  addStock: (token: string, id: string, quantity: number) =>
    api<RecordRow>(`/produto/${encodeURIComponent(id)}/estoque/entrada`, token, {
      method: 'POST',
      body: JSON.stringify({ quantidade: quantity })
    })
}
