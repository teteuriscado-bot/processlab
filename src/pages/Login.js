import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import { dataService } from '../lib/dataService'
import { hasSupabaseConfig } from '../lib/config'

export default function Login() {
  const navigate = useNavigate()
  const { setMode, setSetupRequired, setUser, setupRequired } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [mode, setPageMode] = useState(hasSupabaseConfig ? 'login' : 'setup')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    async function syncState() {
      const session = await dataService.getSession()
      setMode(session.mode || dataService.mode)
      setSetupRequired(Boolean(session.setupRequired))
      if (session.mode === 'server') {
        setPageMode(session.setupRequired ? 'setup' : 'login')
      }
    }

    syncState()
  }, [setMode, setSetupRequired])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (mode === 'setup' && password !== confirmPassword) {
      setError('As senhas precisam ser iguais.')
      return
    }

    setLoading(true)
    const response = mode === 'signup' || mode === 'setup'
      ? await dataService.signUp(email, password)
      : await dataService.signIn(email, password)
    setLoading(false)

    if (response.error) {
      setError(response.error.message || 'Nao foi possivel autenticar.')
      return
    }

    if (hasSupabaseConfig && mode === 'signup') {
      setSent(true)
      return
    }

    setUser(response.data?.user || null)
    setSetupRequired(false)
    navigate('/')
  }

  if (!hasSupabaseConfig && mode !== 'setup' && setupRequired === false && dataService.mode === 'pilot') {
    return (
      <div className="login-shell">
        <div className="login-card">
          <div className="eyebrow">Modo piloto local</div>
          <h1>ProcessLab</h1>
          <p>Sem servidor local ou Supabase configurados, o app entra direto em modo local com persistencia no navegador.</p>
          <a className="btn btn-primary" href="/">Entrar no piloto</a>
        </div>
      </div>
    )
  }

  const serverMode = !hasSupabaseConfig && dataService.mode === 'server'
  const pageTitle = mode === 'setup'
    ? 'Crie a senha do administrador'
    : mode === 'signup'
      ? 'Crie seu acesso'
      : 'Acesse o ProcessLab'

  const pageDescription = mode === 'setup'
    ? 'Esse modo dispensa Supabase: seus dados ficam num arquivo local com login protegido por senha.'
    : serverMode
      ? 'Digite a senha do ambiente local seguro.'
      : mode === 'signup'
        ? 'Crie sua conta para entrar no workspace.'
        : 'Entre para continuar no workspace.'

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="eyebrow">{serverMode || mode === 'setup' ? 'Servidor local seguro' : 'Ambiente cloud'}</div>
        <h1>{pageTitle}</h1>
        <p>{pageDescription}</p>

        {sent ? (
          <div className="callout callout-info">
            <strong>Confirme seu e-mail.</strong>
            <p>Foi enviado um link de verificacao para {email}. Depois disso, volte para fazer login.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {!serverMode && mode !== 'setup' && (
              <div className="form-group">
                <label className="label">E-mail</label>
                <input className="input" type="email" value={email} onChange={event => setEmail(event.target.value)} required />
              </div>
            )}

            <div className="form-group">
              <label className="label">Senha</label>
              <input className="input" type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={8} required />
            </div>

            {mode === 'setup' && (
              <div className="form-group">
                <label className="label">Confirmar senha</label>
                <input className="input" type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} minLength={8} required />
              </div>
            )}

            {error && <div className="callout callout-danger"><strong>Falha.</strong><p>{error}</p></div>}

            <button className="btn btn-primary w-full" type="submit" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 18, height: 18 }} /> : mode === 'setup' ? 'Criar senha e entrar' : mode === 'signup' ? 'Criar conta' : 'Entrar'}
            </button>

            {hasSupabaseConfig && mode !== 'setup' && (
              <button type="button" className="btn btn-ghost w-full" onClick={() => setPageMode(current => current === 'login' ? 'signup' : 'login')}>
                {mode === 'login' ? 'Criar acesso' : 'Voltar para login'}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
