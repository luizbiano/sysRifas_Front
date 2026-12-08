import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownToLine, ArrowRight, Boxes, Check, ChevronDown, ChevronLeft, FileSpreadsheet, Upload,
  ChevronRight, CircleAlert, CircleCheck, Database, Gift, Home, Layers3, LockKeyhole,
  LogOut, Menu, Package, Pencil, Plus, RefreshCcw, Search, ShieldCheck, Ticket,
  Trash2, UserRound, Users, WalletCards, X, Sun, Moon
} from 'lucide-react'
import { api, bulkApi, catalogApi, type AvailableProduct, type Page, type RecordRow, type Session } from './api/client'
import ProductPicker from './components/ProductPicker'
import BuyerRegistration from './components/BuyerRegistration'
import VendedorPicker from './components/VendedorPicker'
import RifaPage from './components/RifaPage'
import ExtracoesPage from './components/ExtracoesPage'
import ResultadosManuaisPage from './components/ResultadosManuaisPage'
import OperacaoApuracaoPage from './components/OperacaoApuracaoPage'
import { entities, entityList, isProtectedRecord, type EntityDefinition, type EntityKey, type Field } from './config/entities'

const PAGE_SIZE = 50
type Screen = 'home' | 'rifa' | 'extracao' | 'resultado-manual' | 'operacao-apuracao' | EntityKey
type Notice = { type: 'success' | 'error'; text: string } | null

const displayDate = (v: unknown) => {
  if (typeof v !== 'string' || !v) return '—'
  const date = new Date(v.endsWith('Z') ? v : v + 'Z')
  return Number.isNaN(date.valueOf()) ? v : date.toLocaleDateString('pt-BR')
}
const shortId = (id: string) => id.length > 16 ? id.slice(0, 8) + '…' + id.slice(-4) : id
const detailMessage = (e: unknown) => e instanceof Error ? e.message : 'Ocorreu um erro inesperado.'

type ThemeMode = 'day' | 'night'

function ThemeToggle({ theme, onChange }: { theme: ThemeMode; onChange: (theme: ThemeMode) => void }) {
  return <div className="arena-theme-toggle" role="group" aria-label="Tema de aparência">
    <button type="button" aria-pressed={theme === 'day'} className={theme === 'day' ? 'selected' : ''} onClick={() => onChange('day')} title="Tema dia, fundo branco">
      <Sun size={15} /> <span>Dia</span>
    </button>
    <button type="button" aria-pressed={theme === 'night'} className={theme === 'night' ? 'selected' : ''} onClick={() => onChange('night')} title="Tema noite, fundo preto">
      <Moon size={15} /> <span>Noite</span>
    </button>
  </div>
}

function Login({ onLogin, theme, setTheme }: { onLogin: (token: string, me: Session) => void; theme: ThemeMode; setTheme: (theme: ThemeMode) => void }) {
  const [email, setEmail] = useState('')
  const [registering, setRegistering] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api<{ access_token: string }>('/auth/login', null, {
        method: 'POST', body: JSON.stringify({ email, senha: password })
      })
      const me = await api<Session>('/auth/me', result.access_token)
      onLogin(result.access_token, me)
    } catch (e) {
      setError(detailMessage(e))
    } finally { setBusy(false) }
  }
  if (registering) return <BuyerRegistration onBack={() => setRegistering(false)} />
  return <div className="login-page">
    <div className="brand-strip" />
    <div className="login-art">
      <div className="login-art-inner">
        <span className="eyebrow light">PLATAFORMA DE GESTÃO</span>
        <div className="big-mark"><Ticket size={46} strokeWidth={1.5} /></div>
        <h1>Mais controle para cada sorteio.</h1>
        <p>Produtos, prêmios e operações organizados em um só lugar, com rastreabilidade do início ao fim.</p>
        <div className="art-bottom">sysRifas <span>•</span> Gestão inteligente</div>
      </div>
    </div>
    <div className="login-form-area">
      <div className="login-mode"><ThemeToggle theme={theme} onChange={setTheme} /></div>
      <div className="login-box">
        <div className="brand-inline"><span className="brand-icon"><Ticket size={21} /></span><span>sys<span className="brand-accent">Rifas</span></span></div>
        <span className="eyebrow">BEM-VINDO DE VOLTA</span>
        <h2>Entre na sua conta</h2>
        <p className="muted">Acesse o painel para gerenciar seus dados.</p>
        <form onSubmit={submit} className="form-stack">
          <label>E-mail <input value={email} type="email" autoComplete="username" required placeholder="seuemail@exemplo.com" onChange={e => setEmail(e.target.value)} /></label>
          <label>Senha <div className="password-field"><input value={password} type={showPassword ? 'text' : 'password'} autoComplete="current-password" required placeholder="Sua senha" onChange={e => setPassword(e.target.value)} /><button className="text-button" type="button" onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Ocultar' : 'Mostrar'}</button></div></label>
          {error && <p role="alert" className="alert error"><CircleAlert size={17} />{error}</p>}
          <button className="btn primary full" type="submit" disabled={busy}>{busy ? 'Autenticando…' : 'Entrar na plataforma'} <ArrowRight size={17} /></button>
        </form>
        <div className="buyer-register-cta">
          <span>Ainda não tem uma conta?</span>
          <button type="button" className="btn secondary full" onClick={() => setRegistering(true)}>Cadastre-se como comprador <ArrowRight size={16}/></button>
        </div>
        <p className="login-foot">Acesso seguro para administradores, vendedores e compradores</p>
      </div>
    </div>
  </div>
}

