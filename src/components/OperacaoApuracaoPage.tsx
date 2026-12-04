import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { api, type Page } from '../api/client'
import { CalendarClock, CircleAlert, CircleCheck, RefreshCcw, ShieldCheck, Trophy } from 'lucide-react'

type Rifa = {
  id: string; codigo: string; titulo: string; status: string
  quantidade_bilhetes: number; id_extracao: string | null
  apuracao_status: string | null; data_encerramento: string | null
}
type Extracao = { id: string; modalidade: string; data_extracao: string; status: string }
type Linha = { posicao: number; milhar: string; grupo: number | null }
type Resultado = { id: string; id_extracao: string | null; modalidade: string; origem: string; estado: string; linhas: Linha[] }
type Indicadores = { vendidos: number; disponiveis: number; reservados: number; quantidade_total: number; prazo_vencido: boolean }
type Simulacao = { id: string; status: string; posicoes: Array<{ posicao: number; milhar: string; numero_bilhete: number; id_comprador: string }> }
type Corte = { avaliadas: number; elegiveis: number; reprogramadas: number; aguardando_calendario: number }

const parse = (value: string) => new Date(value.endsWith('Z') ? value : value + 'Z')
const fmt = (value: string | null) => value ? parse(value).toLocaleString('pt-BR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo',
}) : 'Não definida'
const errorText = (e: unknown) => e instanceof Error ? e.message : 'Falha na operação.'
const blank = (): Linha[] => Array.from({ length: 5 }, (_, n) => ({ posicao: n + 1, milhar: '', grupo: null }))

