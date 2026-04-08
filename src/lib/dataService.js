import { DEMO_USER, hasSupabaseConfig } from './config'
import { supabase } from './supabase'

const TABLE_ALIASES = {
  relatorios: 'processos',
  processos: 'processos',
  entrevistas: 'entrevistas',
  problemas: 'problemas',
  iniciativas: 'iniciativas',
}

const STORAGE_KEYS = {
  session: 'processlab.session',
  processos: 'processlab.processos',
  entrevistas: 'processlab.entrevistas',
  problemas: 'processlab.problemas',
  iniciativas: 'processlab.iniciativas',
  colaboradores: 'processlab.colaboradores',
  lideres: 'processlab.lideres',
  unidades: 'processlab.unidades',
  jobs: 'processlab.jobs',
  movimentacoes: 'processlab.movimentacoes',
}

const LEGACY_STORAGE_KEYS = {
  processos: 'processlab.relatorios',
}

const SEED_DATA = {
  processos: [
    {
      id: 'proc-1',
      user_id: DEMO_USER.id,
      nome: 'Processo semanal de acompanhamento operacional',
      descricao: 'Consolidacao manual de KPIs para supervisao e gerencia.',
      frequencia: 'Semanal',
      responsavel: 'Analista de processos',
      destinatarios: 'Gerencia operacional',
      ferramentas: 'Excel, ERP, Power BI',
      tempo_producao_horas: 6,
      fonte_dados: 'ERP e planilhas locais',
      classificacao: 'NNVA',
      observacoes: 'Processo com varias validacoes manuais antes do envio.',
      created_at: '2026-03-01T09:00:00.000Z',
    },
    {
      id: 'proc-2',
      user_id: DEMO_USER.id,
      nome: 'Dashboard diario de desvios',
      descricao: 'Rotina enviada por e-mail para acao rapida da lideranca.',
      frequencia: 'Diario',
      responsavel: 'Coordenacao',
      destinatarios: 'Supervisores e lideres',
      ferramentas: 'Excel e e-mail',
      tempo_producao_horas: 2.5,
      fonte_dados: 'Planilha consolidada',
      classificacao: 'NVA',
      observacoes: 'Existe copia e cola diario entre duas bases diferentes.',
      created_at: '2026-03-04T09:00:00.000Z',
    },
  ],
  entrevistas: [],
  problemas: [],
  iniciativas: [],
  colaboradores: [],
  lideres: [],
  unidades: [],
  jobs: [],
  movimentacoes: [],
}

let runtimeMode = hasSupabaseConfig ? 'cloud' : 'unknown'

function normalizeTableName(table) {
  return TABLE_ALIASES[table] || table
}

function getStorage() {
  if (typeof window === 'undefined') return null
  return window.localStorage
}

function normalizeInterviewRecord(item = {}) {
  const { relatorio_no_prazo, relatorio_eliminaria, ...rest } = item
  return {
    ...rest,
    entrega_no_prazo: item.entrega_no_prazo ?? relatorio_no_prazo ?? 3,
    rotina_eliminaria: item.rotina_eliminaria ?? relatorio_eliminaria ?? '',
  }
}

function normalizeRecord(table, item = {}) {
  const normalizedTable = normalizeTableName(table)
  if (normalizedTable === 'entrevistas') {
    return normalizeInterviewRecord(item)
  }
  return { ...item }
}

function ensureSeed(table) {
  const storage = getStorage()
  const normalizedTable = normalizeTableName(table)
  if (!storage || storage.getItem(STORAGE_KEYS[normalizedTable])) return
  storage.setItem(STORAGE_KEYS[normalizedTable], JSON.stringify(SEED_DATA[normalizedTable] || []))
}

function resolveStoredPayload(table, storage) {
  const normalizedTable = normalizeTableName(table)
  const current = storage.getItem(STORAGE_KEYS[normalizedTable])
  if (current) return current

  const legacyKey = LEGACY_STORAGE_KEYS[normalizedTable]
  if (!legacyKey) return null

  const legacy = storage.getItem(legacyKey)
  if (legacy) {
    storage.setItem(STORAGE_KEYS[normalizedTable], legacy)
    return legacy
  }

  return null
}