function ChangePassword({ token, onDone, onLogout, theme, setTheme }: { token: string; onDone: (me: Session) => void; onLogout: () => void; theme: ThemeMode; setTheme: (theme: ThemeMode) => void }) {
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      await api('/auth/change-password', token, {
        method: 'POST', body: JSON.stringify({ senha_atual: oldPassword, nova_senha: newPassword })
      })
      const me = await api<Session>('/auth/me', token)
      onDone(me)
    } catch (err) { setError(detailMessage(err)) }
    finally { setBusy(false) }
  }
  return <div className="auth-gate"><div className="gate-theme"><ThemeToggle theme={theme} onChange={setTheme} /></div><div className="gate-card">
    <LockKeyhole size={32} color="#2270b8" />
    <h2>Atualização obrigatória de senha</h2>
    <p className="muted">Antes de continuar, defina uma nova senha para sua conta.</p>
    <form className="form-stack" onSubmit={submit}>
      <label>Senha atual<input type="password" required value={oldPassword} onChange={e => setOldPassword(e.target.value)} /></label>
      <label>Nova senha (mínimo 12 caracteres)<input type="password" minLength={12} required value={newPassword} onChange={e => setNewPassword(e.target.value)} /></label>
      {error && <p role="alert" className="alert error">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? 'Salvando…' : 'Alterar senha'}</button>
      <button type="button" className="btn ghost" onClick={onLogout}>Sair</button>
    </form>
  </div></div>
}

