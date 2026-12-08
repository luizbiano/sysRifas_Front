import { useEffect, useState, type FormEvent } from 'react'
import { ClipboardList, RefreshCcw, Plus, CircleCheck, CircleAlert, X, FileInput } from 'lucide-react'
import { api } from '../api/client'
import BulkActions from './BulkActions'

type Extracao = { id: string; modalidade: string; data_extracao: string; status: string }
type Linha = { posicao: number; milhar: string; grupo: number | null; texto_origem?: string | null }
type Resultado = { id: string; id_extracao: string | null; modalidade: string; data_referencia: string; data_extracao: string | null; origem: string; estado: string; linhas: Linha[] }
const errorText = (e: unknown) => e instanceof Error ? e.message : 'Não foi possível concluir.'
const fmtDate = (value: string) => new Date(value.endsWith('Z') ? value : value + 'Z').toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
const novasLinhas = (): Linha[] => Array.from({ length: 7 }, (_, posicao) => ({ posicao: posicao + 1, milhar: '', grupo: null }))

export default function ResultadosManuaisPage({ token }: { token: string }) {
  const [extracoes, setExtracoes] = useState<Extracao[]>([])
  const [resultados, setResultados] = useState<Resultado[]>([])
  const [selectedExtracao, setSelectedExtracao] = useState('')
  const [linhas, setLinhas] = useState<Linha[]>(novasLinhas)
  const [numeroPosicoes, setNumeroPosicoes] = useState(7)
  const [modal, setModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([
      api<Extracao[]>('/extracao/admin', token),
      api<Resultado[]>('/resultado-manual/', token),
    ]).then(([es, rs]) => {
      if (!alive) return
      setExtracoes(es)
      setResultados(rs)
    }).catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [token, revision])

  const selected = extracoes.find(e => e.id === selectedExtracao)
  const existentes = new Set(resultados.filter(r => r.id_extracao).map(r => r.id_extracao))
  const opcoes = extracoes.filter(e => !existentes.has(e.id))
  const locais = (extracoes: Extracao[]) => extracoes.map(e =>
    <option key={e.id} value={e.id}>{e.modalidade} · {fmtDate(e.data_extracao)} · {e.id.slice(0, 8)}</option>)

  function alterar(index: number, patch: Partial<Linha>) {
    setLinhas(items => items.map((x, i) => i === index ? { ...x, ...patch } : x))
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const values = linhas.slice(0, numeroPosicoes)
    if (!selectedExtracao || values.some(l => !/^[0-9]{4}$/.test(l.milhar))) {
      setNotice({ error: true, text: 'Selecione a extração e informe todas as milhares com 4 dígitos.' })
      return
    }
    setBusy(true); setNotice(null)
    try {
      await api('/resultado-manual/', token, { method: 'POST',
        body: JSON.stringify({
          id_extracao: selectedExtracao,
          linhas: values.map(l => ({
            posicao: l.posicao, milhar: l.milhar, grupo: l.grupo,
          })),
        }),
      })
      setModal(false); setSelectedExtracao(''); setLinhas(novasLinhas())
      setNotice({ error: false, text: 'Resultado de TESTE salvo. Não foram publicados ganhadores.' })
      setRevision(v => v + 1)
    } catch (err) { setNotice({ error: true, text: errorText(err) }) }
    finally { setBusy(false) }
  }

  async function importarExemplo() {
    if (!window.confirm('Cadastrar no banco os resultados da imagem de 04/12/2026 (PPT, PTM e PT) como AMOSTRA DE TESTE, sem associar a uma extração ou apurar Rifas?')) return
    setBusy(true); setNotice(null)
    try {
      await api('/resultado-manual/importar-amostra-2026-12-04', token, { method: 'POST' })
      setNotice({ error: false, text: 'Resultados de 04/12/2026 cadastrados como amostra. A importação é idempotente.' })
      setRevision(v => v + 1)
    } catch (err) { setNotice({ error: true, text: errorText(err) }) }
    finally { setBusy(false) }
  }

  return <>
    <div className="page-hero compact">
      <div>
        <span className="eyebrow light">ADMINISTRAÇÃO / RESULTADO E SORTEIO</span>
        <h1>Resultados de extrações</h1>
        <p>Cadastre manualmente milhares, consulte o histórico e carregue a amostra de 04/12 para homologação.</p>
      </div>
      <span className="hero-outline-icon"><ClipboardList size={32} /></span>
    </div>
    <div className="work-content">
      <div className="content-bar">
        <div><span className="eyebrow">REGISTROS DE TESTE</span><h2>Resultados cadastrados <span className="counter">{resultados.length}</span></h2></div>
        <div className="content-actions">
          <BulkActions entity="resultado" token={token} onImported={() => setRevision(v => v + 1)} />
          <button className="btn secondary" disabled={busy || loading} onClick={() => setRevision(v => v + 1)}><RefreshCcw size={16} /> Atualizar</button>
          <button className="btn secondary" disabled={busy} onClick={() => void importarExemplo()}><FileInput size={16} /> Importar amostra 04/12</button>
          <button className="btn primary" disabled={busy} onClick={() => { setNotice(null); setModal(true) }}><Plus size={16} /> Cadastrar resultado</button>
        </div>
      </div>
      {notice && <div role="alert" className={`alert ${notice.error ? 'error' : 'success'}`}>
        {notice.error ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
        <span>{notice.text}</span>
        <button aria-label="Fechar aviso" onClick={() => setNotice(null)}><X size={16} /></button>
      </div>}
      <section className="data-card">
        <div className="card-tricolor"/>
        <div className="data-card-head"><div><ClipboardList size={18} /><strong>Histórico de resultados cadastrados</strong></div>
          <span>Somente Administrador</span>
        </div>
        <div className="data-card-sub">
          <span>Todos os registros desta tela são de TESTE, não oficiais.</span>
          <span>As colunas com 0000-0 da imagem não foram importadas como resultados.</span>
        </div>
        <div className="table-scroll"><table className="data-table"><thead><tr>
          <th>Modalidade</th><th>Data</th><th>Extração vinculada</th><th>Origem</th><th>Situação</th><th>Milhares e grupos (1ª a 7ª)</th>
        </tr></thead><tbody>
          {loading && <tr><td colSpan={6}>Carregando registros…</td></tr>}
          {!loading && resultados.length === 0 && <tr><td colSpan={6}><div className="empty-table">
            <ClipboardList size={28}/><strong>Sem resultados cadastrados</strong>
            <p>Use Importar amostra 04/12 ou Cadastrar resultado.</p>
          </div></td></tr>}
          {!loading && resultados.map(r => <tr key={r.id}>
            <td><strong>{r.modalidade}</strong></td>
            <td>{r.data_referencia}</td>
            <td>{r.id_extracao ? <span title={r.id_extracao}>{r.id_extracao.slice(0, 8)}…</span> : 'Não vinculada (amostra)'}</td>
            <td>{r.origem === 'AMOSTRA' ? 'Imagem 04/12' : 'Admin (manual)'}</td>
            <td><span className="status-chip pending">{r.estado}</span></td>
            <td>{r.linhas.map(l => `${l.posicao}º ${l.texto_origem ?? `${l.milhar}${l.grupo === null ? '' : '-' + l.grupo}`}`).join(' · ')}</td>
          </tr>)}
        </tbody></table></div>
        <div className="table-footer"><span>{resultados.length} registro(s) · leitura dos dados preservada para auditoria</span></div>
      </section>
      <p className="footnote">Esta tela não marca extrações como concluídas, não substitui a validação por duas fontes independentes e não distribui prêmios.</p>
    </div>
    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) setModal(false) }}>
      <section className="editor-modal rifa-modal" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <div className="modal-head"><h2 id="result-title">Cadastrar resultado manual · TESTE</h2>
          <button type="button" disabled={busy} className="close-button" aria-label="Fechar" onClick={() => setModal(false)}><X size={20}/></button>
        </div>
        <form onSubmit={e => void salvar(e)}>
          <div className="form-grid">
            <label className="form-field wide">Extração cadastrada (modalidade e horário)
              <select required value={selectedExtracao} onChange={e => setSelectedExtracao(e.target.value)}>
                <option value="">Selecione a extração que já aconteceu</option>
                {locais(opcoes)}
              </select>
            </label>
            {selected && <p className="form-field wide">Modalidade {selected.modalidade}. Horário programado: {fmtDate(selected.data_extracao)}. O resultado não poderá ser cadastrado antes desse horário.</p>}
            <label className="form-field wide">Número de posições publicadas
              <select value={numeroPosicoes} onChange={e => setNumeroPosicoes(Number(e.target.value))}>
                <option value={5}>5 posições</option><option value={6}>6 posições</option><option value={7}>7 posições</option>
              </select>
            </label>
            {linhas.slice(0, numeroPosicoes).map((line, index) => <div key={line.posicao} className="form-field" style={{ gap: 7 }}>
              <label className="form-field">{line.posicao}ª posição — Milhar
                <input required inputMode="numeric" maxLength={4} placeholder="0000" value={line.milhar}
                  onChange={e => alterar(index, { milhar: e.target.value.replace(/\D/g, '').slice(0, 4) })}/>
              </label>
              <label className="form-field">Grupo (opcional)
                <input type="number" min={0} max={25} placeholder="Ex.: 24" value={line.grupo ?? ''}
                  onChange={e => alterar(index, { grupo: e.target.value === '' ? null : Number(e.target.value) })}/>
              </label>
            </div>)}
            <p className="form-field wide">Atenção: resultados nesta etapa são salvos como TESTE. Não serão tratados como resultados oficiais nem liberarão premiações.</p>
          </div>
          <div className="modal-footer">
            <button className="btn secondary" type="button" disabled={busy} onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn primary" type="submit" disabled={busy || !selectedExtracao}>{busy ? 'Salvando…' : 'Salvar resultado de teste'}</button>
          </div>
        </form>
      </section>
    </div>}
  </>
}
