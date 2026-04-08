const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { Pool } = require('pg')

const LOCAL_USER = { id: 'local-admin', email: 'admin@processlab.local', role: 'admin' }

const TABLE_ALIASES = {
  relatorios: 'processos',
  processos: 'processos',
  entrevistas: 'entrevistas',
  problemas: 'problemas',
  iniciativas: 'iniciativas',
}

const TABLES = new Set(['processos', 'entrevistas', 'problemas', 'iniciativas', 'colaboradores', 'lideres', 'unidades', 'jobs', 'movimentacoes'])

const TABLE_COLUMNS = {
  processos: ['id', 'user_id', 'nome', 'descricao', 'frequencia', 'responsavel', 'destinatarios', 'ferramentas', 'tempo_producao_horas', 'fonte_dados', 'classificacao', 'observacoes', 'created_at'],
  entrevistas: [
    'id',
    'user_id',
    'entrevistado',
    'perfil',
    'data_entrevista',
    'etapa_mais_tempo',
    'atividade_repetitiva',
    'onde_erros',
    'info_dificil_obter',
    'o_que_automatizar',
    'entrega_no_prazo',
    'informacoes_confiaveis',
    'formato_adequado',
    'info_faltante',
    'maior_frustracao',
    'rotina_eliminaria',
    'notas',
    'created_at',
  ],
  problemas: [
    'id',
    'user_id',
    'nome',
    'descricao',
    'frequencia_score',
    'impacto_score',
    'viabilidade_score',
    'esforco_score',
    'risco_score',
    'score_total',
    'created_at',
  ],
  iniciativas: ['id', 'user_id', 'nome', 'descricao', 'horizonte', 'status', 'mes_inicio', 'mes_fim', 'responsavel', 'problema_id', 'created_at'],
  lideres: ['id', 'user_id', 'nome', 'equipe', 'email', 'created_at'],
  unidades: ['id', 'user_id', 'nome', 'cliente', 'tipo', 'status', 'created_at'],
  jobs: ['id', 'user_id', 'numero', 'descricao', 'unidade_id', 'lider_id', 'po', 'jpc', 'status', 'created_at'],
  colaboradores: [
    'id',
    'user_id',
    'matricula',
    'nome',
    'funcao',
    'cpf',
    'sispat',
    'regime',
    'cidade',
    'telefone',
    'email',
    'aso_status',
    'lider_id',
    'equipe',
    'fonte_cadastro',
    'importado_em',
    'created_at',
  ],
  movimentacoes: [
    'id',
    'user_id',
    'tipo',
    'colaborador_id',
    'unidade_id',
    'job_id',
    'lider_id',
    'data_prevista',
    'data_confirmada',
    'status',
    'observacao',
    'created_at',
  ],
}