function Sidebar({ screen, onScreen, me, expanded, setExpanded, mobileOpen, closeMobile, onLogout }: {
  screen: Screen; onScreen: (screen: Screen) => void; me: Session;
  expanded: boolean; setExpanded: (v: boolean) => void;
  mobileOpen: boolean; closeMobile: () => void; onLogout: () => void
}) {
  const admin = me.id_perfil === '001'
  const seller = me.id_perfil === '002'
  const click = (s: Screen) => { onScreen(s); closeMobile() }
  return <>
    {mobileOpen && <button aria-label="Fechar navegação" className="mobile-backdrop" onClick={closeMobile} />}
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><span className="brand-icon"><Ticket size={22} /></span><span>sys<span className="brand-accent">Rifas</span><small>PAINEL DE GESTÃO</small></span></div>
      <div className="side-label">ESPAÇO DE TRABALHO</div>
      <nav aria-label="Navegação principal">
        <button className={`side-item ${screen === 'home' ? 'active' : ''}`} onClick={() => click('home')}><Home size={18} /> Início</button>
        <button className={`side-item ${screen === 'rifa' ? 'active' : ''}`} onClick={() => click('rifa')}><Ticket size={18} /> Rifas e bilhetes</button>
        {admin && <>
          <div className="side-label sub-label">ADMINISTRAÇÃO</div>
          <button className={`side-item ${expanded ? 'expanded' : ''}`} onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
            <Database size={18} /> Modelo de dados <ChevronDown size={15} className="side-chevron" />
          </button>
          {expanded && <div className="subnav">
            {entityList.map(entity => <button key={entity.key} onClick={() => click(entity.key)} className={`sub-item ${screen === entity.key ? 'active' : ''}`}>
              <span className="sub-dot" />{entity.title}
            </button>)}
            <button className={`sub-item ${screen === 'extracao' ? 'active' : ''}`} onClick={() => click('extracao')}><span className="sub-dot" />Extrações</button>
            <button className={`sub-item ${screen === 'resultado-manual' ? 'active' : ''}`} onClick={() => click('resultado-manual')}><span className="sub-dot" />Resultados de extrações</button>
            <button className={`sub-item ${screen === 'operacao-apuracao' ? 'active' : ''}`} onClick={() => click('operacao-apuracao')}><span className="sub-dot" />Central de apuração</button>
          </div>}
        </>}
        {seller && <>
          <div className="side-label sub-label">CATÁLOGO</div>
          <button className={`side-item ${screen === 'produto' ? 'active' : ''}`} onClick={() => click('produto')}><Package size={18} /> Produtos</button>
          <button className={`side-item ${screen === 'premio' ? 'active' : ''}`} onClick={() => click('premio')}><Gift size={18} /> Prêmios</button>
        </>}
      </nav>
      <div className="side-spacer" />
      <div className="side-bottom">
        <span className="env-chip"><span className="env-dot" />Ambiente de desenvolvimento</span>
        <div className="profile-row"><div className="profile-avatar"><UserRound size={17} /></div><div><strong>{me.email.split('@')[0]}</strong><small>{admin ? 'Administrador' : seller ? 'Vendedor' : 'Comprador'}</small></div></div>
        <button className="side-item logout" onClick={onLogout}><LogOut size={17} /> Sair da conta</button>
      </div>
    </aside>
  </>
}

function HomePage({ me, onScreen }: { me: Session; onScreen: (screen: Screen) => void }) {
  const admin = me.id_perfil === '001'
  const seller = me.id_perfil === '002'
  return <>
    <div className="page-hero"><div>
      <span className="eyebrow light">VISÃO GERAL</span>
      <h1>Bem-vindo ao sysRifas</h1>
      <p>Seu ambiente de gestão está pronto para evoluir com o negócio.</p>
    </div><div className="hero-emblem"><Ticket size={42} strokeWidth={1.2} /></div></div>
    <div className="home-section">
      <div className="section-heading"><span className="eyebrow">ÁREA DE TRABALHO</span><h2>Comece por aqui</h2><p>Os indicadores desta página serão definidos em uma próxima etapa.</p></div>
      <div className="quick-cards">
        {(admin || seller) && <button className="quick-card" onClick={() => onScreen('produto')}><span className="quick-icon blue"><Package size={23} /></span><strong>Produtos</strong><span>Gerencie o catálogo e as movimentações de estoque.</span><ArrowRight size={17} className="quick-arrow" /></button>}
        {(admin || seller) && <button className="quick-card" onClick={() => onScreen('premio')}><span className="quick-icon green"><Gift size={23} /></span><strong>Prêmios</strong><span>Cadastre prêmios vinculados ao saldo dos produtos.</span><ArrowRight size={17} className="quick-arrow" /></button>}
        {admin && <button className="quick-card" onClick={() => onScreen('usuario')}><span className="quick-icon amber"><Users size={23} /></span><strong>Usuários e acessos</strong><span>Valide cadastros, perfis e permissões por tela.</span><ArrowRight size={17} className="quick-arrow" /></button>}
        {!admin && !seller && <button className="quick-card" onClick={() => onScreen('rifa')}><span className="quick-icon blue"><WalletCards size={23} /></span><strong>Rifas disponíveis</strong><span>Escolha seus números e reserve bilhetes.</span><ArrowRight size={17} className="quick-arrow" /></button>}
        {(admin || seller) && <button className="quick-card" onClick={() => onScreen('rifa')}><span className="quick-icon green"><Ticket size={23} /></span><strong>Rifas e bilhetes</strong><span>Crie campanhas e acompanhe reservas e vendas.</span><ArrowRight size={17} className="quick-arrow" /></button>}
      </div>
      <div className="placeholder-panel"><div className="placeholder-graphic"><Layers3 size={30} /></div><div><strong>Um painel feito para sua operação</strong><p>Reservamos este espaço para os futuros indicadores, atalhos e informações do dia a dia. Nenhum dado fictício será apresentado como informação real.</p></div><span className="soon-tag">EM PLANEJAMENTO</span></div>
    </div>
  </>
}