function readCollection(table) {
  const storage = getStorage()
  const normalizedTable = normalizeTableName(table)
  if (!storage) return []

  ensureSeed(normalizedTable)
  const raw = resolveStoredPayload(normalizedTable, storage) || '[]'
  const items = JSON.parse(raw)
  const normalizedItems = items.map(item => normalizeRecord(normalizedTable, item))

  if (JSON.stringify(items) !== JSON.stringify(normalizedItems)) {
    storage.setItem(STORAGE_KEYS[normalizedTable], JSON.stringify(normalizedItems))
  }

  return normalizedItems
}

function writeCollection(table, items) {
  const storage = getStorage()
  const normalizedTable = normalizeTableName(table)
  if (!storage) return
  const normalizedItems = items.map(item => normalizeRecord(normalizedTable, item))
  storage.setItem(STORAGE_KEYS[normalizedTable], JSON.stringify(normalizedItems))
}

function getLocalUser() {
  const storage = getStorage()
  if (!storage) return DEMO_USER
  return JSON.parse(storage.getItem(STORAGE_KEYS.session) || 'null') || DEMO_USER
}

function saveLocalUser(user) {
  const storage = getStorage()
  if (!storage) return
  storage.setItem(STORAGE_KEYS.session, JSON.stringify(user))
}

function sortByCreated(items) {
  return [...items].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
}

