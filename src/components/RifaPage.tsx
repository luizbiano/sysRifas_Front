import { useEffect, useMemo, useState } from 'react'
import { api, type Page, type Session } from '../api/client'
import BulkActions from './BulkActions'
import { ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Clock, Gift, Plus, RefreshCcw, Ticket, Trash2 } from 'lucide-react'

type Rifa = {
  id: string; codigo: string; id_vendedor: string; id_premio: string
  titulo: string; descricao: string | null; quantidade_bilhetes: number
  valor_bilhete: number | string; status: string; data_encerramento: string | null
  data_inicio: string | null; primeira_venda_em: string | null; reserva_minutos: number
  id_extracao: string | null; quantidade_premiacoes: number; apuracao_status: string | null
}
type Premio = { id: string; id_vendedor: string; titulo: string; status: string; quantidade: number; quantidade_reservada_rifas: number }
type Extracao = { id: string; modalidade: string; data_extracao: string; status: string; timezone: string }
type PosicaoPremio = { posicao: number; id_premio: string; quantidade_reservada: number }
type HistoricoExtracao = { id: string; id_extracao_anterior: string; id_extracao_nova: string | null; instante_corte: string; data_operacao: string; motivo: string }
type Simulacao = { id: string; status: string; posicoes: Array<{ posicao: number; milhar: string; numero_bilhete: number; id_comprador: string }> }
type ResultadoTeste = {
  id: string; id_extracao: string | null; modalidade: string; data_referencia: string
  origem: string; estado: string; linhas: Array<{ posicao: number; milhar: string }>
}
type Bilhete = { numero: number; status: 'DISPONIVEL' | 'RESERVADO' | 'VENDIDO' }
type Indicadores = {
  quantidade_total: number; disponiveis: number; reservados: number
  vendidos: number; arrecadacao_confirmada: number | string; prazo_vencido: boolean
}
type Comprador = { id: string; nome: string; email: string }
type Notice = { error: boolean; text: string } | null

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.'
}
const money = (value: number | string) => Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const showDate = (value: string | null) => value ? new Date(value.endsWith('Z') ? value : value + 'Z').toLocaleString('pt-BR') : 'Não definida'
const asLocal = (value: string | null) => {
  if (!value) return ''
  const date = new Date(value.endsWith('Z') ? value : value + 'Z')
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const utc = (value: string) => value ? new Date(value).toISOString() : null
const showExtractionDate = (value: string) => new Date(value.endsWith('Z') ? value : value + 'Z').toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short'
})
const statusApuracao = (value: string | null) => ({
  AGUARDANDO_CORTE: 'Aguardando corte da extração',
  AGUARDANDO_RESULTADO: 'Aguardando resultado da extração',
  AGUARDANDO_CALENDARIO: 'Aguardando nova extração da mesma modalidade',
}[value || ''] || 'Não aplicável (Rifa legada ou rascunho)')

