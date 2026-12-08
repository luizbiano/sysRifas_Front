import { useState } from 'react'
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Ticket } from 'lucide-react'
import { api } from '../api/client'

type Registration = {
  nome: string
  dt_nascimento: string
  email: string
  telefone: string
}

export default function BuyerRegistration({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<Registration>({
    nome: '', dt_nascimento: '', email: '', telefone: ''
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [completed, setCompleted] = useState(false)
  const change = (field: keyof Registration, value: string) => {
    setError('')
    setData(previous => ({ ...previous, [field]: value }))
  }

  async function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api<{ message: string }>('/usuario/register-email', null, {
        method: 'POST',
        body: JSON.stringify({
          nome: data.nome.trim(),
          dt_nascimento: data.dt_nascimento,
          email: data.email.trim().toLowerCase(),
          telefone: data.telefone.trim(),
        }),
      })
      setCompleted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível realizar o cadastro.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="login-page">
    <div className="brand-strip" />
    <div className="login-art">
      <div className="login-art-inner">
        <span className="eyebrow light">CADASTRO DE COMPRADORES</span>
        <div className="big-mark"><Ticket size={46} strokeWidth={1.5} /></div>
        <h1>Participe das rifas com seu próprio acesso.</h1>
        <p>Crie sua conta e receba uma senha temporária no e-mail para começar.</p>
        <div className="art-bottom">sysRifas <span>•</span> Cadastro seguro</div>
      </div>
    </div>
    <div className="login-form-area buyer-register-area">
      <div className="login-box buyer-register-box">
        <button type="button" className="buyer-back" onClick={onBack}><ArrowLeft size={17}/> Voltar para entrar</button>
        <div className="brand-inline"><span className="brand-icon"><Ticket size={21}/></span><span>sys<span className="brand-accent">Rifas</span></span></div>
        {completed ? <>
          <CircleCheck className="buyer-success-icon" size={38} />
          <h2>Cadastro realizado!</h2>
          <p className="muted" role="status">Enviamos a solicitação de e-mail com a senha temporária para <strong>{data.email}</strong>. Confira também a pasta de spam.</p>
          <p className="muted">Ao entrar pela primeira vez, você precisará criar uma senha definitiva.</p>
          <button className="btn primary full" type="button" onClick={onBack}>Ir para o login <ArrowRight size={17}/></button>
        </> : <>
          <span className="eyebrow">CRIE SUA CONTA</span>
          <h2>Cadastre-se como comprador</h2>
          <p className="muted">Preencha os dados abaixo. A senha será gerada automaticamente e enviada ao seu e-mail.</p>
          <form className="form-stack" onSubmit={register}>
            <label>Nome completo <input required autoComplete="name" minLength={2} maxLength={100} value={data.nome} onChange={e => change('nome', e.target.value)} placeholder="Seu nome completo" /></label>
            <label>Data de nascimento <input required type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} value={data.dt_nascimento} onChange={e => change('dt_nascimento', e.target.value)} /></label>
            <label>E-mail <input required type="email" autoComplete="email" value={data.email} onChange={e => change('email', e.target.value)} placeholder="voce@exemplo.com" /></label>
            <label>Telefone <input required type="tel" autoComplete="tel" minLength={8} maxLength={20} value={data.telefone} onChange={e => change('telefone', e.target.value)} placeholder="(11) 99999-9999" /></label>
            {error && <p role="alert" className="alert error"><CircleAlert size={17}/>{error}</p>}
            <button type="submit" className="btn primary full" disabled={busy}>
              {busy ? 'Cadastrando e enviando e-mail…' : 'Cadastrar e receber minha senha'} <ArrowRight size={17}/>
            </button>
          </form>
          <p className="login-foot">Cadastro exclusivo para compradores · troca de senha obrigatória no primeiro acesso</p>
        </>}
      </div>
    </div>
  </div>
}