function buildLocalRecord(table, payload, id) {
  const normalizedTable = normalizeTableName(table)
  const existing = readCollection(normalizedTable)
  const current = id ? existing.find(item => item.id === id) : null
  const normalizedPayload = normalizeRecord(normalizedTable, payload)

  return {
    ...current,
    ...normalizedPayload,
    id: current?.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${normalizedTable}-${Date.now()}`),
    user_id: normalizedPayload.user_id || current?.user_id || getLocalUser().id,
    created_at: current?.created_at || new Date().toISOString(),
  }
}

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    return { error: { message: payload?.error || 'Falha na comunicacao com o servidor.' } }
  }

  return { data: payload }
}

async function detectMode(force = false) {
  if (hasSupabaseConfig) {
    runtimeMode = 'cloud'
    return runtimeMode
  }

  if (!force && runtimeMode !== 'unknown') {
    return runtimeMode
  }

  try {
    const result = await apiRequest('/api/health')
    if (!result.error && result.data?.mode === 'server') {
      runtimeMode = 'server'
      return runtimeMode
    }
  } catch (error) {
    // Fallback para modo local no navegador.
  }

  runtimeMode = 'pilot'
  return runtimeMode
}

async function listLocal(table) {
  return { data: sortByCreated(readCollection(table)), error: null }
}

async function upsertLocal(table, payload, id) {
  const normalizedTable = normalizeTableName(table)
  const nextRecord = buildLocalRecord(normalizedTable, payload, id)
  const collection = readCollection(normalizedTable)
  const nextCollection = id
    ? collection.map(item => (item.id === id ? nextRecord : item))
    : [nextRecord, ...collection]

  writeCollection(normalizedTable, nextCollection)
  return { data: nextRecord, error: null }
}

async function removeLocal(table, id) {
  const normalizedTable = normalizeTableName(table)
  writeCollection(normalizedTable, readCollection(normalizedTable).filter(item => item.id !== id))
  return { error: null }
}

export const dataService = {
  get mode() {
    if (runtimeMode === 'unknown') return hasSupabaseConfig ? 'cloud' : 'pilot'
    return runtimeMode
  },

  async getSession() {
    const mode = await detectMode(true)

    if (mode === 'cloud') {
      const { data } = await supabase.auth.getSession()
      return { user: data?.session?.user ?? null, mode }
    }

    if (mode === 'server') {
      const result = await apiRequest('/api/session')
      return {
        user: result.data?.user || null,
        mode,
        setupRequired: Boolean(result.data?.setupRequired),
      }
    }

    return { user: getLocalUser(), mode: 'pilot', setupRequired: false }
  },

  onAuthStateChange(callback) {
    if (hasSupabaseConfig) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => callback({ user: session?.user ?? null, mode: 'cloud' }))
      return { unsubscribe: () => subscription.unsubscribe() }
    }

    callback({ user: runtimeMode === 'pilot' ? getLocalUser() : null, mode: runtimeMode === 'unknown' ? 'pilot' : runtimeMode })
    return { unsubscribe: () => {} }
  },

  async getCurrentUser() {
    const session = await this.getSession()
    return session.user || null
  },

  async signIn(email, password) {
    const mode = await detectMode(true)

    if (mode === 'cloud') {
      return supabase.auth.signInWithPassword({ email, password })
    }

    if (mode === 'server') {
      const result = await apiRequest('/api/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      })
      if (result.error) return { error: result.error }
      return { data: { user: result.data.user }, error: null }
    }

    const user = { ...DEMO_USER, email: email?.trim() || DEMO_USER.email }
    saveLocalUser(user)
    return { data: { user }, error: null }
  },

  async signUp(email, password) {
    const mode = await detectMode(true)

    if (mode === 'cloud') {
      return supabase.auth.signUp({ email, password })
    }

    if (mode === 'server') {
      const result = await apiRequest('/api/setup', {
        method: 'POST',
        body: JSON.stringify({ password }),
      })
      if (result.error) return { error: result.error }
      return { data: { user: result.data.user }, error: null }
    }

    const user = { ...DEMO_USER, email: email?.trim() || DEMO_USER.email }
    saveLocalUser(user)
    return { data: { user }, error: null }
  },

  async signOut() {
    const mode = await detectMode(true)

    if (mode === 'cloud') {
      return supabase.auth.signOut()
    }

    if (mode === 'server') {
      const result = await apiRequest('/api/logout', { method: 'POST' })
      return result.error ? { error: result.error } : { error: null }
    }

    saveLocalUser(DEMO_USER)
    return { error: null }
  },

  async list(table) {
    const mode = await detectMode(true)
    const normalizedTable = normalizeTableName(table)

    if (mode === 'cloud') {
      const { data, error } = await supabase.from(normalizedTable).select('*').order('created_at', { ascending: false })
      return { data: (data || []).map(item => normalizeRecord(normalizedTable, item)), error }
    }

    if (mode === 'server') {
      const result = await apiRequest(`/api/records/${normalizedTable}`)
      return result.error
        ? { data: [], error: result.error }
        : { data: (result.data.data || []).map(item => normalizeRecord(normalizedTable, item)), error: null }
    }

    return listLocal(normalizedTable)
  },

  async count(table) {
    const result = await this.list(table)
    return { count: result.data.length, error: result.error }
  },

  async upsert(table, payload, id) {
    const mode = await detectMode(true)
    const normalizedTable = normalizeTableName(table)
    const normalizedPayload = normalizeRecord(normalizedTable, payload)

    if (mode === 'cloud') {
      if (id) {
        const { data, error } = await supabase.from(normalizedTable).update(normalizedPayload).eq('id', id).select().single()
        return { data: data ? normalizeRecord(normalizedTable, data) : data, error }
      }
      const { data, error } = await supabase.from(normalizedTable).insert(normalizedPayload).select().single()
      return { data: data ? normalizeRecord(normalizedTable, data) : data, error }
    }

    if (mode === 'server') {
      const result = await apiRequest(`/api/records/${normalizedTable}${id ? `/${id}` : ''}`, {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(normalizedPayload),
      })
      return result.error
        ? { data: null, error: result.error }
        : { data: normalizeRecord(normalizedTable, result.data.data), error: null }
    }

    return upsertLocal(normalizedTable, normalizedPayload, id)
  },

  async remove(table, id) {
    const mode = await detectMode(true)
    const normalizedTable = normalizeTableName(table)

    if (mode === 'cloud') {
      const { error } = await supabase.from(normalizedTable).delete().eq('id', id)
      return { error }
    }

    if (mode === 'server') {
      const result = await apiRequest(`/api/records/${normalizedTable}/${id}`, { method: 'DELETE' })
      return result.error ? { error: result.error } : { error: null }
    }

    return removeLocal(normalizedTable, id)
  },

  async importMio(path) {
    const mode = await detectMode(true)

    if (mode !== 'server') {
      return {
        data: null,
        error: { message: 'A importacao do MiO esta disponivel apenas no servidor local seguro.' },
      }
    }

    const result = await apiRequest('/api/import/mio', {
      method: 'POST',
      body: JSON.stringify({ path }),
    })

    return result.error ? { data: null, error: result.error } : { data: result.data, error: null }
  },
}