export default function OperacaoApuracaoPage({ token }: { token: string }) {
  const [rifas, setRifas] = useState<Rifa[]>([])
  const [extracoes, setExtracoes] = useState<Extracao[]>([])
  const [resultados, setResultados] = useState<Resultado[]>([])
  const [rifaId, setRifaId] = useState('')
  const [indicadores, setIndicadores] = useState<Indicadores | null>(null)
  const [simulacao, setSimulacao] = useState<Simulacao | null>(null)
  const [linhas, setLinhas] = useState<Linha[]>(blank)
  const [newData, setNewData] = useState('')
  const [novaModalidade, setNovaModalidade] = useState('PT')
  const [extracaoVinculoId, setExtracaoVinculoId] = useState('')
  const [novoPrazo, setNovoPrazo] = useState('')
  const [motivo, setMotivo] = useState('Nova extração após corte com bilhetes pendentes')
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null)
  const rifa = rifas.find(r => r.id === rifaId)
  const extracao = extracoes.find(e => e.id === rifa?.id_extracao)
  const resultado = resultados.find(x => x.id_extracao === rifa?.id_extracao)
  const isPendingCalendar = rifa?.apuracao_status === 'AGUARDANDO_CALENDARIO'
  const isAwaiting = rifa?.apuracao_status === 'AGUARDANDO_RESULTADO'
  const isPendingCut = rifa?.apuracao_status === 'AGUARDANDO_CORTE'
  const cutoffPassed = extracao ? parse(extracao.data_extracao).getTime() <= Date.now() : false
  const canExtend = !!rifa && rifa.status === 'ATIVA' && isPendingCut &&
    extracao && !cutoffPassed
  // O proximo sorteio e definido pelo horario programado, nao pela modalidade.
  // Ex.: PT → PTV → PTN → COR, quando esses horarios estiverem cadastrados.
  const availableNext = extracoes.filter(e => e.status === 'PROGRAMADA' &&
    parse(e.data_extracao).getTime() > Date.now() &&
    (!extracao || parse(e.data_extracao).getTime() > parse(extracao.data_extracao).getTime()))
    .sort((a, b) => parse(a.data_extracao).getTime() - parse(b.data_extracao).getTime() || a.id.localeCompare(b.id))
  const proximaElegivel = availableNext[0]
  const cadastroDuplicado = !!newData && extracoes.some(e => e.modalidade === novaModalidade && parse(e.data_extracao).getTime() === new Date(newData).getTime())
  const listaCronologica = extracoes.filter(e =>
    !extracao || parse(e.data_extracao).getTime() >= parse(extracao.data_extracao).getTime()
  ).sort((a, b) => parse(a.data_extracao).getTime() - parse(b.data_extracao).getTime() || a.id.localeCompare(b.id))

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([
      api<Page<Rifa>>('/rifa/page?offset=0&limit=100', token),
      api<Extracao[]>('/extracao/admin', token),
      api<Resultado[]>('/resultado-manual/', token),
    ]).then(([rs, es, re]) => {
      if (!alive) return
      setRifas(rs.data); setExtracoes(es); setResultados(re)
    }).catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [token, revision])

  useEffect(() => {
    if (!rifaId) { setIndicadores(null); setSimulacao(null); return }
    let alive = true
    Promise.all([
      api<Indicadores>(`/rifa/${encodeURIComponent(rifaId)}/indicadores`, token),
      api<Simulacao | null>(`/resultado/rifa/${encodeURIComponent(rifaId)}/simulacao`, token),
    ]).then(([ind, sim]) => { if (alive) { setIndicadores(ind); setSimulacao(sim) } })
      .catch(e => { if (alive) setNotice({ error: true, text: errorText(e) }) })
    return () => { alive = false }
  }, [rifaId, token, revision])

  useEffect(() => {
    if (extracao) {
      const proximaOrdem = ['PPT', 'PTM', 'PT', 'PTV', 'PTN', 'COR']
      const atual = proximaOrdem.indexOf(extracao.modalidade)
      setNovaModalidade(proximaElegivel?.modalidade || proximaOrdem[(atual + 1) % proximaOrdem.length] || extracao.modalidade)
    }
    setExtracaoVinculoId('')
  }, [extracao?.id, rifaId])

  useEffect(() => {
    if (!resultado) { setLinhas(blank()); return }
    setLinhas(Array.from({ length: 5 }, (_, n) => {
      const found = resultado.linhas.find(x => x.posicao === n + 1)
      return { posicao: n + 1, milhar: found?.milhar || '', grupo: found?.grupo ?? null }
    }))
  }, [resultado?.id, rifaId])

  const run = async (task: () => Promise<unknown>, success: string) => {
    setBusy(true); setNotice(null)
    try {
      await task()
      setNotice({ error: false, text: success })
      setRevision(v => v + 1)
    } catch (e) { setNotice({ error: true, text: errorText(e) }) }
    finally { setBusy(false) }
  }

  async function criarExtracao(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (cadastroDuplicado) {
      setNotice({ error: true, text: 'Esta extração já está cadastrada. Não cadastre novamente: selecione-a no campo Vincular Rifa à próxima extração, se estiver disponível.' }); return
    }
    if (!newData || new Date(newData).getTime() <= Date.now()) {
      setNotice({ error: true, text: 'Informe uma data e horário futuros para a nova extração.' }); return
    }
    await run(() => api('/extracao/', token, { method: 'POST',
      body: JSON.stringify({ modalidade: novaModalidade, data_extracao: new Date(newData).toISOString(), timezone: 'America/Sao_Paulo' }),
    }), 'Extração cadastrada. Selecione a Rifa pendente e escolha a nova extração na seção Vincular Rifa à extração.')
    setNewData('')
  }

  const vincularExtracao = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!rifa || !isPendingCalendar || !proximaElegivel || extracaoVinculoId !== proximaElegivel.id) {
      setNotice({ error: true, text: 'Selecione o próximo sorteio futuro programado, independentemente da modalidade.' })
      return
    }
    const label = `${proximaElegivel.modalidade} · ${fmt(proximaElegivel.data_extracao)}`
    if (!window.confirm(`Vincular a Rifa ${rifa.codigo} à extração ${label}? O prazo de vendas NÃO será prorrogado automaticamente.`)) return
    await run(() => api(`/resultado/rifa/${encodeURIComponent(rifa.id)}/vincular-extracao`, token, {
      method: 'POST', body: JSON.stringify({ id_extracao: extracaoVinculoId }),
    }), `Rifa vinculada à extração ${label}. Agora prorrogue explicitamente o prazo comercial para permitir novas vendas.`)
    setExtracaoVinculoId('')
  }

  const executarCortes = async () => {
    setBusy(true); setNotice(null)
    try {
      const result = await api<Corte>('/resultado/processar-cortes', token, { method: 'POST' })
      setNotice({ error: false, text: `Cortes: ${result.avaliadas} avaliadas, ${result.elegiveis} elegíveis, ${result.reprogramadas} reprogramadas, ${result.aguardando_calendario} aguardando calendário.` })
      setRevision(v => v + 1)
    } catch (e) { setNotice({ error: true, text: errorText(e) }) }
    finally { setBusy(false) }
  }

  async function prorrogar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!rifa || !novoPrazo || !motivo.trim()) return
    const date = new Date(novoPrazo)
    if (date.getTime() <= Date.now() || (extracao && date.getTime() > parse(extracao.data_extracao).getTime())) {
      setNotice({ error: true, text: 'O novo prazo precisa ser futuro e não pode ultrapassar a extração.' }); return
    }
    await run(() => api(`/rifa/${encodeURIComponent(rifa.id)}/prorrogar`, token, {
      method: 'POST', body: JSON.stringify({ nova_data_encerramento: date.toISOString(), motivo }),
    }), 'Prazo comercial prorrogado. O Vendedor poderá concluir as vendas antes do novo corte.')
  }

  async function registrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!extracao || !linhas.every(l => /^[0-9]{4}$/.test(l.milhar))) {
      setNotice({ error: true, text: 'Informe as cinco milhares com quatro dígitos.' }); return
    }
    await run(() => api('/resultado-manual/', token, {
      method: 'POST',
      body: JSON.stringify({ id_extracao: extracao.id, linhas }),
    }), 'Resultado manual de TESTE salvo e vinculado a esta extração. A apuração é uma etapa separada.')
  }

  async function simular() {
    if (!rifa || !resultado) return
    if (!window.confirm('Executar apuração SIMULADA para esta Rifa? Não publica vencedores oficiais nem libera prêmios.')) return
    await run(() => api(`/resultado/rifa/${encodeURIComponent(rifa.id)}/simular`, token, {
      method: 'POST', body: JSON.stringify({
        milhares: Array.from({ length: 5 }, (_, n) => resultado.linhas.find(l => l.posicao === n + 1)?.milhar || ''),
      }),
    }), 'Apuração de TESTE executada. Consulte as posições contempladas abaixo.')
  }

  const instruction = useMemo(() => {
    if (!rifa) return 'Selecione uma Rifa para acompanhar a operação.'
    if (isPendingCalendar) return 'A Rifa deve seguir ao próximo sorteio programado, independentemente da modalidade. Selecione-o em Vincular Rifa à extração. O prazo comercial NÃO será estendido automaticamente.'
    if (isPendingCut && !cutoffPassed) return 'Extração futura vinculada. Se houver bilhetes pendentes e o encerramento comercial venceu, prorrogue o prazo antes de vender. Após o corte, processe os cortes.'
    if (isPendingCut) return 'O horário de corte já passou. Execute Processar cortes para verificar a elegibilidade.'
    if (isAwaiting && !resultado) return 'Rifa elegível. Cadastre as milhares da extração pelo formulário desta tela e, depois, simule a apuração.'
    if (isAwaiting) return 'Resultado manual de TESTE vinculado. Execute Simular apuração para calcular os bilhetes contemplados.'
    return 'Esta Rifa ainda não está pronta para apuração.'
  }, [rifa, isPendingCalendar, isPendingCut, isAwaiting, cutoffPassed, resultado])

  return <>
    <div className="page-hero compact"><div>
      <span className="eyebrow light">ADMINISTRAÇÃO / RESULTADO E SORTEIO</span>
      <h1>Central de apuração</h1>
      <p>Calendário, reprogramação, resultado manual e apuração de teste em um só lugar.</p>
    </div><span className="hero-outline-icon"><Trophy size={32}/></span></div>
    <div className="work-content">
      <div className="content-bar"><div><span className="eyebrow">OPERAÇÃO ADMINISTRATIVA</span><h2>Processamento de Rifas</h2></div>
        <div className="content-actions">
          <button className="btn secondary" disabled={busy || loading} onClick={() => setRevision(v => v + 1)}><RefreshCcw size={16}/> Atualizar</button>
          <button className="btn primary" disabled={busy || loading} onClick={() => void executarCortes()}><CalendarClock size={16}/> Processar cortes</button>
        </div>
      </div>
      {notice && <div role="alert" className={`alert ${notice.error ? 'error' : 'success'}`}>{notice.error ? <CircleAlert size={18}/> : <CircleCheck size={18}/>}<span>{notice.text}</span></div>}
      <section className="data-card" style={{ padding: 22 }}>
        <label className="form-field" style={{ maxWidth: 700 }}>Selecione a Rifa
          <select value={rifaId} onChange={e => { setRifaId(e.target.value); setNotice(null) }}>
            <option value="">Selecione uma Rifa</option>
            {rifas.map(r => <option key={r.id} value={r.id}>{r.codigo} · {r.titulo} · {r.status} · {r.apuracao_status || 'RASCUNHO'}</option>)}
          </select>
        </label>
        {rifa && <>
          <div className="rifa-stats" style={{ marginTop: 16 }}>
            <div><strong>{indicadores?.quantidade_total ?? rifa.quantidade_bilhetes}</strong><small>Total</small></div>
            <div><strong>{indicadores?.vendidos ?? '—'}</strong><small>Vendidos</small></div>
            <div><strong>{indicadores?.disponiveis ?? '—'}</strong><small>Disponíveis</small></div>
            <div><strong>{rifa.status}</strong><small>Comercial</small></div>
          </div>
          <p><strong>Estado da apuração:</strong> {rifa.apuracao_status || 'Não iniciado'}</p>
          <p><strong>Referência:</strong> {extracao ? `${extracao.modalidade} · ${fmt(extracao.data_extracao)} (Brasília)` : 'Não disponível'}</p>
          <p className="rifa-test-result-warning">{instruction}</p>
        </>}
      </section>

      <section className="data-card" style={{ padding: 22 }}>
        <h3>1. Cadastrar próxima extração</h3>
        <p className="muted">Cadastre um horário somente se ainda não existir. A Rifa pode seguir entre PPT, PTM, PT, PTV, PTN e COR pela ordem cronológica dos sorteios cadastrados. O vínculo é realizado abaixo.</p>
        <p className="muted"><strong>Referência de divulgação (aproximada):</strong> PPT 9h20–9h30 · PTM 11h20–11h30 · PT 14h20–14h30 · PTV 16h20–16h30 · PTN 18h20–18h30 (sábado pode ser mais tarde ou não ocorrer) · Coruja 21h30. A data/hora cadastrada para a extração, não esses horários indicativos, define o corte.</p>
        <form onSubmit={e => void criarExtracao(e)} className="form-grid">
          <label className="form-field">Modalidade
            <select value={novaModalidade} onChange={e => setNovaModalidade(e.target.value)}>
              {['PPT', 'PTM', 'PT', 'PTV', 'PTN', 'COR'].map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="form-field">Próxima data e hora (Brasília)
            <input type="datetime-local" required value={newData} onChange={e => setNewData(e.target.value)}/>
          </label>
          {cadastroDuplicado && <p className="form-field wide rifa-test-result-warning" role="status">Esta modalidade e horário já estão cadastrados. Utilize a extração existente; o cadastro duplicado foi bloqueado.</p>}
          <div className="form-field wide"><button className="btn secondary" type="submit" disabled={busy || !newData || cadastroDuplicado}>Cadastrar próxima extração</button></div>
        </form>
        {rifa && isPendingCalendar && <div className="rifa-test-result-picker" style={{ maxWidth: 720, marginTop: 18 }}>
          <h3>Vincular Rifa à próxima extração</h3>
          <p><strong>Rifa:</strong> {rifa.codigo} · {rifa.titulo}</p>
          <p><strong>Extração anterior:</strong> {extracao ? `${extracao.modalidade} · ${fmt(extracao.data_extracao)}` : 'Não encontrada'}</p>
          <form onSubmit={e => void vincularExtracao(e)} className="form-grid">
            <label className="form-field wide">Próximo sorteio programado (qualquer modalidade)
              <select required value={extracaoVinculoId} onChange={e => setExtracaoVinculoId(e.target.value)}
                disabled={busy || !proximaElegivel}>
                <option value="">Selecione a próxima extração</option>
                {proximaElegivel && <option value={proximaElegivel.id}>
                  {proximaElegivel.modalidade} · {fmt(proximaElegivel.data_extracao)} · {proximaElegivel.id.slice(0, 8)}
                </option>}
              </select>
            </label>
            <div className="form-field wide">
              <button className="btn primary" type="submit"
                disabled={busy || !proximaElegivel || extracaoVinculoId !== proximaElegivel.id}>
                Vincular Rifa à extração
              </button>
            </div>
          </form>
          <p className="rifa-test-result-warning">
            {proximaElegivel
              ? 'A seleção segue o próximo sorteio cronológico, independentemente de modalidade. A vinculação será registrada no histórico e NÃO altera o prazo de encerramento comercial.'
              : 'Não há sorteio futuro PROGRAMADO depois da referência anterior. Confira o calendário existente e cadastre o próximo sorteio se necessário.'}
          </p>
          <div style={{ marginTop: 12 }}>
            <strong>Calendário de sorteios (todas as modalidades)</strong>
            {listaCronologica.length === 0 && <p className="muted">Nenhum sorteio cadastrado após a referência anterior.</p>}
            {listaCronologica.map(item => {
              const time = parse(item.data_extracao).getTime()
              const anterior = extracao ? parse(extracao.data_extracao).getTime() : 0
              const motivo = item.id === extracao?.id ? 'Referência atual/anterior'
                : item.status !== 'PROGRAMADA' ? `Indisponível: ${item.status}`
                : time <= Date.now() ? 'Indisponível: horário já passou'
                : time <= anterior ? 'Indisponível: não posterior à última extração'
                : item.id === proximaElegivel?.id ? 'Próximo sorteio disponível para vincular'
                : 'Sorteio posterior; é necessário seguir a ordem cronológica'
              return <p key={item.id} className="muted">
                {item.modalidade} · {fmt(item.data_extracao)} — {motivo}
              </p>
            })}
          </div>
        </div>}
      </section>

      {rifa && <section className="data-card" style={{ padding: 22 }}>
        <h3>2. Prazo comercial e elegibilidade</h3>
        <p>Para participar do sorteio, todos os {rifa.quantidade_bilhetes} bilhetes precisam estar vendidos e confirmados antes da extração.</p>
        {canExtend && <form onSubmit={e => void prorrogar(e)} className="form-grid">
          <label className="form-field">Novo encerramento comercial
            <input type="datetime-local" required value={novoPrazo} onChange={e => setNovoPrazo(e.target.value)}/>
          </label>
          <label className="form-field">Justificativa
            <input required value={motivo} onChange={e => setMotivo(e.target.value)}/>
          </label>
          <div className="form-field wide"><button className="btn secondary" type="submit" disabled={busy || !novoPrazo}>Prorrogar vendas</button></div>
        </form>}
        {!canExtend && <p className="muted">{isPendingCalendar ? 'Cadastre e vincule a próxima extração acima antes de alterar o encerramento comercial.' : 'Prorrogação não disponível neste estado.'}</p>}
      </section>}

      {rifa && <section className="data-card" style={{ padding: 22 }}>
        <h3>3. Resultado manual da extração</h3>
        <p className="muted">Somente após o horário programado. Esse resultado é de TESTE e não substitui validação por duas fontes independentes.</p>
        {resultado ? <p><CircleCheck size={16}/> Resultado de TESTE vinculado: {resultado.modalidade}, {resultado.linhas.slice(0, 5).map(l => l.milhar).join(' · ')}</p>
          : <form onSubmit={e => void registrar(e)} className="form-grid">
            {linhas.map((linha, i) => <label className="form-field" key={linha.posicao} style={{ maxWidth: 150 }}>{linha.posicao}ª milhar
              <input type="text" required inputMode="numeric" maxLength={4} placeholder="0000"
                value={linha.milhar} onChange={e => setLinhas(xs => xs.map((x, j) => j === i ? { ...x, milhar: e.target.value.replace(/\D/g, '').slice(0, 4) } : x))}/>
            </label>)}
            <div className="form-field wide"><button className="btn secondary" type="submit" disabled={busy || !extracao || !cutoffPassed}>Salvar resultado manual de TESTE</button></div>
          </form>}
      </section>}

      {rifa && <section className="data-card" style={{ padding: 22 }}>
        <h3>4. Executar apuração</h3>
        <p className="muted">A apuração simulada calcula os bilhetes contemplados. Não transforma os vencedores em oficiais e não libera prêmios.</p>
        {simulacao ? <div>
          <strong>Simulação gravada</strong>
          {simulacao.posicoes.map(p => <p key={p.posicao}>{p.posicao}ª posição · {p.milhar} → bilhete {p.numero_bilhete} · comprador {p.id_comprador}</p>)}
        </div> : <button className="btn primary" type="button" disabled={busy || !isAwaiting || !resultado}
          title={!isAwaiting ? 'A Rifa precisa estar em AGUARDANDO_RESULTADO' : !resultado ? 'Cadastre o resultado da extração primeiro' : ''}
          onClick={() => void simular()}><ShieldCheck size={16}/> Simular apuração</button>}
        {!isAwaiting && <p className="rifa-test-result-warning">Apuração bloqueada: a Rifa precisa estar elegível no horário de corte. Com bilhetes pendentes, reprogramar não equivale a apurar.</p>}
      </section>}
    </div>
  </>
}
