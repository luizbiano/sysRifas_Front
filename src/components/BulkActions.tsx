import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { bulkApi } from '../api/client'

type Entity = 'extracao' | 'resultado' | 'rifa'

export default function BulkActions({ entity, token, onImported }: {
  entity: Entity; token: string; onImported: () => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  async function download() {
    setBusy(true); setMessage(null)
    try { await bulkApi.downloadTemplate(entity, token) }
    catch (e) { setMessage({ error: true, text: e instanceof Error ? e.message : 'Falha no download' }) }
    finally { setBusy(false) }
  }

  async function upload(file?: File) {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setMessage({ error: true, text: 'Selecione uma planilha .xlsx conforme o template.' })
      return
    }
    if (!window.confirm(`Confirmar carga massiva de ${entity}? Registros válidos serão INCLUÍDOS; uma linha inválida cancela o arquivo inteiro.`)) return
    setBusy(true); setMessage(null)
    try {
      const result = await bulkApi.upload(entity, token, file)
      setMessage({ error: false, text: `Carga concluída: ${result.inseridos} registro(s) incluído(s).` })
      onImported()
    } catch (e) {
      setMessage({ error: true, text: e instanceof Error ? e.message : 'Falha na carga massiva' })
    } finally { setBusy(false) }
  }

  return <>
    <button className="btn secondary" type="button" disabled={busy}
      onClick={() => void download()}><Download size={16} /> Baixar template</button>
    <input hidden ref={fileInput} type="file" accept=".xlsx" aria-label="Selecionar planilha de carga massiva"
      onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void upload(file) }} />
    <button className="btn secondary" type="button" disabled={busy}
      onClick={() => fileInput.current?.click()}><Upload size={16} /> Carga massiva</button>
    {message && <div role="status" className={`alert ${message.error ? 'error' : 'success'}`}
      style={{ flexBasis: '100%' }}>{message.text}</div>}
  </>
}