export default function RifaPage({ token, me }: { token: string; me: Session }) {
  const admin = me.id_perfil === '001'
  const seller = me.id_perfil === '002'
  const manage = admin || seller
  const [list, setList] = useState<Page<Rifa> | null>(null)
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState<Rifa | null>(null)
  const [tickets, setTickets] = useState<Page<Bilhete> | null>(null)
  const [ticketOffset, setTicketOffset] = useState(0)
  const [stats, setStats] = useState<Indicadores | null>(null)
  const [chosen, setChosen] = useState<number[]>([])
  const [notice, setNotice] = useState<Notice>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [revision, setRevision] = useState(0)
  const [editor, setEditor] = useState<'new' | 'edit' | 'extend' | null>(null)
  const [prizes, setPrizes] = useState<Premio[]>([])
  const [imagensPremios, setImagensPremios] = useState<Record<string, string | null>>({})
  const [extracoes, setExtracoes] = useState<Extracao[]>([])
  const [extracoesPorId, setExtracoesPorId] = useState<Record<string, Extracao>>({})
  const [premiacaoIds, setPremiacaoIds] = useState<string[]>([""])
  const [posicoesSelecionadas, setPosicoesSelecionadas] = useState<PosicaoPremio[]>([])
  const [historico, setHistorico] = useState<HistoricoExtracao[]>([])
  const [simulacao, setSimulacao] = useState<Simulacao | null>(null)
  const [milhares, setMilhares] = useState(['', '', '', '', ''])
  const [resultadosTeste, setResultadosTeste] = useState<ResultadoTeste[]>([])
  const [amostraSelecionada, setAmostraSelecionada] = useState('')
  const [amostraAviso, setAmostraAviso] = useState('')
  const [simulando, setSimulando] = useState(false)
  const [form, setForm] = useState({
    titulo: '', descricao: '', id_premio: '', quantidade_bilhetes: '100',
    valor_bilhete: '10', data_encerramento: '', reserva_minutos: '15', id_extracao: '', quantidade_premiacoes: '1'
  })
  const [buyerSearch, setBuyerSearch] = useState('')
  const [buyers, setBuyers] = useState<Comprador[]>([])
  const [buyerId, setBuyerId] = useState('')
  const [reserveMessage, setReserveMessage] = useState('')
  const [extendDate, setExtendDate] = useState('')
  const [extendReason, setExtendReason] = useState('')
  const selectedPrize = prizes.find(p => p.id === form.id_premio)
  const extracaoSelecionada = selected?.id_extracao ? extracoesPorId[selected.id_extracao] : null
  const diaExtracao = extracaoSelecionada ? (() => {
    const datetime = extracaoSelecionada.data_extracao
    const date = new Date(datetime.endsWith('Z') ? datetime : datetime + 'Z')
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
    const find = (type: string) => parts.find(p => p.type === type)?.value || ''
    return `${find('year')}-${find('month')}-${find('day')}`
  })() : null
  const amostrasCompativeis = resultadosTeste.filter(r =>
    extracaoSelecionada &&
    r.modalidade === extracaoSelecionada.modalidade &&
    (r.id_extracao === extracaoSelecionada.id || (r.id_extracao === null && r.data_referencia === diaExtracao)) &&
    r.linhas.length >= 5
  )
  const canChangePrice = !selected?.primeira_venda_em

  useEffect(() => {
    let alive = true
    setLoading(true)
    api<Page<Rifa>>(`/rifa/page?offset=${offset}&limit=50`, token)
      .then(data => { if (alive) setList(data) })
      .catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [token, offset, revision])

  useEffect(() => {
    if (!selected) { setTickets(null); setStats(null); setPosicoesSelecionadas([]); setHistorico([]); setSimulacao(null); return }
    let alive = true
    const base = `/rifa/${encodeURIComponent(selected.id)}`
    Promise.all([
      api<Page<Bilhete>>(`${base}/bilhetes?offset=${ticketOffset}&limit=100`, token),
      api<Indicadores>(`${base}/indicadores`, token),
      api<PosicaoPremio[]>(`${base}/premiacoes`, token)
    ]).then(([ticketPage, summary, awards]) => {
      if (alive) { setTickets(ticketPage); setStats(summary); setPosicoesSelecionadas(awards) }
    }).catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
    if (selected.id_extracao) {
      api<HistoricoExtracao[]>(`/resultado/rifa/${encodeURIComponent(selected.id)}/historico`, token)
        .then(rows => { if (alive) setHistorico(rows) })
        .catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
      if (admin) {
        api<Simulacao | null>(`/resultado/rifa/${encodeURIComponent(selected.id)}/simulacao`, token)
          .then(value => { if (alive) setSimulacao(value) })
          .catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
      }
    }
    return () => { alive = false }
  }, [token, selected, ticketOffset, revision, admin])

  useEffect(() => {
    if (!selected?.id || revision === 0) return
    let alive = true
    api<Rifa>(`/rifa/${selected.id}`, token)
      .then(data => { if (alive) setSelected(data) })
      .catch(() => { if (alive) { setSelected(null); setChosen([]) } })
    return () => { alive = false }
  }, [revision, token, selected?.id])

  // As imagens sao consultadas pelo endpoint da Rifa, que valida acesso do perfil.
  useEffect(() => {
    const ids = [...new Set([...(list?.data || []).map(r => r.id), selected?.id].filter((id): id is string => Boolean(id)))]
    if (!ids.length) return
    let active = true
    Promise.all(ids.map(async id => {
      try {
        const response = await api<{ imagem_url: string | null }>(`/rifa/${encodeURIComponent(id)}/imagem-premio`, token)
        return [id, response.imagem_url] as const
      } catch {
        return [id, null] as const
      }
    })).then(entries => { if (active) setImagensPremios(current => ({ ...current, ...Object.fromEntries(entries) })) })
    return () => { active = false }
  }, [token, list?.data, selected?.id])

  // Busca em lote os horarios das extracoes, inclusive as ja encerradas.
  // O backend verifica quais referencias pertencem a Rifas visiveis ao perfil.
  useEffect(() => {
    const ids = [...new Set([
      ...(list?.data || []).map(r => r.id_extracao),
      selected?.id_extracao,
    ].filter((id): id is string => Boolean(id)))]
    if (ids.length === 0) { setExtracoesPorId({}); return }
    let alive = true
    api<Extracao[]>(`/extracao/referencias?ids=${encodeURIComponent(ids.slice(0, 100).join(','))}`, token)
      .then(data => { if (alive) setExtracoesPorId(Object.fromEntries(data.map(item => [item.id, item]))) })
      .catch(e => { if (alive) setNotice({ error: true, text: `Falha ao consultar datas das extrações: ${errorText(e)}` }) })
    return () => { alive = false }
  }, [token, list?.data, selected?.id_extracao])

  // Atualiza indicadores e status enquanto a aba estiver visivel,
  // inclusive depois que o worker processar um corte.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !editor && !busy) setRevision(v => v + 1)
    }, 30000)
    const onFocus = () => { if (!editor && !busy) setRevision(v => v + 1) }
    window.addEventListener('focus', onFocus)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', onFocus) }
  }, [editor, busy])

  // Apenas Admin pode consultar resultados de teste. Nunca carregamos
  // uma amostra automaticamente na Rifa, pois a imagem nao prova o horario.
  useEffect(() => {
    if (!admin) { setResultadosTeste([]); return }
    let active = true
    api<ResultadoTeste[]>('/resultado-manual/', token)
      .then(data => { if (active) setResultadosTeste(data) })
      .catch(e => { if (active) setNotice({ error: true, text: `Falha ao consultar os resultados de teste: ${errorText(e)}` }) })
    return () => { active = false }
  }, [admin, token, revision])

  useEffect(() => {
    if (!manage || !editor) return
    api<Page<Premio>>('/premio/page?offset=0&limit=100', token)
      .then(result => setPrizes(result.data))
      .catch(e => setNotice({ error: true, text: errorText(e) }))
    api<Extracao[]>('/extracao/', token)
      .then(result => setExtracoes(result))
      .catch(e => setNotice({ error: true, text: errorText(e) }))
  }, [token, manage, editor])

  useEffect(() => {
    if (!manage || buyerSearch.trim().length < 2) { setBuyers([]); return }
    let alive = true
    api<Comprador[]>(`/rifa/compradores?search=${encodeURIComponent(buyerSearch.trim())}`, token)
      .then(result => { if (alive) setBuyers(result) })
      .catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
    return () => { alive = false }
  }, [token, manage, buyerSearch])

  const reload = () => setRevision(v => v + 1)
  const descricaoExtracao = (id: string | null) => {
    if (!id) return 'Não vinculada (cadastro legado)'
    const e = extracoesPorId[id]
    return e ? `${e.modalidade} · ${showExtractionDate(e.data_extracao)} (Brasília)` : `Extração ${id.slice(0, 8)}… · consultando data e modalidade`
  }
  const action = async <T,>(request: () => Promise<T>, text: string, after?: (result: T) => void) => {
    setBusy(true); setNotice(null)
    try {
      const result = await request()
      setNotice({ error: false, text })
      after?.(result)
      reload()
    } catch (e) {
      setNotice({ error: true, text: errorText(e) })
    } finally { setBusy(false) }
  }

  const preencherComResultadoTeste = (id: string) => {
    const row = amostrasCompativeis.find(r => r.id === id)
    setAmostraSelecionada(id)
    if (!row) {
      setAmostraAviso('')
      return
    }
    const numeros = [...row.linhas].sort((a, b) => a.posicao - b.posicao).slice(0, 5)
    if (numeros.length !== 5 || numeros.some(l => !/^[0-9]{4}$/.test(l.milhar))) {
      setNotice({ error: true, text: 'Amostra incompleta: cinco milhares válidas são obrigatórias.' })
      return
    }
    setMilhares(numeros.map(x => x.milhar))
    setAmostraAviso(row.id_extracao
      ? 'Resultado manual de TESTE vinculado a esta extração. Simular não publica vencedores.'
      : 'ATENÇÃO: amostra da mesma modalidade e data, mas sem horário comprovado. O preenchimento NÃO confirma que pertence a esta extração. Use somente para homologação.')
  }

  const simularResultado = async () => {
    if (!selected || milhares.some(m => !/^[0-9]{4}$/.test(m))) {
      setNotice({ error: true, text: 'Informe cinco milhares de quatro algarismos.' }); return
    }
    setSimulando(true); setNotice(null)
    try {
      const data = await api<Simulacao>(`/resultado/rifa/${encodeURIComponent(selected.id)}/simular`, token, {
        method: 'POST', body: JSON.stringify({ milhares }),
      })
      setSimulacao(data)
      setNotice({ error: false, text: 'Simulação gravada para homologação. Nenhum vencedor foi publicado.' })
    } catch (e) { setNotice({ error: true, text: errorText(e) }) }
    finally { setSimulando(false) }
  }

  const openCreate = () => {
    setSelected(null)
    setChosen([])
    setForm({ titulo: '', descricao: '', id_premio: '', quantidade_bilhetes: '100', valor_bilhete: '10', data_encerramento: '', reserva_minutos: '15', id_extracao: '', quantidade_premiacoes: '1' })
    setPremiacaoIds([''])
    setEditor('new')
  }
  const openEdit = (rifa: Rifa) => {
    setSelected(rifa)
    setForm({
      titulo: rifa.titulo, descricao: rifa.descricao || '', id_premio: rifa.id_premio,
      quantidade_bilhetes: String(rifa.quantidade_bilhetes), valor_bilhete: String(rifa.valor_bilhete),
      data_encerramento: asLocal(rifa.data_encerramento), reserva_minutos: String(rifa.reserva_minutos),
      id_extracao: rifa.id_extracao || '', quantidade_premiacoes: String(rifa.quantidade_premiacoes || 1)
    })
    setEditor('edit')
  }

  const save = (event: React.FormEvent) => {
    event.preventDefault()
    if (editor === 'new') {
      if (!form.id_extracao) { setNotice({ error: true, text: 'Selecione uma extração futura.' }); return }
      if (premiacaoIds.length !== Number(form.quantidade_premiacoes) || premiacaoIds.some(id => !id)) {
        setNotice({ error: true, text: 'Vincule um prêmio a cada posição.' }); return
      }
      const required = new Map<string, number>()
      premiacaoIds.forEach(id => required.set(id, (required.get(id) || 0) + 1))
      if ([...required.entries()].some(([id, count]) => {
        const p = prizes.find(prize => prize.id === id)
        return !p || p.quantidade - (p.quantidade_reservada_rifas || 0) < count
      })) { setNotice({ error: true, text: 'Quantidade de unidades de prêmio insuficiente.' }); return }
      if (!selectedPrize) { setNotice({ error: true, text: 'Selecione um prêmio disponível.' }); return }
      const body = {
        titulo: form.titulo, descricao: form.descricao || null, id_premio: premiacaoIds[0],
        id_extracao: form.id_extracao, quantidade_premiacoes: Number(form.quantidade_premiacoes),
        premiacoes: premiacaoIds.map((id, i) => ({ posicao: i + 1, id_premio: id })),
        ...(admin ? { id_vendedor: selectedPrize.id_vendedor } : {}),
        quantidade_bilhetes: Number(form.quantidade_bilhetes), valor_bilhete: Number(form.valor_bilhete),
        data_encerramento: utc(form.data_encerramento), reserva_minutos: Number(form.reserva_minutos)
      }
      void action(() => api<Rifa>('/rifa/', token, { method: 'POST', body: JSON.stringify(body) }), 'Rifa criada em rascunho.', () => setEditor(null))
    } else if (editor === 'edit' && selected) {
      const body = {
        titulo: form.titulo, descricao: form.descricao,
        ...(selected.status === 'RASCUNHO' ? {
          quantidade_bilhetes: Number(form.quantidade_bilhetes), data_encerramento: utc(form.data_encerramento),
          reserva_minutos: Number(form.reserva_minutos)
        } : {}),
        ...(canChangePrice ? { valor_bilhete: Number(form.valor_bilhete) } : {})
      }
      void action(() => api<Rifa>(`/rifa/${selected.id}`, token, { method: 'PUT', body: JSON.stringify(body) }), 'Rifa atualizada.', result => { setSelected(result); setEditor(null) })
    }
  }

  const doReserve = () => {
    if (!selected || chosen.length === 0) return
    void action(
      () => api<{ id: string; expira_em: string }>(`/rifa/${selected.id}/bilhetes/reservar`, token, {
        method: 'POST', body: JSON.stringify({ numeros: [...chosen].sort((a, b) => a - b) })
      }),
      'Bilhetes reservados.',
      result => {
        setReserveMessage(`Reserva ${result.id.slice(0, 8)} confirmada até ${showDate(result.expira_em)}. O pagamento online ainda não está disponível; procure o vendedor para confirmar a venda.`)
        setChosen([])
      }
    )
  }
  const doSell = () => {
    if (!selected || chosen.length === 0 || !buyerId) return
    if (!window.confirm('Confirma que recebeu o pagamento destes bilhetes?')) return
    void action(
      () => api(`/rifa/${selected.id}/bilhetes/venda-manual`, token, {
        method: 'POST', body: JSON.stringify({ numeros: chosen, id_comprador: buyerId, recebimento_confirmado: true })
      }),
      'Venda registrada com recebimento confirmado.',
      () => { setChosen([]); setBuyerSearch(''); setBuyerId(''); setReserveMessage('') }
    )
  }

  const canSell = selected?.status === 'ATIVA' && selected.apuracao_status !== 'AGUARDANDO_CALENDARIO' && selected.apuracao_status !== 'AGUARDANDO_RESULTADO' && !stats?.prazo_vencido
  const totalChosen = useMemo(() => chosen.length * Number(selected?.valor_bilhete || 0), [chosen.length, selected?.valor_bilhete])
  const toggle = (n: number) => setChosen(current => current.includes(n) ? current.filter(x => x !== n) : [...current, n])
  const selectedLabel = manage ? 'Gerenciar rifas' : 'Rifas disponíveis'

  return <>
    <div className="page-hero compact"><div><span className="eyebrow light">CAMPANHAS / BILHETES</span><h1>{selectedLabel}</h1><p>Criação, prorrogação, reservas e vendas com controle de disponibilidade.</p></div><span className="hero-outline-icon"><Ticket size={32} /></span></div>
    <div className="work-content rifas-work">
      <div className="content-bar"><div><span className="eyebrow">CAMPANHAS</span><h2>{selected ? selected.codigo : 'Rifas cadastradas'} <span className="counter">{list?.total ?? 0}</span></h2></div><div className="content-actions">
        {admin && <BulkActions entity="rifa" token={token} onImported={() => setRevision(v => v + 1)} />}
         {selected && <button className="btn secondary" onClick={() => { setSelected(null); setChosen([]); setReserveMessage('') }}>Voltar à lista</button>}
        <button className="btn secondary" disabled={busy || loading} onClick={reload}><RefreshCcw size={16} /> Atualizar</button>
        {manage && <button className="btn primary" onClick={openCreate}><Plus size={16} /> Nova rifa</button>}
      </div></div>
      {notice && <div role="alert" className={`alert ${notice.error ? 'error' : 'success'}`}><span>{notice.error ? <CircleAlert size={18} /> : <CircleCheck size={18} />}</span>{notice.text}</div>}
      {!selected && <section className="data-card">
        <div className="card-tricolor" />
        <div className="rifa-list">
          {list?.data.map(rifa => <article className="rifa-card" key={rifa.id}>
            <div className="rifa-card-head"><span className="rifa-code">{rifa.codigo}</span><span className={`status-chip ${rifa.status === 'ATIVA' ? 'available' : 'pending'}`}>{rifa.status}</span></div>
            {imagensPremios[rifa.id] && <img className="rifa-prize-image" src={imagensPremios[rifa.id]!} alt={`Prêmio principal de ${rifa.titulo}`} loading="lazy" referrerPolicy="no-referrer" />}
            <h3>{rifa.titulo}</h3>
            <p className="muted">{rifa.descricao || 'Sem descrição'}</p>
            <div className="rifa-meta"><span><Ticket size={15} /> {rifa.quantidade_bilhetes} números</span><div className="rifa-price"><small>VALOR DO BILHETE</small><strong>{money(rifa.valor_bilhete)}</strong></div></div>
            <p className="muted"><Clock size={14} /> Encerramento: {showDate(rifa.data_encerramento)}</p>
            <p className="rifa-extraction-summary"><Clock size={14} /> <strong>{rifa.apuracao_status === 'AGUARDANDO_CALENDARIO' ? 'Última extração: ' : 'Extração: '}</strong> {descricaoExtracao(rifa.id_extracao)}</p>
            {rifa.id_extracao && <p className="rifa-apuracao-summary">{statusApuracao(rifa.apuracao_status)}</p>}
            <div className="rifa-card-actions">
              <button className="btn primary" onClick={() => { setSelected(rifa); setChosen([]); setTicketOffset(0); setReserveMessage('') }}>Ver bilhetes</button>
              {manage && <button className="btn secondary" onClick={() => openEdit(rifa)}>Editar</button>}
            </div>
          </article>)}
          {!loading && !list?.data.length && <div className="rifa-empty"><Ticket size={28} /><p>Nenhuma rifa encontrada.</p></div>}
        </div>
        <div className="table-footer"><span>{list?.total ?? 0} rifas</span><div className="pagination">
          <button aria-label="Página anterior" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - 50))}><ChevronLeft size={18} /></button>
          <span>Página {Math.floor(offset / 50) + 1}</span>
          <button aria-label="Próxima página" disabled={offset + 50 >= (list?.total ?? 0)} onClick={() => setOffset(offset + 50)}><ChevronRight size={18} /></button>
        </div></div>
      </section>}
      {selected && <section className="data-card rifa-detail">
        <div className="card-tricolor" />
        <div className="rifa-detail-head"><div className="rifa-detail-heading">{imagensPremios[selected.id] && <img className="rifa-detail-prize-image" src={imagensPremios[selected.id]!} alt={`Prêmio principal de ${selected.titulo}`} referrerPolicy="no-referrer" />}<div><span className="eyebrow">RIFA {selected.codigo}</span><h2>{selected.titulo}</h2><p className="muted">Encerramento: {showDate(selected.data_encerramento)} · {money(selected.valor_bilhete)} cada</p></div></div><span className={`status-chip ${selected.status === 'ATIVA' ? 'available' : 'pending'}`}>{selected.status}</span></div>
        {selected.id_extracao && <div className="rifa-ticket-help">
          <h3>Extração e premiações</h3>
          <p><strong>{selected.apuracao_status === 'AGUARDANDO_CALENDARIO' ? 'Última extração (sem próxima definida): ' : 'Extração vinculada: '}{descricaoExtracao(selected.id_extracao)}</strong></p>
          <p className="muted">Identificador: {selected.id_extracao} · {selected.quantidade_premiacoes} posição(ões) premiada(s)</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            {posicoesSelecionadas.map(p => <span key={p.posicao} className="status-chip pending">
              {p.posicao}ª posição · {prizes.find(prize => prize.id === p.id_premio)?.titulo || p.id_premio.slice(0, 8)}
              {p.quantidade_reservada ? ' · reservado' : ' · aguardando publicação'}
            </span>)}
          </div>
          <p style={{ marginTop: 10 }}>Estado da apuração: <strong>{statusApuracao(selected.apuracao_status)}</strong></p>
          {selected.apuracao_status === 'AGUARDANDO_CALENDARIO' && <div className="alert error" role="status">
            <Clock size={18} />
            Não existe próxima extração futura cadastrada para esta modalidade. A extração acima é a referência anterior; a Rifa não foi reprogramada. Cadastre uma próxima ocorrência da mesma modalidade e execute novamente o processamento de cortes.
          </div>}
          {selected.apuracao_status === 'AGUARDANDO_RESULTADO' && <div className="alert success" role="status">
            <CircleCheck size={18} /> Todos os bilhetes foram vendidos antes do corte. Aguardando o resultado da extração indicada acima.
          </div>}
          {historico.length > 0 && <div style={{ marginTop: 10 }}>
            <strong>Histórico de reprogramações</strong>
            {historico.map(h => <p key={h.id}>
              {showDate(h.data_operacao)} · {h.motivo} · {h.id_extracao_anterior.slice(0, 8)} → {h.id_extracao_nova ? h.id_extracao_nova.slice(0, 8) : 'aguardando calendário'}
            </p>)}
          </div>}
          {admin && selected.apuracao_status === 'AGUARDANDO_RESULTADO' && !simulacao && <div style={{ marginTop: 12 }}>
            <strong>Simulação administrativa — sem publicação real</strong>
            <p>Preencha as cinco milhares, inclusive zeros à esquerda.</p>
            {amostrasCompativeis.length > 0 && <div className="rifa-test-result-picker">
              <label className="form-field">Preencher a partir de resultado de TESTE (homologação)
                <select value={amostraSelecionada} onChange={e => preencherComResultadoTeste(e.target.value)}>
                  <option value="">Selecionar amostra ou digitar manualmente</option>
                  {amostrasCompativeis.map(r => <option key={r.id} value={r.id}>
                    {r.origem === 'AMOSTRA' ? 'Amostra sem horário confirmado' : 'Cadastro manual vinculado'} · {r.modalidade} · {r.data_referencia}
                  </option>)}
                </select>
              </label>
              {amostraAviso && <p role="note" className="rifa-test-result-warning">{amostraAviso}</p>}
            </div>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {milhares.map((m, i) => <label key={i} className="form-field" style={{ maxWidth: 110 }}>{i + 1}ª posição
                <input aria-label={`Milhar da posição ${i + 1}`} inputMode="numeric" maxLength={4} value={m}
                  onChange={e => setMilhares(values => values.map((v, j) => j === i ? e.target.value.replace(/\D/g, '').slice(0, 4) : v))} />
              </label>)}
            </div>
            <button className="btn secondary" type="button" style={{ marginTop: 12 }} disabled={simulando} onClick={() => void simularResultado()}>
              {simulando ? 'Simulando…' : 'Simular apuração'}
            </button>
          </div>}
          {admin && selected.apuracao_status === 'AGUARDANDO_RESULTADO' && amostrasCompativeis.length === 0 && !simulacao && <p className="muted">
            Nenhum resultado de TESTE da mesma modalidade e data está disponível para pré-preenchimento. Informe as milhares manualmente para simular.
          </p>}
          {admin && simulacao && <div style={{ marginTop: 12 }}>
            <strong>SIMULAÇÃO (NÃO OFICIAL)</strong>
            {simulacao.posicoes.map(p => <p key={p.posicao}>{p.posicao}ª posição · milhar {p.milhar} → bilhete {p.numero_bilhete} · comprador {p.id_comprador}</p>)}
          </div>}
        </div>}
        {manage && <div className="rifa-toolbar">
          <button className="btn secondary" onClick={() => openEdit(selected)} disabled={busy}>Editar</button>
          {selected.status === 'RASCUNHO' && <button className="btn primary" disabled={busy} onClick={() => {
            if (window.confirm('Publicar esta rifa e gerar todos os bilhetes?')) void action(
              () => api<Rifa>(`/rifa/${selected.id}/publicar`, token, { method: 'POST' }),
              'Rifa publicada: bilhetes gerados.', result => { setSelected(result); setChosen([]) })
          }}>Publicar rifa</button>}
          {selected.status === 'ATIVA' && selected.apuracao_status !== 'AGUARDANDO_CALENDARIO' && selected.apuracao_status !== 'AGUARDANDO_RESULTADO' && <button className="btn secondary" onClick={() => { setExtendDate(''); setExtendReason(''); setEditor('extend') }}>Prorrogar prazo</button>}
          {(selected.status === 'RASCUNHO' || selected.status === 'ATIVA') && <button className="btn secondary" disabled={busy || (Boolean(selected.primeira_venda_em) && !admin)} onClick={() => {
            if (window.confirm('Excluir logicamente esta rifa?')) void action(
              () => api<void>(`/rifa/${selected.id}`, token, { method: 'DELETE' }),
              'Rifa excluída.', () => { setSelected(null); setChosen([]) })
          }}><Trash2 size={16} /> Excluir</button>}
        </div>}
        {selected.status !== 'RASCUNHO' && <>
          {stats && <div className="rifa-stats">
            <div><strong>{stats.quantidade_total}</strong><small>Total</small></div>
            <div><strong>{stats.disponiveis}</strong><small>Disponíveis</small></div>
            <div><strong>{stats.reservados}</strong><small>Reservados</small></div>
            <div><strong>{stats.vendidos}</strong><small>Vendidos</small></div>
            <div><strong>{money(stats.arrecadacao_confirmada)}</strong><small>Vendas registradas</small></div>
          </div>}
          {stats?.prazo_vencido && <div className="alert error"><Clock size={18} /> Prazo comercial vencido: novas reservas e vendas bloqueadas. {selected.apuracao_status === 'AGUARDANDO_CALENDARIO' || selected.apuracao_status === 'AGUARDANDO_RESULTADO' ? 'A Rifa aguarda o processamento da extração; não prorrogue o prazo comercial.' : 'Consulte as regras de prorrogação.'}</div>}
          <div className="rifa-ticket-help"><h3>Selecione seus números</h3><p>Os números verdes estão disponíveis. Os amarelos estão reservados e os cinzas vendidos.</p></div>
          <div className="rifa-ticket-grid">
            {tickets?.data.map(ticket => <button key={ticket.numero} disabled={!canSell || (ticket.status !== 'DISPONIVEL' && !(manage && ticket.status === 'RESERVADO')) || busy} aria-pressed={chosen.includes(ticket.numero)}
              className={`rifa-ticket ${ticket.status.toLowerCase()} ${chosen.includes(ticket.numero) ? 'chosen' : ''}`}
              title={`Número ${ticket.numero}: ${ticket.status.toLowerCase()}`}
              onClick={() => toggle(ticket.numero)}>{String(ticket.numero).padStart(3, '0')}</button>)}
          </div>
          <div className="rifa-ticket-legend"><span>● Disponível</span><span>● Selecionado</span><span>● Reservado</span><span>● Vendido</span></div>
          <div className="table-footer"><span>{tickets?.total ?? 0} bilhetes · Página {Math.floor(ticketOffset / 100) + 1}</span><div className="pagination">
            <button disabled={!ticketOffset} onClick={() => setTicketOffset(Math.max(0, ticketOffset - 100))}><ChevronLeft size={18} /></button>
            <button disabled={ticketOffset + 100 >= (tickets?.total ?? 0)} onClick={() => setTicketOffset(ticketOffset + 100)}><ChevronRight size={18} /></button>
          </div></div>
          {reserveMessage && <div role="status" className="alert success"><CircleCheck size={18} />{reserveMessage}</div>}
          <div className="rifa-purchase-bar"><div><strong>{chosen.length} selecionado(s)</strong><p>{money(totalChosen)} no total</p></div>
            {!manage ? <button className="btn primary" disabled={!canSell || chosen.length === 0 || busy} onClick={doReserve}>Reservar bilhetes</button> :
            <div className="rifa-sale-form"><label>Buscar comprador cadastrado<input value={buyerSearch} onChange={e => { setBuyerSearch(e.target.value); setBuyerId('') }} placeholder="Nome ou e-mail (mín. 2 caracteres)" /></label>
              {buyers.length > 0 && <select value={buyerId} aria-label="Comprador para venda manual" onChange={e => setBuyerId(e.target.value)}><option value="">Selecione o comprador</option>{buyers.map(b => <option key={b.id} value={b.id}>{b.nome} · {b.email}</option>)}</select>}
              <button className="btn primary" disabled={!canSell || chosen.length === 0 || !buyerId || busy} onClick={doSell}>Confirmar recebimento e vender</button></div>}
          </div>
        </>}
        {selected.status === 'RASCUNHO' && <div className="rifa-empty"><Gift size={28} /><p>Publique a rifa para gerar automaticamente os bilhetes numerados.</p></div>}
      </section>}
      {editor && <div className="modal-backdrop"><section className="editor-modal rifa-modal" role="dialog" aria-modal="true">
        <div className="modal-head"><h2>{editor === 'new' ? 'Nova rifa' : editor === 'edit' ? 'Editar rifa' : 'Prorrogar prazo'}</h2><button className="close-button" onClick={() => setEditor(null)} aria-label="Fechar">×</button></div>
        {editor === 'extend' && selected ? <form onSubmit={e => {
          e.preventDefault()
          void action(
            () => api<Rifa>(`/rifa/${selected.id}/prorrogar`, token, { method: 'POST', body: JSON.stringify({ nova_data_encerramento: utc(extendDate), motivo: extendReason || null }) }),
            'Prazo prorrogado com auditoria.', result => { setSelected(result); setEditor(null) })
        }}><div className="form-grid"><label className="form-field">Nova data de encerramento<input required type="datetime-local" value={extendDate} onChange={e => setExtendDate(e.target.value)} /></label><label className="form-field">Motivo<input value={extendReason} onChange={e => setExtendReason(e.target.value)} /></label></div><div className="modal-footer"><button type="button" className="btn secondary" onClick={() => setEditor(null)}>Cancelar</button><button className="btn primary" disabled={busy}>Prorrogar</button></div></form> :
        <form onSubmit={save}><div className="form-grid">
          <label className="form-field">Título<input required minLength={2} maxLength={120} value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} /></label>
          {editor === 'new' && <>
            <label className="form-field">Extração programada
              <select value={form.id_extracao} required onChange={e => setForm({ ...form, id_extracao: e.target.value })}>
                <option value="">Selecione a data e modalidade</option>
                {extracoes.map(ex => <option key={ex.id} value={ex.id}>{ex.modalidade} · {showDate(ex.data_extracao)}</option>)}
              </select>
              <small className="field-help">As extrações são cadastradas previamente em Administração → Modelo de dados → Extrações.</small>
            </label>
            <label className="form-field">Quantidade de premiações
              <select value={form.quantidade_premiacoes} onChange={e => {
                const next = Number(e.target.value)
                setForm({ ...form, quantidade_premiacoes: e.target.value })
                setPremiacaoIds(prev => Array.from({ length: next }, (_, i) => prev[i] || ''))
              }}>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}</select>
            </label>
            {premiacaoIds.map((id, i) => <label key={i} className="form-field">{i+1}ª posição · Prêmio
              <select required value={id} onChange={e => {
                const next = [...premiacaoIds]; next[i] = e.target.value; setPremiacaoIds(next)
                if (i === 0) setForm({ ...form, id_premio: e.target.value })
              }}>
                <option value="">Selecione</option>
                {prizes.filter(p => p.status !== 'UTILIZADO' && (p.quantidade - (p.quantidade_reservada_rifas || 0) > 0)).map(p =>
                  <option key={p.id} value={p.id}>{p.titulo} · saldo {p.quantidade - (p.quantidade_reservada_rifas || 0)} · vendedor {p.id_vendedor}</option>)}
              </select>
            </label>)}

          </>}
          <label className="form-field">Quantidade de bilhetes
            {editor === 'new' ? <select value={form.quantidade_bilhetes} onChange={e => setForm({ ...form, quantidade_bilhetes: e.target.value })}>
              {[10,20,25,100,1000,10000].map(n => <option key={n} value={n}>{n.toLocaleString('pt-BR')}</option>)}
            </select> : <input type="number" required min={1} max={100000} disabled={selected?.status !== 'RASCUNHO'} value={form.quantidade_bilhetes} onChange={e => setForm({ ...form, quantidade_bilhetes: e.target.value })} />}
          </label>
          <label className="form-field">Valor por bilhete (R$)<input type="number" step=".01" min=".01" required disabled={!canChangePrice && editor === 'edit'} value={form.valor_bilhete} onChange={e => setForm({ ...form, valor_bilhete: e.target.value })} /></label>
          <label className="form-field">Data de encerramento<input type="datetime-local" required disabled={editor === 'edit' && selected?.status !== 'RASCUNHO'} value={form.data_encerramento} onChange={e => setForm({ ...form, data_encerramento: e.target.value })} /></label>
          <label className="form-field">Reserva (minutos)<input type="number" min="1" max="1440" required disabled={editor === 'edit' && selected?.status !== 'RASCUNHO'} value={form.reserva_minutos} onChange={e => setForm({ ...form, reserva_minutos: e.target.value })} /></label>
          <label className="form-field wide">Descrição<textarea rows={3} value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} /></label>
        </div><div className="modal-footer"><button className="btn secondary" type="button" onClick={() => setEditor(null)}>Cancelar</button><button className="btn primary" disabled={busy}>Salvar rifa</button></div></form>}
      </section></div>}
    </div>
  </>
}