const seedData = {
  settings: {
    passwordHash: null,
    passwordSalt: null,
    passwordIterations: 210000,
  },
  processos: [
    {
      id: 'proc-1',
      user_id: LOCAL_USER.id,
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

const POSTGRES_SCHEMA_STATEMENTS = [
  `create table if not exists app_settings (
    id text primary key,
    password_hash text,
    password_salt text,
    password_iterations integer not null default 210000,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists processos (
    id text primary key,
    user_id text not null,
    nome text not null,
    descricao text,
    frequencia text,
    responsavel text,
    destinatarios text,
    ferramentas text,
    tempo_producao_horas double precision,
    fonte_dados text,
    classificacao text not null default 'NNVA',
    observacoes text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists entrevistas (
    id text primary key,
    user_id text not null,
    entrevistado text not null,
    perfil text not null,
    data_entrevista text,
    etapa_mais_tempo text,
    atividade_repetitiva text,
    onde_erros text,
    info_dificil_obter text,
    o_que_automatizar text,
    entrega_no_prazo integer not null default 3,
    informacoes_confiaveis integer not null default 3,
    formato_adequado integer not null default 3,
    info_faltante text,
    maior_frustracao text,
    rotina_eliminaria text,
    notas text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists problemas (
    id text primary key,
    user_id text not null,
    nome text not null,
    descricao text,
    frequencia_score integer not null default 3,
    impacto_score integer not null default 3,
    viabilidade_score integer not null default 3,
    esforco_score integer not null default 3,
    risco_score integer not null default 3,
    score_total double precision not null default 0,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists iniciativas (
    id text primary key,
    user_id text not null,
    nome text not null,
    descricao text,
    horizonte text not null,
    status text not null default 'planejado',
    mes_inicio integer,
    mes_fim integer,
    responsavel text,
    problema_id text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists lideres (
    id text primary key,
    user_id text not null,
    nome text not null,
    equipe text,
    email text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists unidades (
    id text primary key,
    user_id text not null,
    nome text not null,
    cliente text,
    tipo text,
    status text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists jobs (
    id text primary key,
    user_id text not null,
    numero text not null,
    descricao text not null,
    unidade_id text,
    lider_id text,
    po text,
    jpc text,
    status text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists colaboradores (
    id text primary key,
    user_id text not null,
    matricula text not null,
    nome text not null,
    funcao text,
    cpf text,
    sispat text,
    regime text,
    cidade text,
    telefone text,
    email text,
    aso_status text,
    lider_id text,
    equipe text,
    fonte_cadastro text,
    importado_em timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists movimentacoes (
    id text primary key,
    user_id text not null,
    tipo text not null,
    colaborador_id text not null,
    unidade_id text,
    job_id text,
    lider_id text,
    data_prevista text,
    data_confirmada text,
    status text,
    observacao text,
    created_at timestamptz not null default now()
  )`,
  'create index if not exists processos_user_created_idx on processos (user_id, created_at desc)',
  'create index if not exists entrevistas_user_created_idx on entrevistas (user_id, created_at desc)',
  'create index if not exists problemas_user_created_idx on problemas (user_id, created_at desc)',
  'create index if not exists iniciativas_user_created_idx on iniciativas (user_id, created_at desc)',
  'create index if not exists lideres_user_created_idx on lideres (user_id, created_at desc)',
  'create index if not exists unidades_user_created_idx on unidades (user_id, created_at desc)',
  'create index if not exists jobs_user_created_idx on jobs (user_id, created_at desc)',
  'create index if not exists colaboradores_user_created_idx on colaboradores (user_id, created_at desc)',
  'create index if not exists colaboradores_matricula_idx on colaboradores (matricula)',
  'create index if not exists movimentacoes_user_created_idx on movimentacoes (user_id, created_at desc)',
  "insert into app_settings (id, password_hash, password_salt, password_iterations) values ('singleton', null, null, 210000) on conflict (id) do nothing",
]

function normalizeTableName(table) {
  return TABLE_ALIASES[table] || table
}

function normalizeInterviewRecord(item = {}) {
  const { relatorio_no_prazo, relatorio_eliminaria, ...rest } = item
  return {
    ...rest,
    entrega_no_prazo: item.entrega_no_prazo ?? relatorio_no_prazo ?? 3,
    rotina_eliminaria: item.rotina_eliminaria ?? relatorio_eliminaria ?? '',
  }
}

function normalizeNumericFields(table, item = {}) {
  const normalizedTable = normalizeTableName(table)
  const next = { ...item }

  if (normalizedTable === 'processos' && next.tempo_producao_horas !== null && next.tempo_producao_horas !== undefined && next.tempo_producao_horas !== '') {
    next.tempo_producao_horas = Number(next.tempo_producao_horas)
  }

  if (normalizedTable === 'problemas' && next.score_total !== null && next.score_total !== undefined && next.score_total !== '') {
    next.score_total = Number(next.score_total)
  }

  return next
}

function normalizeRecords(table, items = []) {
  const normalizedTable = normalizeTableName(table)
  return items.map(item => {
    const normalized = normalizedTable === 'entrevistas' ? normalizeInterviewRecord(item) : { ...item }
    return normalizeNumericFields(normalizedTable, normalized)
  })
}

function normalizeDataShape(raw = {}) {
  return {
    settings: {
      passwordHash: raw.settings?.passwordHash || null,
      passwordSalt: raw.settings?.passwordSalt || null,
      passwordIterations: raw.settings?.passwordIterations || 210000,
    },
    processos: normalizeRecords('processos', raw.processos || raw.relatorios || seedData.processos),
    entrevistas: normalizeRecords('entrevistas', raw.entrevistas || []),
    problemas: normalizeRecords('problemas', raw.problemas || []),
    iniciativas: normalizeRecords('iniciativas', raw.iniciativas || []),
    colaboradores: normalizeRecords('colaboradores', raw.colaboradores || []),
    lideres: normalizeRecords('lideres', raw.lideres || []),
    unidades: normalizeRecords('unidades', raw.unidades || []),
    jobs: normalizeRecords('jobs', raw.jobs || []),
    movimentacoes: normalizeRecords('movimentacoes', raw.movimentacoes || []),
  }
}

function sanitizeRecord(payload, table, userId = LOCAL_USER.id) {
  const normalizedTable = normalizeTableName(table)
  const base = {
    ...payload,
    user_id: userId,
  }

  if (normalizedTable === 'processos' && base.tempo_producao_horas !== null && base.tempo_producao_horas !== '') {
    base.tempo_producao_horas = Number(base.tempo_producao_horas)
  }

  if (normalizedTable === 'entrevistas') {
    return normalizeInterviewRecord(base)
  }

  if (normalizedTable === 'problemas') {
    base.score_total = Number(base.score_total) || 0
  }

  if (normalizedTable === 'iniciativas') {
    base.mes_inicio = base.mes_inicio === '' ? null : base.mes_inicio
    base.mes_fim = base.mes_fim === '' ? null : base.mes_fim
  }

  if (normalizedTable === 'colaboradores') {
    base.matricula = base.matricula ? String(base.matricula).trim() : ''
    base.nome = base.nome ? String(base.nome).trim() : ''
  }

  return normalizeNumericFields(normalizedTable, base)
}

function collaboratorKey(item = {}) {
  return String(item.matricula || item.cpf || '').trim().toLowerCase()
}

function mergeImportedCollaborators(existing = [], imported = []) {
  const now = new Date().toISOString()
  const next = [...existing]
  const existingByKey = new Map()
  let inserted = 0
  let updated = 0

  next.forEach((item, index) => {
    const key = collaboratorKey(item)
    if (key) existingByKey.set(key, { index, item })
  })

  imported.forEach(item => {
    const key = collaboratorKey(item)
    const current = key ? existingByKey.get(key) : null
    const merged = {
      ...(current?.item || {}),
      ...item,
      id: current?.item?.id || crypto.randomUUID(),
      created_at: current?.item?.created_at || now,
      lider_id: current?.item?.lider_id || '',
      equipe: current?.item?.equipe || '',
      fonte_cadastro: 'MiO',
      importado_em: now,
    }

    if (current) {
      next[current.index] = merged
      updated += 1
      return
    }

    next.unshift(merged)
    inserted += 1
  })

  return { items: next, inserted, updated }
}

function createJsonStorage({ dataDir }) {
  const dataFile = path.join(dataDir, 'processlab.json')

  function ensureDataFile() {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })
    if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, JSON.stringify(seedData, null, 2))
  }

  function readData() {
    ensureDataFile()
    const raw = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
    const normalized = normalizeDataShape(raw)
    if (JSON.stringify(raw) !== JSON.stringify(normalized)) {
      fs.writeFileSync(dataFile, JSON.stringify(normalized, null, 2))
    }
    return normalized
  }

  function writeData(data) {
    ensureDataFile()
    fs.writeFileSync(dataFile, JSON.stringify(normalizeDataShape(data), null, 2))
  }

  return {
    mode: 'json-file',
    async init() {
      ensureDataFile()
      readData()
    },
    async readSettings() {
      return readData().settings
    },
    async writeSettings(settings) {
      const data = readData()
      data.settings = {
        passwordHash: settings.passwordHash || null,
        passwordSalt: settings.passwordSalt || null,
        passwordIterations: settings.passwordIterations || 210000,
      }
      writeData(data)
      return data.settings
    },
    async list(table) {
      const normalizedTable = normalizeTableName(table)
      const items = readData()[normalizedTable] || []
      return [...items].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    },
    async insert(table, record) {
      const normalizedTable = normalizeTableName(table)
      const data = readData()
      data[normalizedTable].unshift(record)
      writeData(data)
      return record
    },
    async update(table, id, record) {
      const normalizedTable = normalizeTableName(table)
      const data = readData()
      const index = data[normalizedTable].findIndex(item => item.id === id)
      if (index === -1) return null
      data[normalizedTable][index] = record
      writeData(data)
      return record
    },
    async remove(table, id) {
      const normalizedTable = normalizeTableName(table)
      const data = readData()
      data[normalizedTable] = data[normalizedTable].filter(item => item.id !== id)
      writeData(data)
    },
    async replace(table, items) {
      const normalizedTable = normalizeTableName(table)
      const data = readData()
      data[normalizedTable] = normalizeRecords(normalizedTable, items)
      writeData(data)
      return data[normalizedTable]
    },
    async close() {},
  }
}

