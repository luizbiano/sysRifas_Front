import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, CircleAlert, PackageSearch, Search, X } from 'lucide-react'
import {
  productLookupApi, type AvailableProduct, type Page
} from '../api/client'

type Props = {
  token: string
  admin: boolean
  ownerId: string
  selected: AvailableProduct | null
  onSelect: (value: AvailableProduct | null) => void
  required?: boolean
}

const ROWS = 20
const money = (value: number | string | null) =>
  value == null ? '—' : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function ProductPicker({ token, admin, ownerId, selected, onSelect, required = true }: Props) {
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState('')
  const [offset, setOffset] = useState(0)
  const [page, setPage] = useState<Page<AvailableProduct> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const requestSeq = useRef(0)
  const canSearch = !admin || /^\d{3}$/.test(ownerId)

  useEffect(() => {
    if (open) searchRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open || !canSearch) return
    let active = true
    const currentRequest = ++requestSeq.current
    setLoading(true)
    setError('')
    // O termo e pagina sao processados no backend; nunca filtramos apenas os 50 locais.
    productLookupApi.search(token, term.trim(), offset, admin ? ownerId : undefined)
      .then(result => {
        if (active && requestSeq.current === currentRequest) setPage(result)
      })
      .catch(reason => {
        if (active && requestSeq.current === currentRequest) {
          setError(reason instanceof Error ? reason.message : 'Não foi possível consultar os produtos.')
          setPage(null)
        }
      })
      .finally(() => {
        if (active && requestSeq.current === currentRequest) setLoading(false)
      })
    return () => { active = false }
  }, [open, canSearch, token, admin, ownerId, term, offset])

  function select(product: AvailableProduct) {
    onSelect(product)
    setOpen(false)
  }

  function resetAndOpen() {
    if (!canSearch) return
    setTerm('')
    setOffset(0)
    setPage(null)
    setOpen(true)
  }

  function close() {
    setOpen(false)
  }

  return <>
    <div className="form-field wide">
      <label htmlFor="product-selected">Produto{required && <span className="required"> *</span>}</label>
      <div className="product-picker-field">
        <input
          id="product-selected"
          type="text"
          readOnly
          value={selected?.nome ?? ''}
          onClick={resetAndOpen}
          placeholder={canSearch ? 'Clique na lupa para selecionar um produto' : 'Informe primeiro o vendedor'}
          required={required}
          title={selected?.nome ?? 'Selecione um produto'}
        />
        {selected && <button type="button" className="product-picker-clear" onClick={() => onSelect(null)} aria-label="Limpar produto selecionado"><X size={16} /></button>}
        <button type="button" className="product-picker-button" onClick={resetAndOpen} disabled={!canSearch} aria-label="Pesquisar produtos disponíveis" title="Pesquisar produtos disponíveis"><Search size={19} /></button>
      </div>
      {selected && <div className="product-picker-selection" aria-live="polite">
        <Check size={16} />
        <strong>{selected.nome}</strong>
        <span>Categoria: {selected.categoria || 'Não informada'}</span>
        <span>Saldo disponível: <b>{selected.estoque_disponivel}</b></span>
      </div>}
      {admin && !canSearch && <small className="field-help">Informe um código válido de vendedor antes de pesquisar produtos.</small>}
      {!selected && canSearch && <small className="field-help">A busca considera suas permissões e apresenta somente produtos com estoque disponível.</small>}
    </div>
    {open && <div className="product-lookup-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) close() }}>
      <section className="product-lookup-dialog" role="dialog" aria-modal="true" aria-labelledby="product-lookup-title">
        <div className="product-lookup-header">
          <div><span className="eyebrow">CATÁLOGO DISPONÍVEL</span><h2 id="product-lookup-title">Selecionar produto</h2></div>
          <button type="button" className="close-button" onClick={close} aria-label="Fechar busca de produtos"><X size={20}/></button>
        </div>
        <div className="product-lookup-main">
          <label className="product-lookup-search">
            <Search size={19}/>
            <input ref={searchRef} value={term} onChange={event => { setTerm(event.target.value); setOffset(0) }} placeholder="Pesquisar por nome do produto..." aria-label="Buscar produto por nome" />
          </label>
          <div className="product-lookup-meta">
            <span>{page ? `${page.total} produto(s) elegível(is)` : 'Consultando catálogo...'}</span>
            <span>Busca em todos os registros autorizados · {ROWS} por página</span>
          </div>
          {error && <div className="alert error" role="alert"><CircleAlert size={17}/>{error}</div>}
          <div className="product-lookup-list" aria-busy={loading}>
            {loading ? <div className="product-lookup-empty"><PackageSearch size={28}/><p>Carregando produtos...</p></div> :
              page && page.data.length > 0 ? page.data.map(product => <button key={product.id} type="button" className="product-lookup-item" onClick={() => select(product)}>
                <span className="product-lookup-symbol"><PackageSearch size={19}/></span>
                <span className="product-lookup-description">
                  <strong>{product.nome}</strong>
                  <small>{product.categoria || 'Sem categoria'} · {money(product.valor_referencia)}{admin ? ` · Vendedor ${product.id_vendedor}` : ''}</small>
                </span>
                <span className="product-lookup-stock"><strong>{product.estoque_disponivel}</strong><small>em estoque</small></span>
              </button>) : !error && <div className="product-lookup-empty"><PackageSearch size={28}/><strong>Nenhum produto disponível</strong><p>Tente outra pesquisa ou verifique o estoque e o vendedor.</p></div>}
          </div>
          <div className="product-lookup-footer">
            <span>{page ? `${page.total ? offset + 1 : 0}–${Math.min(offset + ROWS, page.total)} de ${page.total}` : '—'}</span>
            <div className="product-lookup-pages">
              <button type="button" aria-label="Página anterior de produtos" disabled={loading || offset === 0} onClick={() => setOffset(v => Math.max(v - ROWS, 0))}><ChevronLeft size={18}/></button>
              <button type="button" aria-label="Próxima página de produtos" disabled={loading || !page || offset + ROWS >= page.total} onClick={() => setOffset(v => v + ROWS)}><ChevronRight size={18}/></button>
            </div>
          </div>
        </div>
      </section>
    </div>}
  </>
}
