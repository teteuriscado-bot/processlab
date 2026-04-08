import React, { createContext, useContext, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'

import Sidebar from './components/Sidebar'
import ToastContainer from './components/Toast'
import Dashboard from './pages/Dashboard'
import Entrevistas from './pages/Entrevistas'
import Login from './pages/Login'
import Operacao from './pages/Operacao'
import Priorizacao from './pages/Priorizacao'
import Processos from './pages/Processos'
import Roadmap from './pages/Roadmap'
import { dataService } from './lib/dataService'

export const AuthContext = createContext(null)
export const ToastContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

export function useToast() {
  return useContext(ToastContext)
}

function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="page-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/operacao" element={<Operacao />} />
          <Route path="/processos" element={<Processos />} />
          <Route path="/relatorios" element={<Navigate to="/processos" replace />} />
          <Route path="/entrevistas" element={<Entrevistas />} />
          <Route path="/priorizacao" element={<Priorizacao />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function AppContent() {
  const [user, setUser] = useState(null)
  const [mode, setMode] = useState('pilot')
  const [setupRequired, setSetupRequired] = useState(false)
  const [loading, setLoading] = useState(true)
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      const session = await dataService.getSession()
      if (!isMounted) return
      setUser(session.user ?? null)
      setMode(session.mode || dataService.mode)
      setSetupRequired(Boolean(session.setupRequired))
      setLoading(false)
    }

    bootstrap()

    const subscription = dataService.onAuthStateChange(session => {
      if (!isMounted) return
      setUser(session?.user ?? null)
      setMode(session?.mode || dataService.mode)
    })

    return () => {
      isMounted = false
      subscription?.unsubscribe?.()
    }
  }, [])

  const addToast = (message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts(current => [...current, { id, message, type }])
    window.setTimeout(() => {
      setToasts(current => current.filter(toast => toast.id !== id))
    }, 3500)
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" style={{ width: 32, height: 32 }} />
        <span>Carregando workspace do piloto...</span>
      </div>
    )
  }

  const requiresLogin = mode === 'cloud' || mode === 'server'

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        mode,
        setMode,
        setupRequired,
        setSetupRequired,
      }}
    >
      <ToastContext.Provider value={addToast}>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={requiresLogin ? (!user ? <Login /> : <Navigate to="/" replace />) : <Navigate to="/" replace />}
            />
            <Route
              path="/*"
              element={user || !requiresLogin ? <AppLayout /> : <Navigate to="/login" replace />}
            />
          </Routes>
        </BrowserRouter>
        <ToastContainer toasts={toasts} />
      </ToastContext.Provider>
    </AuthContext.Provider>
  )
}

export default function App() {
  return <AppContent />
}