type Editor = { mode: 'new' | 'edit'; row?: RecordRow }

function RecordForm({ entity, initial, isAdmin, onCancel, onSave, loading, error, token }: {
  entity: EntityDefinition; initial: Editor; isAdmin: boolean;
  onCancel: () => void; onSave: (values: Record<string, unknown>) => void; loading: boolean; error: string | null; token: string
}) {
  const fields = entity.fields.filter(f => !(initial.mode === 'edit' && f.createOnly) && (isAdmin || !f.adminOnly))
  const [values, setValues] = useState<Record<string, string>>(() => {
    const result: Record<string, string> = {}
    for (const field of fields) {
      const original = initial.row?.[field.name]
      result[field.name] = original == null ? (field.name === 'quantidade' ? '1' : field.name === 'estoque_inicial' ? '0' : '') : String(original)
    }
    return result
  })
  const [selectedProduct, setSelectedProduct] = useState<AvailableProduct | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const change = (name: string, value: string) => {
    setValidationError(null)
    if (name === 'id_vendedor' && entity.key === 'premio') {
      setSelectedProduct(null)
      setValues(current => ({ ...current, [name]: value, id_produto: '' }))
    } else {
      setValues(current => ({ ...current, [name]: value }))
    }
  }
  const selectProduct = (product: AvailableProduct | null) => {
    setValidationError(null)
    setSelectedProduct(product)
    setValues(current => ({ ...current, id_produto: product?.id ?? '' }))
  }
  function submit(e: React.FormEvent) {
    e.preventDefault()
    setValidationError(null)
    if (isAdmin && initial.mode === 'new' && (entity.key === 'produto' || entity.key === 'premio') && !values.id_vendedor) {
      setValidationError('Selecione um vendedor cadastrado antes de salvar.')
      return
    }
    if (entity.key === 'premio' && initial.mode === 'new') {
      if (!selectedProduct) {
        setValidationError('Selecione um produto pela lupa antes de salvar o prêmio.')
        return
      }
      if (isAdmin && selectedProduct.id_vendedor !== values.id_vendedor) {
        setValidationError('O produto selecionado não pertence ao vendedor informado.')
        return
      }
      const quantidade = Number(values.quantidade)
      if (!Number.isInteger(quantidade) || quantidade <= 0) {
        setValidationError('Informe uma quantidade inteira maior que zero.')
        return
      }
      if (quantidade > selectedProduct.estoque_disponivel) {
        setValidationError(`Saldo insuficiente: o produto possui ${selectedProduct.estoque_disponivel} unidade(s) disponível(is).`)
        return
      }
    }
    const payload: Record<string, unknown> = {}
    for (const f of fields) {
      const value = values[f.name]?.trim() ?? ''
      if (!value) continue
      if (initial.mode === 'edit' && String(initial.row?.[f.name] ?? '') === value) continue
      payload[f.name] = f.kind === 'number' ? Number(value) : value
    }
    onSave(payload)
  }
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onCancel() }}>
    <section role="dialog" aria-modal="true" aria-labelledby="editor-title" className="editor-modal">
      <div className="modal-head"><div><span className="eyebrow light">CADASTRO</span><h2 id="editor-title">{initial.mode === 'new' ? 'Novo' : 'Editar'} {entity.singular.toLowerCase()}</h2></div><button aria-label="Fechar" className="close-button" onClick={onCancel}><X size={21} /></button></div>
      <form onSubmit={submit}>
        {(error || validationError) && <div role="alert" aria-live="assertive" className="alert error form-error"><CircleAlert size={19} /><div><strong>Não foi possível salvar o registro.</strong><p>{validationError || error}</p></div></div>}
        <div className="form-grid">
          {initial.mode === 'edit' && <div className="form-field wide"><label>Identificador</label><input value={initial.row?.id || ''} disabled /></div>}
          {fields.map(field => field.name === 'id_vendedor' && isAdmin && initial.mode === 'new' && (entity.key === 'produto' || entity.key === 'premio') ?
            <VendedorPicker key={field.name} token={token} value={values.id_vendedor || ''} onChange={v => change(field.name, v)} /> :
            field.name === 'id_produto' && entity.key === 'premio' && initial.mode === 'new' ?
            <ProductPicker key={field.name} token={token} admin={isAdmin} ownerId={values.id_vendedor || ''} selected={selectedProduct} onSelect={selectProduct} required={true} /> :
            <FormField key={field.name} field={field} value={values[field.name] || ''} onChange={v => change(field.name, v)} />)}
        </div>
        <div className="modal-footer"><button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button><button type="submit" disabled={loading} className="btn primary"><Check size={17} />{loading ? 'Salvando…' : 'Salvar registro'}</button></div>
      </form>
    </section>
  </div>
}

