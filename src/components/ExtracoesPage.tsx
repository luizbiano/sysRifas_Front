import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarDays, CircleAlert, CircleCheck, Clock, Plus, RefreshCcw, Search, X } from 'lucide-react'
import { api } from '../api/client'
import BulkActions from './BulkActions'

type Extracao = {
  id: string
  modalidade: 'PPT' | 'PTM' | 'PT' | 'PTV' | 'PTN' | 'COR' | 'FED'
  data_extracao: string
  timezone: string
  status: string
}
type Notice = { error: boolean; text: string } | null
const modalidades = ['PPT', 'PTM', 'PT', 'PTV', 'PTN', 'COR', 'FED'] as const
const displayDate = (value: string) => new Date(value.endsWith('Z') ? value : value + 'Z').toLocaleString('pt-BR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo',
})
const errorText = (e: unknown) => e instanceof Error ? e.message : 'Não foi possível concluir a operação.'

export default function ExtracoesPage({ token }: { token: string }) {
  const [rows, setRows] = useState<Extracao[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  const [notice, setNotice] = useState<Notice>(null)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalidade, setModalidade] = useState<(typeof modalidades)[number]>('PT')
  const [data, setData] = useState('')
  useEffect(() => {
    let mounted = true
    setLoading(true)
    api<Extracao[]>('/extracao/', token)
      .then(result => { if (mounted) setRows(result) })
      .catch(e => { if (mounted) setNotice({ error: true, text: errorText(e) }) })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [token, reload])
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    return rows.filter(row => !query || [row.modalidade, displayDate(row.data_extracao), row.status]
      .some(value => value.toLocaleLowerCase('pt-BR').includes(query)))
  }, [rows, search])
  async function processarCortes() {
    setBusy(true); setNotice(null)
    try {
      const result = await api<{ avaliadas: number; elegiveis: number; reprogramadas: number; aguardando_calendario: number }>('/resultado/processar-cortes', token, { method: 'POST' })
      setNotice({ error: false, text: `Cortes avaliados: ${result.avaliadas}; elegíveis: ${result.elegiveis}; reprogramadas: ${result.reprogramadas}; aguardando calendário: ${result.aguardando_calendario}.` })
      setReload(n => n + 1)
    } catch (e) { setNotice({ error: true, text: errorText(e) }) }
    finally { setBusy(false) }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!data) return
    const date = new Date(data)
    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      setNotice({ error: true, text: 'Informe uma data e horário futuros.' })
      return
    }
    setBusy(true); setNotice(null)
    try {
      await api<Extracao>('/extracao/', token, {
        method: 'POST',
        body: JSON.stringify({ modalidade, data_extracao: date.toISOString(), timezone: 'America/Sao_Paulo' }),
      })
      setModalOpen(false); setData(''); setModalidade('PT')
      setNotice({ error: false, text: 'Extração cadastrada com sucesso.' })
      setReload(n => n + 1)
    } catch (error) {
      setNotice({ error: true, text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }
  return <>
    <div className="page-hero compact">
      <div>
        <span className="eyebrow light">ADMINISTRAÇÃO / MODELO DE DADOS</span>
        <h1>Extrações</h1>
        <p>Cadastre e acompanhe as extrações programadas que poderão ser vinculadas às Rifas. Federal (FED): quartas a partir das 20h e domingos a partir das 11h, horário de Brasília.</p>
      </div>
      <span className="hero-outline-icon"><CalendarDays size={32} /></span>
    </div>
    <div className="work-content">
      <div className="content-bar">
        <div><span className="eyebrow">CALENDÁRIO DE EXTRAÇÕES</span><h2>Extrações programadas <span className="counter">{rows.length}</span></h2></div>
        <div className="content-actions">
          <BulkActions entity="extracao" token={token} onImported={() => setReload(n => n + 1)} />
          <button className="btn secondary" type="button" disabled={loading || busy} onClick={() => setReload(n => n + 1)}>
            <RefreshCcw size={16} /> Atualizar
          </button>
          <button className="btn secondary" type="button" disabled={busy} onClick={() => void processarCortes()}>Processar cortes</button>
          <button className="btn primary" type="button" onClick={() => { setNotice(null); setModalOpen(true) }}>
            <Plus size={16} /> Nova extração
          </button>
        </div>
      </div>
      {notice && <div role="alert" className={`alert ${notice.error ? 'error' : 'success'}`}>
        {notice.error ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
        <span>{notice.text}</span>
        <button type="button" aria-label="Fechar aviso" className="close-button" onClick={() => setNotice(null)}><X size={16} /></button>
      </div>}
      <section className="data-card">
        <div className="card-tricolor" />
        <div className="data-card-head">
          <div><CalendarDays size={18} /><strong>Calendário de extrações futuras</strong></div>
          <label className="page-search"><Search size={16} /><input type="search" placeholder="Filtrar modalidade ou data..." aria-label="Pesquisar extrações" value={search} onChange={e => setSearch(e.target.value)} /></label>
        </div>
        <div className="data-card-sub">
          <span>Horário exibido: Brasília (America/Sao_Paulo)</span>
          <span>O cadastro nesta etapa é individual; calendário recorrente será implementado posteriormente.</span>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Modalidade</th><th>Data da extração</th><th>Situação</th><th>Identificador</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={4}>Carregando extrações…</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan={4}><div className="empty-table">
                <CalendarDays size={29} /><strong>{search ? 'Nenhuma extração encontrada' : 'Nenhuma extração futura cadastrada'}</strong>
                <p>{search ? 'Altere o filtro e tente novamente.' : 'Clique em Nova extração para começar.'}</p>
              </div></td></tr>}
              {!loading && filtered.map(row => <tr key={row.id}>
                <td><strong>{row.modalidade}</strong></td>
                <td>{displayDate(row.data_extracao)}</td>
                <td><span className="status-chip available">{row.status}</span></td>
                <td><code title={row.id}>{row.id.slice(0, 8)}…</code></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span>{filtered.length} extração(ões) exibida(s) · somente futuras e programadas</span></div>
      </section>
      <p className="footnote"><Clock size={14} /> O backend mantém as permissões: somente Administradores podem cadastrar extrações. As Rifas utilizam este catálogo no campo Extração programada.</p>
    </div>
    {modalOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) setModalOpen(false) }}>
      <section className="editor-modal rifa-modal" role="dialog" aria-modal="true" aria-labelledby="extracao-title">
        <div className="modal-head"><h2 id="extracao-title">Nova extração</h2>
          <button type="button" className="close-button" disabled={busy} aria-label="Fechar" onClick={() => setModalOpen(false)}><X size={20} /></button>
        </div>
        <form onSubmit={e => void submit(e)}>
          <div className="form-grid">
            <label className="form-field">Modalidade
              <select required value={modalidade} onChange={e => setModalidade(e.target.value as (typeof modalidades)[number])}>
                {modalidades.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <label className="form-field">Data e horário da extração (Brasília)
              <input required type="datetime-local" value={data} onChange={e => setData(e.target.value)} />
            </label>
            <p className="form-field wide" style={{ fontWeight: 400 }}>FED (Loteria Federal): quartas-feiras a partir das 20h e domingos a partir das 11h. A programação é manual e deve seguir o calendário oficial. Uma combinação idêntica de modalidade e horário não poderá ser cadastrada novamente.</p>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn secondary" disabled={busy} onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" className="btn primary" disabled={busy || !data}>{busy ? 'Salvando…' : 'Salvar extração'}</button>
          </div>
        </form>
      </section>
    </div>}
  </>
}