function mapSettingsRow(row = {}) {
  return {
    passwordHash: row.password_hash || null,
    passwordSalt: row.password_salt || null,
    passwordIterations: row.password_iterations || 210000,
  }
}

function pickColumns(table, record) {
  const normalizedTable = normalizeTableName(table)
  return TABLE_COLUMNS[normalizedTable].filter(column => record[column] !== undefined)
}

function buildInsertQuery(table, record) {
  const columns = pickColumns(table, record)
  const values = columns.map(column => record[column])
  const placeholders = columns.map((_, index) => `$${index + 1}`)
  return {
    text: `insert into ${table} (${columns.join(', ')}) values (${placeholders.join(', ')}) returning *`,
    values,
  }
}

function buildUpdateQuery(table, id, record) {
  const columns = pickColumns(table, record).filter(column => column !== 'id')
  const assignments = columns.map((column, index) => `${column} = $${index + 1}`)
  const values = columns.map(column => record[column])
  values.push(id)
  return {
    text: `update ${table} set ${assignments.join(', ')} where id = $${columns.length + 1} returning *`,
    values,
  }
}

function createPostgresStorage({ connectionString, localUserId }) {
  const pool = new Pool({
    connectionString,
    ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false },
  })

  async function query(text, values = []) {
    return pool.query(text, values)
  }

  async function ensureSchema() {
    for (const statement of POSTGRES_SCHEMA_STATEMENTS) {
      await query(statement)
    }
  }

  return {
    mode: 'postgres',
    async init() {
      await query('select 1')
      await ensureSchema()
    },
    async readSettings() {
      const result = await query('select password_hash, password_salt, password_iterations from app_settings where id = $1', ['singleton'])
      return mapSettingsRow(result.rows[0] || {})
    },
    async writeSettings(settings) {
      await query(
        `insert into app_settings (id, password_hash, password_salt, password_iterations, updated_at)
         values ($1, $2, $3, $4, now())
         on conflict (id) do update set
           password_hash = excluded.password_hash,
           password_salt = excluded.password_salt,
           password_iterations = excluded.password_iterations,
           updated_at = now()`,
        ['singleton', settings.passwordHash || null, settings.passwordSalt || null, settings.passwordIterations || 210000]
      )
      return {
        passwordHash: settings.passwordHash || null,
        passwordSalt: settings.passwordSalt || null,
        passwordIterations: settings.passwordIterations || 210000,
      }
    },
    async list(table) {
      const normalizedTable = normalizeTableName(table)
      if (!TABLES.has(normalizedTable)) return []
      const result = await query(`select * from ${normalizedTable} order by created_at desc nulls last`)
      return normalizeRecords(normalizedTable, result.rows)
    },
    async insert(table, record) {
      const normalizedTable = normalizeTableName(table)
      const statement = buildInsertQuery(normalizedTable, record)
      const result = await query(statement.text, statement.values)
      return normalizeRecords(normalizedTable, result.rows)[0]
    },
    async update(table, id, record) {
      const normalizedTable = normalizeTableName(table)
      const statement = buildUpdateQuery(normalizedTable, id, record)
      const result = await query(statement.text, statement.values)
      return normalizeRecords(normalizedTable, result.rows)[0] || null
    },
    async remove(table, id) {
      const normalizedTable = normalizeTableName(table)
      await query(`delete from ${normalizedTable} where id = $1`, [id])
    },
    async replace(table, items) {
      const normalizedTable = normalizeTableName(table)
      const client = await pool.connect()
      try {
        await client.query('begin')
        await client.query(`delete from ${normalizedTable} where user_id = $1`, [localUserId])
        for (const item of normalizeRecords(normalizedTable, items)) {
          const statement = buildInsertQuery(normalizedTable, item)
          await client.query(statement.text, statement.values)
        }
        await client.query('commit')
      } catch (error) {
        await client.query('rollback')
        throw error
      } finally {
        client.release()
      }

      return this.list(normalizedTable)
    },
    async close() {
      await pool.end()
    },
  }
}

function createStorage({ connectionString, dataDir, localUserId = LOCAL_USER.id }) {
  if (connectionString) {
    return createPostgresStorage({ connectionString, localUserId })
  }
  return createJsonStorage({ dataDir })
}

module.exports = {
  LOCAL_USER,
  TABLES,
  seedData,
  normalizeTableName,
  normalizeInterviewRecord,
  normalizeDataShape,
  sanitizeRecord,
  mergeImportedCollaborators,
  createStorage,
  POSTGRES_SCHEMA_STATEMENTS,
}
