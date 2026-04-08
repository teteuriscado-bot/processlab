import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import { dataService } from '../lib/dataService'

const NAV = [
  { path: '/', label: 'Dashboard', glyph: '01' },
  { path: '/operacao', label: 'Operacao', glyph: '02' },
  { path: '/processos', label: 'Processos', glyph: '03' },
  { path: '/entrevistas', label: 'Escuta ativa', glyph: '04' },
  { path: '/priorizacao', label: 'Priorizacao', glyph: '05' },
  { path: '/roadmap', label: 'Roadmap', glyph: '06' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { mode, setUser, user } = useAuth()

  async function logout() {
    await dataService.signOut()
    if (mode === 'server' || mode === 'cloud') {
      setUser(null)
      navigate('/login')
      return
    }
    window.location.reload()
  }

  const email = user?.email || 'piloto@processlab.local'
  const modeLabel = mode === 'server' ? 'Servidor local seguro' : mode === 'cloud' ? 'Ambiente cloud' : 'Modo piloto local'

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="eyebrow">ProcessLab</div>
        <h1>Otimizacao de processos</h1>
        <p>Piloto de inovacao com base em diagnostico, voz do cliente e priorizacao ponderada.</p>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(item => (
          <button
            key={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <span className="nav-glyph">{item.glyph}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="profile-chip">
          <div className="profile-avatar">{email.slice(0, 2).toUpperCase()}</div>
          <div>
            <strong>{modeLabel}</strong>
            <span>{email}</span>
          </div>
        </div>
        <button className="btn btn-ghost w-full" onClick={logout}>{mode === 'pilot' ? 'Recarregar piloto' : 'Sair'}</button>
      </div>
    </aside>
  )
}