function FormField({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const cls = field.kind === 'textarea' ? 'form-field wide' : 'form-field'
  const id = `field-${field.name}`
  const common = { id, value, required: Boolean(field.required), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value) }
  return <div className={cls}>
    <label htmlFor={id}>{field.label}{field.required && <span className="required"> *</span>}</label>
    {field.kind === 'textarea' ? <textarea {...common} rows={3} /> :
      field.kind === 'select' ? <select {...common}><option value="">Selecione</option>{field.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select> :
      <input {...common} type={field.kind || 'text'} step={field.kind === 'number' ? 'any' : undefined} min={field.kind === 'number' ? 0 : undefined} />}
    {field.hint && <small className="field-help">{field.hint}</small>}
  </div>
}

function StockModal({ onSave, onCancel, busy }: { onSave: (qty: number) => void; onCancel: () => void; busy: boolean }) {
  const [qty, setQty] = useState('1')
  return <div className="modal-backdrop"><section className="stock-dialog" role="dialog" aria-modal="true" aria-labelledby="stock-title">
    <h2 id="stock-title">Entrada de estoque</h2><p className="muted">Adicione unidades ao saldo total e disponível do produto.</p>
    <form onSubmit={e => { e.preventDefault(); if (Number(qty) > 0 && Number.isInteger(Number(qty))) onSave(Number(qty)) }}>
      <label className="form-field">Quantidade<input type="number" min={1} step={1} required value={qty} onChange={e => setQty(e.target.value)} /></label>
      <div className="modal-footer"><button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button><button className="btn primary" disabled={busy}>{busy ? 'Salvando…' : 'Confirmar entrada'}</button></div>
    </form>
  </section></div>
}

function RecordTable({ entity, token, isAdmin }: { entity: EntityDefinition; token: string; isAdmin: boolean }) {
  const [pageOffset, setPageOffset] = useState(0)
  const [result, setResult] = useState<Page<RecordRow> | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [notice, setNotice] = useState<Notice>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [editorError, setEditorError] = useState<string | null>(null)
  const [stock, setStock] = useState<RecordRow | null>(null)
  const [busy, setBusy] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const bulkFileRef = useRef<HTMLInputElement>(null)

  async function downloadTemplate() {
    setBulkBusy(true)
    setNotice(null)
    try {
      await bulkApi.downloadTemplate(entity.key, token)
    } catch (e) {
      setNotice({ type: 'error', text: detailMessage(e) })
    } finally { setBulkBusy(false) }
  }

  async function importFile(file: File | undefined) {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setNotice({ type: 'error', text: 'Selecione um arquivo Excel .xlsx conforme o template oficial.' })
      return
    }
    if (!window.confirm(`Confirma a inclusão dos registros do arquivo "${file.name}" em ${entity.title}? A carga será cancelada por completo caso exista uma linha inválida.`)) return
    setBulkBusy(true)
    setNotice(null)
    try {
      const result = await bulkApi.upload(entity.key, token, file)
      setPageOffset(0)
      setReload(v => v + 1)
      setNotice({ type: 'success', text: `Carga massiva concluída: ${result.inseridos} registros incluídos em ${entity.title}.` })
    } catch (e) {
      setNotice({ type: 'error', text: detailMessage(e) })
    } finally { setBulkBusy(false) }
  }

  useEffect(() => { setPageOffset(0); setSearch(''); setResult(null); setNotice(null); setEditor(null) }, [entity.key])
  useEffect(() => {
    let active = true
    setLoading(true)
    catalogApi.list(entity.key, token, pageOffset)
      .then(res => { if (active) { setResult(res) } })
      .catch(e => { if (active) setNotice({ type: 'error', text: detailMessage(e) }) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [entity.key, token, pageOffset, reload])

  const visible = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('pt-BR')
    if (!q) return result?.data || []
    return (result?.data || []).filter(row => Object.values(row).some(v => String(v ?? '').toLocaleLowerCase('pt-BR').includes(q)))
  }, [result, search])

  async function save(payload: Record<string, unknown>) {
    if (!editor) return
    setEditorError(null)
    if (Object.keys(payload).length === 0) { setEditorError('Nenhuma alteração foi informada.'); return }
    setBusy(true)
    try {
      if (editor.mode === 'new') await catalogApi.create(entity.key, token, payload)
      else if (editor.row) await catalogApi.update(entity.key, token, editor.row.id, payload)
      setEditor(null); setReload(n => n + 1)
      setNotice({ type: 'success', text: 'Registro salvo com sucesso.' })
    } catch (e) { setEditorError(detailMessage(e)) }
    finally { setBusy(false) }
  }

  async function remove(row: RecordRow) {
    if (!window.confirm(`Excluir o registro "${String(row.nome || row.titulo || row.descricao || row.id)}"? A operação é uma exclusão lógica.`)) return
    setBusy(true)
    try {
      await catalogApi.remove(entity.key, token, row.id)
      if (result?.data.length === 1 && pageOffset > 0) setPageOffset(v => Math.max(0, v - PAGE_SIZE))
      else setReload(n => n + 1)
      setNotice({ type: 'success', text: 'Registro excluído com sucesso.' })
    } catch (e) { setNotice({ type: 'error', text: detailMessage(e) }) }
    finally { setBusy(false) }
  }
  async function addStock(qty: number) {
    if (!stock) return
    setBusy(true)
    try {
      await catalogApi.addStock(token, stock.id, qty)
      setStock(null); setReload(n => n + 1)
      setNotice({ type: 'success', text: `Entrada de ${qty} unidade(s) registrada.` })
    } catch (e) { setNotice({ type: 'error', text: detailMessage(e) }) }
    finally { setBusy(false) }
  }
  const total = result?.total ?? 0
  const start = total ? pageOffset + 1 : 0
  const end = Math.min(pageOffset + PAGE_SIZE, total)
  const lastPageOffset = Math.floor(Math.max(0, total - 1) / PAGE_SIZE) * PAGE_SIZE

  return <>
    <div className="page-hero compact"><div><span className="eyebrow light">MODELO DE DADOS / {entity.key.toUpperCase()}</span><h1>{entity.title}</h1><p>{entity.description}</p></div><span className="hero-outline-icon">{entity.key === 'produto' ? <Package size={30} /> : entity.key === 'premio' ? <Gift size={30} /> : entity.key === 'usuario' ? <Users size={30} /> : <ShieldCheck size={30} />}</span></div>
    <div className="work-content">
      <div className="content-bar"><div><span className="eyebrow">PERSISTÊNCIA E CADASTRO</span><h2>Registros cadastrados <span className="counter">{total}</span></h2></div><div className="content-actions">
        {isAdmin && <>
          <button className="btn secondary" onClick={downloadTemplate} disabled={bulkBusy} title="Baixar planilha Excel de modelo para esta tabela"><FileSpreadsheet size={16} /> Baixar template</button>
          <input ref={bulkFileRef} className="hidden-upload" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label={`Selecionar Excel para carga de ${entity.title}`} onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void importFile(file) }} />
          <button className="btn secondary upload-action" onClick={() => bulkFileRef.current?.click()} disabled={bulkBusy} title="Selecionar Excel para carga massiva"><Upload size={16} /> {bulkBusy ? 'Processando…' : 'Carga massiva'}</button>
        </>}
        <button className="btn secondary" onClick={() => setReload(v => v + 1)} disabled={loading}><RefreshCcw size={16} /> Atualizar</button>
        <button className="btn primary" onClick={() => { setNotice(null); setEditorError(null); setEditor({ mode: 'new' }) }}><Plus size={17} /> Novo {entity.singular.toLowerCase()}</button>
      </div></div>
      {notice && <div role="alert" className={`alert ${notice.type}`}><span>{notice.type === 'success' ? <CircleCheck size={18} /> : <CircleAlert size={18} />}</span><span>{notice.text}</span><button onClick={() => setNotice(null)} aria-label="Fechar aviso"><X size={16} /></button></div>}
      <section className="data-card">
        <div className="card-tricolor" />
        <div className="data-card-head"><div><Database size={18} /><strong>Tabela: {entity.key}</strong></div><label className="page-search"><Search size={16} /><input aria-label="Pesquisar nesta página" value={search} onChange={e => setSearch(e.target.value)} placeholder="Filtrar esta página..." /></label></div>
        <div className="data-card-sub"><span>Visualização administrativa · {PAGE_SIZE} registros por página</span><span>Busca limitada à página atual</span></div>
        <div className="table-scroll"><table className="data-table"><thead><tr>{entity.columns.map(c => <th key={c.key}>{c.label}</th>)}<th>Ações</th></tr></thead><tbody>
          {loading && Array.from({ length: 5 }, (_, i) => <tr key={i}><td colSpan={entity.columns.length + 1}><div className="skeleton" /></td></tr>)}
          {!loading && visible.length === 0 && <tr><td colSpan={entity.columns.length + 1}><div className="empty-table"><Boxes size={29} /><strong>{search ? 'Nenhum resultado nesta página' : 'Nenhum registro encontrado'}</strong><p>{search ? 'Limpe o filtro ou navegue para outra página.' : 'Use o botão Novo para incluir o primeiro cadastro.'}</p></div></td></tr>}
          {!loading && visible.map(row => <tr key={row.id}>
            {entity.columns.map(c => <td key={c.key} title={String(row[c.key] ?? '')}>
              {c.kind === 'money' && row[c.key] !== null && row[c.key] !== undefined ? Number(row[c.key]).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) :
                c.kind === 'date' ? displayDate(row[c.key]) :
                c.kind === 'status' ? <span className={`status-chip ${row[c.key] === 'DISPONIVEL' ? 'available' : 'pending'}`}>{String(row[c.key] || '—')}</span> :
                c.key.startsWith('id_') ? <button className="inline-id" onClick={() => navigator.clipboard?.writeText(String(row[c.key]))} title="Clique para copiar o ID">{shortId(String(row[c.key]))}</button> :
                String(row[c.key] ?? '—')}
            </td>)}
            <td><div className="row-actions">
              <button title="Editar" aria-label={`Editar ${row.id}`} onClick={() => { setNotice(null); setEditorError(null); setEditor({ mode: 'edit', row }) }} disabled={busy || isProtectedRecord(entity.key, row.id) || (entity.key === 'premio' && row.status !== 'DISPONIVEL')}><Pencil size={16} /></button>
              {entity.key === 'produto' && <button title="Entrada de estoque" aria-label={`Entrada de estoque para ${row.id}`} onClick={() => setStock(row)} disabled={busy}><ArrowDownToLine size={16} /></button>}
              <button title="Excluir" aria-label={`Excluir ${row.id}`} onClick={() => remove(row)} disabled={busy || isProtectedRecord(entity.key, row.id) || (entity.key === 'premio' && row.status !== 'DISPONIVEL')}><Trash2 size={16} /></button>
            </div></td>
          </tr>)}
        </tbody></table></div>
        <div className="table-footer"><span>{start}–{end} de {total} registros</span><div className="pagination"><button aria-label="Primeira página" disabled={pageOffset === 0 || loading} onClick={() => setPageOffset(0)}><ChevronLeft size={15} /><ChevronLeft size={15} /></button><button aria-label="Página anterior" disabled={pageOffset === 0 || loading} onClick={() => setPageOffset(v => Math.max(0, v - PAGE_SIZE))}><ChevronLeft size={17} /></button><span>Página {Math.floor(pageOffset / PAGE_SIZE) + 1} de {Math.max(1, Math.ceil(total / PAGE_SIZE))}</span><button aria-label="Próxima página" disabled={pageOffset + PAGE_SIZE >= total || loading} onClick={() => setPageOffset(v => v + PAGE_SIZE)}><ChevronRight size={17} /></button><button aria-label="Última página" disabled={pageOffset >= lastPageOffset || loading} onClick={() => setPageOffset(lastPageOffset)}><ChevronRight size={15} /><ChevronRight size={15} /></button></div></div>
      </section>
      <p className="footnote"><LockKeyhole size={14} /> Alterações são enviadas para a API com as permissões do usuário autenticado. O frontend não acessa o banco diretamente.</p>
    </div>
    {editor && <RecordForm key={editor.mode + (editor.row?.id || entity.key)} entity={entity} initial={editor} isAdmin={isAdmin} onCancel={() => { setEditor(null); setEditorError(null) }} onSave={save} loading={busy} error={editorError} token={token} />}
    {stock && <StockModal onCancel={() => setStock(null)} onSave={addStock} busy={busy} />}
  </>
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try { return window.localStorage.getItem('sysrifas-theme') === 'day' ? 'day' : 'night' }
    catch { return 'night' }
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.colorScheme = theme === 'night' ? 'dark' : 'light'
    try { window.localStorage.setItem('sysrifas-theme', theme) } catch { /* armazenamento pode estar indisponível */ }
  }, [theme])
  const [token, setToken] = useState<string | null>(null)
  const [me, setMe] = useState<Session | null>(null)
  const [screen, setScreen] = useState<Screen>('home')
  const [expanded, setExpanded] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const isAdmin = me?.id_perfil === '001'
  const isSeller = me?.id_perfil === '002'
  const allowed = screen === 'home' || screen === 'rifa' || (isAdmin && ((screen === 'extracao' || screen === 'resultado-manual' || screen === 'operacao-apuracao') || entityList.some(x => x.key === screen))) || (isSeller && (screen === 'produto' || screen === 'premio'))
  const selected = allowed ? screen : 'home'
  const logout = () => { setToken(null); setMe(null); setScreen('home') }
  useEffect(() => {
    function onEscape(event: KeyboardEvent) { if (event.key === 'Escape') setMobileOpen(false) }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [])

  if (!token || !me) return <Login theme={theme} setTheme={setTheme} onLogin={(access, user) => { setToken(access); setMe(user) }} />
  if (me.must_change_password) return <ChangePassword theme={theme} setTheme={setTheme} token={token} onDone={setMe} onLogout={logout} />
  return <div className="app-shell">
    <div className="brand-strip" />
    <Sidebar screen={selected} onScreen={setScreen} me={me} expanded={expanded} setExpanded={setExpanded} mobileOpen={mobileOpen} closeMobile={() => setMobileOpen(false)} onLogout={logout} />
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" aria-label="Abrir menu" onClick={() => setMobileOpen(true)}><Menu size={21} /></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{selected === 'home' ? 'Visão geral' : selected === 'rifa' ? 'Rifas e bilhetes' : selected === 'extracao' ? 'Extrações' : selected === 'resultado-manual' ? 'Resultados de extrações' : selected === 'operacao-apuracao' ? 'Central de apuração' : entities[selected].title}</strong></div></div><div className="topbar-right"><ThemeToggle theme={theme} onChange={setTheme} /><span className="topbar-status"><span className="env-dot" />Sistema conectado</span><div className="topbar-avatar">{me.email[0].toUpperCase()}</div></div></header>
      {selected === 'home' ? <HomePage me={me} onScreen={setScreen} /> : selected === 'rifa' ? <RifaPage token={token} me={me} /> : selected === 'extracao' ? <ExtracoesPage token={token} /> : selected === 'resultado-manual' ? <ResultadosManuaisPage token={token} /> : selected === 'operacao-apuracao' ? <OperacaoApuracaoPage token={token} /> : <RecordTable key={selected} token={token} entity={entities[selected]} isAdmin={isAdmin} />}
    </main>
  </div>
}
