/**
 * API em origem separada (Render Web Service). Em desenvolvimento,
 * mantem as rotas relativas /api para o proxy do Vite.
 * Configure VITE_API_BASE_URL com a URL HTTPS PUBLICA do backend.
 */
const configuredApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '')
export const apiUrl = (path: string) => `${configuredApiBase}/api/v1${path}`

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
    response = await fetch(apiUrl(path), { ...options, headers })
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

export type AvailableProduct = {
  id: string
  id_vendedor: string
  nome: string
  categoria: string | null
  valor_referencia: string | number | null
  estoque_total: number
  estoque_disponivel: number
}

export const productLookupApi = {
  search: (token: string, search: string, offset = 0, ownerId?: string) => {
    const params = new URLSearchParams({
      search,
      offset: String(offset),
      limit: '20'
    })
    if (ownerId) params.set('id_vendedor', ownerId)
    return api<Page<AvailableProduct>>(`/produto/lookup?${params}`, token)
  }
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

export type BulkImportResult = {
  entidade: string
  inseridos: number
  total_linhas: number
  message: string
}

async function bulkResponseError(response: Response): Promise<never> {
  let message = `Erro HTTP ${response.status} durante a carga.`
  try {
    const body = await response.json()
    const detail = body?.detail
    if (typeof detail === 'string') message = detail
    else if (detail && typeof detail === 'object') {
      message = String(detail.message || message)
      if (Array.isArray(detail.errors)) {
        message += '\n' + detail.errors.slice(0, 8).map((row: { linha: number; erro: string }) => `Linha ${row.linha}: ${row.erro}`).join('\n')
      }
    }
  } catch { /* erro sem JSON */ }
  throw new ApiError(response.status, message)
}

export const bulkApi = {
  async downloadTemplate(entity: string, token: string): Promise<void> {
    const response = await fetch(apiUrl(`/carga/${encodeURIComponent(entity)}/template`), {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!response.ok) return bulkResponseError(response)
    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `sysRifas_template_${entity}.xlsx`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
  },
  async upload(entity: string, token: string, file: File): Promise<BulkImportResult> {
    const form = new FormData()
    form.append('file', file)
    const response = await fetch(apiUrl(`/carga/${encodeURIComponent(entity)}/import`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    })
    if (!response.ok) return bulkResponseError(response)
    return response.json() as Promise<BulkImportResult>
  }
}
