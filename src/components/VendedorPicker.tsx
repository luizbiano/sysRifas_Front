import { useEffect, useState } from 'react'
import { Search, Users } from 'lucide-react'
import { api, type Page } from '../api/client'

type Vendedor = { id: string; nome: string; email: string }

export default function VendedorPicker({ token, value, onChange, required = true }: {
  token: string
  value: string
  onChange: (id: string) => void
  required?: boolean
}) {
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<Vendedor[]>([])
  const [selected, setSelected] = useState<Vendedor | null>(null)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let active = true
    const timeout = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const params = new URLSearchParams({ search: query, limit: '50', offset: '0' })
        const page = await api<Page<Vendedor>>(`/usuario/vendedores/lookup?${params}`, token)
        if (active) { setRows(page.data); setTotal(page.total) }
      } catch (err) {
        if (active) { setRows([]); setError(err instanceof Error ? err.message : 'Erro ao carregar vendedores.') }
      } finally { if (active) setLoading(false) }
    }, 250)
    return () => { active = false; window.clearTimeout(timeout) }
  }, [token, query])

  async function more() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ search: query, limit: '50', offset: String(rows.length) })
      const page = await api<Page<Vendedor>>(`/usuario/vendedores/lookup?${params}`, token)
      setRows(previous => [...previous, ...page.data.filter(item => !previous.some(p => p.id === item.id))])
      setTotal(page.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar mais vendedores.')
    } finally { setLoading(false) }
  }

  function choose(vendedor: Vendedor) {
    setSelected(vendedor)
    onChange(vendedor.id)
    setOpen(false)
    setQuery('')
  }

  return <div className="form-field vendedor-picker">
    <label htmlFor="vendedor-pesquisa">Vendedor{required && <span className="required"> *</span>}</label>
    <input type="hidden" required={required} value={value} />
    {value && selected ? (
      <div className="vendedor-selected">
        <div><strong>{selected.nome}</strong><small>{selected.email}</small></div>
        <button type="button" onClick={() => { setSelected(null); onChange(''); setOpen(true) }}>Alterar</button>
      </div>
    ) : (
      <>
        <div className="vendedor-search">
          <Search size={17}/>
          <input id="vendedor-pesquisa" value={query} type="search"
            placeholder="Buscar vendedor por nome ou e-mail"
            onFocus={() => setOpen(true)}
            onChange={event => { setQuery(event.target.value); setOpen(true) }}
            aria-expanded={open} aria-controls="vendedores-opcoes" autoComplete="off" />
        </div>
        {open && <div id="vendedores-opcoes" className="vendedor-options">
          {loading && rows.length === 0 && <p>Carregando vendedores…</p>}
          {error && <p role="alert">{error}</p>}
          {!loading && !error && rows.length === 0 && <p>Nenhum vendedor ativo encontrado.</p>}
          {rows.map(vendedor => <button type="button" key={vendedor.id}
            onClick={() => choose(vendedor)}>
            <Users size={16}/><span><strong>{vendedor.nome}</strong><small>{vendedor.email}</small></span>
          </button>)}
          {rows.length < total && <button type="button" className="vendedor-more" onClick={more} disabled={loading}>
            {loading ? 'Carregando…' : 'Mostrar mais vendedores'}
          </button>}
        </div>}
      </>
    )}
    <small className="field-help">Selecione o vendedor cadastrado. O identificador é preenchido automaticamente.</small>
  </div>
}
