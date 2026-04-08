const http = require('http')
const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { URL } = require('url')
const PptxGenJS = require('pptxgenjs')
const { LOCAL_USER, TABLES, normalizeTableName, sanitizeRecord, mergeImportedCollaborators, createStorage } = require('./serverStorage')

const PORT = Number(process.env.PORT || 4010)
const SESSION_COOKIE = 'processlab_session'
const DATABASE_URL = String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim()
const DATA_DIR =
  process.env.PROCESSLAB_DATA_DIR ||
  process.env.RAILWAY_VOLUME_MOUNT_PATH ||
  path.join(__dirname, 'data')
const BUILD_DIR = path.join(__dirname, 'build')
const MIO_IMPORT_SCRIPT = path.join(__dirname, 'scripts', 'import_mio.py')
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
}

const sessions = new Map()
const loginAttempts = new Map()
const storage = createStorage({
  connectionString: DATABASE_URL,
  dataDir: DATA_DIR,
  localUserId: LOCAL_USER.id,
})

function sendJson(res, status, payload, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...headers,
  })
  res.end(JSON.stringify(payload))
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(text)
}

function parseCookies(req) {
  const header = req.headers.cookie || ''
  return header.split(';').reduce((acc, part) => {
    const [rawKey, ...rest] = part.trim().split('=')
    if (!rawKey) return acc
    acc[rawKey] = decodeURIComponent(rest.join('='))
    return acc
  }, {})
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let buffer = ''
    req.on('data', chunk => {
      buffer += chunk
      if (buffer.length > 1_000_000) {
        reject(new Error('Payload muito grande.'))
        req.destroy()
      }
    })
    req.on('end', () => {
      if (!buffer) return resolve({})
      try {
        resolve(JSON.parse(buffer))
      } catch (error) {
        reject(new Error('JSON invalido.'))
      }
    })
    req.on('error', reject)
  })
}

function hashPassword(password, salt, iterations = 210000) {
  return crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256').toString('hex')
}

function createSession() {
  const sessionId = crypto.randomBytes(24).toString('hex')
  sessions.set(sessionId, { user: LOCAL_USER, createdAt: Date.now() })
  return sessionId
}

function getSessionFromRequest(req) {
  const cookies = parseCookies(req)
  const sessionId = cookies[SESSION_COOKIE]
  if (!sessionId) return null
  return sessions.get(sessionId) || null
}

function clearSession(req) {
  const cookies = parseCookies(req)
  const sessionId = cookies[SESSION_COOKIE]
  if (sessionId) sessions.delete(sessionId)
}

function shouldUseSecureCookie(req) {
  if (process.env.FORCE_SECURE_COOKIE === 'true') return true
  return String(req.headers['x-forwarded-proto'] || '').toLowerCase().includes('https')
}

function buildCookieAttributes(req, maxAge) {
  const secure = shouldUseSecureCookie(req) ? '; Secure' : ''
  return `HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`
}

function sessionCookie(req, sessionId) {
  return `${SESSION_COOKIE}=${encodeURIComponent(sessionId)}; ${buildCookieAttributes(req, 43200)}`
}

function expiredCookie(req) {
  return `${SESSION_COOKIE}=; ${buildCookieAttributes(req, 0)}`
}

function cleanAttempts(ip) {
  const attempts = loginAttempts.get(ip) || []
  const recent = attempts.filter(timestamp => Date.now() - timestamp < 15 * 60 * 1000)
  loginAttempts.set(ip, recent)
  return recent
}

function tooManyAttempts(ip) {
  return cleanAttempts(ip).length >= 5
}

function registerFailedAttempt(ip) {
  const attempts = cleanAttempts(ip)
  attempts.push(Date.now())
  loginAttempts.set(ip, attempts)
}

function requireAuth(req, res) {
  const session = getSessionFromRequest(req)
  if (!session) {
    sendJson(res, 401, { error: 'Nao autenticado.' })
    return null
  }
  return session
}

function runMioImport(filePath) {
  const attempts = [
    ['python', [MIO_IMPORT_SCRIPT, filePath]],
    ['py', ['-3', MIO_IMPORT_SCRIPT, filePath]],
  ]

  let lastError = 'Falha ao executar o importador do MiO.'

  for (const [command, args] of attempts) {
    const result = spawnSync(command, args, {
      cwd: __dirname,
      encoding: 'utf8',
    })

    if (result.error && result.error.code === 'ENOENT') {
      continue
    }

    if (result.status === 0) {
      return JSON.parse(String(result.stdout || '').trim() || '{}')
    }

    lastError = String(result.stderr || result.stdout || lastError).trim()
  }

  throw new Error(lastError)
}

function horizonLabel(value) {
  if (value === 'h1') return 'Horizonte 1'
  if (value === 'h2') return 'Horizonte 2'
  if (value === 'h3') return 'Horizonte 3'
  return value || '-'
}

function statusLabel(value) {
  if (value === 'planejado') return 'Planejado'
  if (value === 'em_andamento') return 'Em andamento'
  if (value === 'concluido') return 'Concluido'
  return value || '-'
}

function addMetricCard(slide, { title, value, note }, left) {
  slide.addShape('roundRect', {
    x: left - 0.08,
    y: 1.34,
    w: 2.12,
    h: 1.62,
    line: { color: 'D8DFDA', pt: 1 },
    fill: { color: 'F8FBF9' },
    radius: 0.12,
  })
  slide.addText(title, {
    x: left,
    y: 1.45,
    w: 2.0,
    h: 0.28,
    fontFace: 'Arial',
    fontSize: 11,
    color: '6B7C76',
    bold: true,
  })
  slide.addText(String(value), {
    x: left,
    y: 1.75,
    w: 2.0,
    h: 0.5,
    fontFace: 'Arial',
    fontSize: 24,
    color: '204038',
    bold: true,
  })
  slide.addText(note, {
    x: left,
    y: 2.25,
    w: 2.0,
    h: 0.6,
    fontFace: 'Arial',
    fontSize: 10,
    color: '6B7C76',
  })
}

async function buildExecutivePptBuffer(summary) {
  const processosHeadline = summary.headline.processos ?? summary.headline.relatorios ?? 0
  const totalProcessos = summary.diagnosis.totalProcessos ?? summary.diagnosis.totalRelatorios ?? 0

  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE'
  pptx.author = 'ProcessLab'
  pptx.subject = 'Resumo executivo do piloto de processos'
  pptx.title = 'Resumo Executivo ProcessLab'
  pptx.company = 'ProcessLab'
  pptx.lang = 'pt-BR'
  pptx.theme = {
    headFontFace: 'Arial',
    bodyFontFace: 'Arial',
    lang: 'pt-BR',
  }

  const cover = pptx.addSlide()
  cover.background = { color: 'F4F0E7' }
  cover.addText('Resumo Executivo do Piloto', {
    x: 0.7,
    y: 0.7,
    w: 11.2,
    h: 0.8,
    fontFace: 'Arial',
    fontSize: 26,
    color: '204038',
    bold: true,
  })
  cover.addText('Area de processos | ProcessLab', {
    x: 0.7,
    y: 1.55,
    w: 6,
    h: 0.4,
    fontFace: 'Arial',
    fontSize: 14,
    color: '5F746B',
  })
  cover.addText((summary.narrative || []).join('\n'), {
    x: 0.7,
    y: 2.25,
    w: 7.6,
    h: 2.2,
    fontFace: 'Arial',
    fontSize: 18,
    color: '2A3D37',
    breakLine: true,
    bullet: { indent: 14 },
  })
  cover.addText(`Gerado em ${new Date(summary.generatedAt || Date.now()).toLocaleString('pt-BR')}`, {
    x: 0.7,
    y: 6.55,
    w: 4,
    h: 0.3,
    fontFace: 'Arial',
    fontSize: 10,
    color: '6B7C76',
  })

  const metrics = pptx.addSlide()
  metrics.background = { color: 'FFFDF9' }
  metrics.addText('Diagnostico e baseline', {
    x: 0.6,
    y: 0.5,
    w: 5,
    h: 0.5,
    fontFace: 'Arial',
    fontSize: 22,
    color: '204038',
    bold: true,
  })
  addMetricCard(metrics, { title: 'Processos', value: processosHeadline, note: `${totalProcessos} no escopo mapeado` }, 0.7)
  addMetricCard(metrics, { title: 'Horas manuais', value: `${Number(summary.headline.totalHoras || 0).toFixed(1)}h`, note: 'toque manual por ciclo' }, 3.1)
  addMetricCard(metrics, { title: 'NVA', value: `${summary.headline.nvaShare || 0}%`, note: 'inventario sem valor agregado' }, 5.5)
  addMetricCard(metrics, { title: 'Satisfacao', value: `${summary.headline.satisfaction || 0}/5`, note: 'media da escuta ativa' }, 7.9)
  metrics.addText(`Maior carga manual: ${summary.diagnosis?.largestManual?.nome || 'Nao identificado'}`, {
    x: 0.7,
    y: 3.35,
    w: 7.8,
    h: 0.4,
    fontFace: 'Arial',
    fontSize: 14,
    color: '2A3D37',
    bold: true,
  })
  metrics.addText(`Retrabalho proxy: ${summary.headline.retrabalhoProxy || 0} problemas com risco alto de manter o processo atual.`, {
    x: 0.7,
    y: 3.8,
    w: 10,
    h: 0.4,
    fontFace: 'Arial',
    fontSize: 12,
    color: '5F746B',
  })

  const priorities = pptx.addSlide()
  priorities.background = { color: 'FFFDF9' }
  priorities.addText('Prioridades executivas', {
    x: 0.6,
    y: 0.5,
    w: 5,
    h: 0.5,
    fontFace: 'Arial',
    fontSize: 22,
    color: '204038',
    bold: true,
  })

  if ((summary.priorities || []).length) {
    summary.priorities.slice(0, 4).forEach((item, index) => {
      const top = 1.3 + index * 1.25
      priorities.addShape('roundRect', {
        x: 0.7,
        y: top,
        w: 11.2,
        h: 0.95,
        line: { color: 'D8DFDA', pt: 1 },
        fill: { color: index === 0 ? 'EEF5F2' : 'F9FBFA' },
        radius: 0.12,
      })
      priorities.addText(`#${item.rank}`, {
        x: 0.95,
        y: top + 0.18,
        w: 0.5,
        h: 0.3,
        fontFace: 'Arial',
        fontSize: 15,
        color: '2E6E63',
        bold: true,
      })
      priorities.addText(item.nome, {
        x: 1.45,
        y: top + 0.12,
        w: 7.4,
        h: 0.26,
        fontFace: 'Arial',
        fontSize: 14,
        color: '204038',
        bold: true,
      })
      priorities.addText(item.descricao || '-', {
        x: 1.45,
        y: top + 0.4,
        w: 8.2,
        h: 0.3,
        fontFace: 'Arial',
        fontSize: 10,
        color: '5F746B',
      })
      priorities.addText(`Score ${item.score}`, {
        x: 10.1,
        y: top + 0.22,
        w: 1.2,
        h: 0.3,
        align: 'right',
        fontFace: 'Arial',
        fontSize: 16,
        color: 'B86A3A',
        bold: true,
      })
    })
  } else {
    priorities.addText('Nenhum problema priorizado ate o momento.', {
      x: 0.8,
      y: 1.6,
      w: 8,
      h: 0.4,
      fontFace: 'Arial',
      fontSize: 16,
      color: '5F746B',
    })
  }

  const roadmap = pptx.addSlide()
  roadmap.background = { color: 'FFFDF9' }
  roadmap.addText('Roadmap do piloto', {
    x: 0.6,
    y: 0.5,
    w: 5,
    h: 0.5,
    fontFace: 'Arial',
    fontSize: 22,
    color: '204038',
    bold: true,
  })
  roadmap.addText(`Maturidade atual do pipeline: ${summary.roadmap?.progress || 0}%`, {
    x: 0.6,
    y: 1.0,
    w: 4.5,
    h: 0.3,
    fontFace: 'Arial',
    fontSize: 12,
    color: '5F746B',
  })

  ;['h1', 'h2', 'h3'].forEach((horizon, index) => {
    const left = 0.7 + index * 4.0
    roadmap.addShape('roundRect', {
      x: left,
      y: 1.5,
      w: 3.55,
      h: 4.7,
      line: { color: 'D8DFDA', pt: 1 },
      fill: { color: horizon === 'h1' ? 'EEF5F2' : horizon === 'h2' ? 'F3F6F5' : 'FBF3E8' },
      radius: 0.12,
    })
    roadmap.addText(horizonLabel(horizon), {
      x: left + 0.16,
      y: 1.7,
      w: 2.6,
      h: 0.3,
      fontFace: 'Arial',
      fontSize: 14,
      color: '204038',
      bold: true,
    })

    const items = (summary.roadmap?.initiatives || []).filter(item => item.horizonte === horizon).slice(0, 4)
    if (!items.length) {
      roadmap.addText('Sem iniciativas neste horizonte.', {
        x: left + 0.16,
        y: 2.2,
        w: 3.1,
        h: 0.4,
        fontFace: 'Arial',
        fontSize: 10,
        color: '6B7C76',
      })
      return
    }

    items.forEach((item, itemIndex) => {
      const top = 2.1 + itemIndex * 0.95
      roadmap.addText(item.nome, {
        x: left + 0.16,
        y: top,
        w: 3.05,
        h: 0.24,
        fontFace: 'Arial',
        fontSize: 11,
        color: '204038',
        bold: true,
      })
      roadmap.addText(`${statusLabel(item.status)} | ${item.periodo}`, {
        x: left + 0.16,
        y: top + 0.25,
        w: 3.05,
        h: 0.22,
        fontFace: 'Arial',
        fontSize: 9,
        color: '6B7C76',
      })
    })
  })

  return pptx.write({ outputType: 'nodebuffer' })
}

async function handleApi(req, res, url) {
  const settings = await storage.readSettings()

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, {
      mode: 'server',
      setupRequired: !settings.passwordHash,
      storage: storage.mode,
    })
  }

  if (req.method === 'GET' && url.pathname === '/api/session') {
    const session = getSessionFromRequest(req)
    return sendJson(res, 200, {
      mode: 'server',
      setupRequired: !settings.passwordHash,
      user: session?.user || null,
      storage: storage.mode,
    })
  }

  if (req.method === 'POST' && url.pathname === '/api/setup') {
    if (settings.passwordHash) {
      return sendJson(res, 409, { error: 'Senha do administrador ja configurada.' })
    }

    const body = await readBody(req)
    const password = String(body.password || '')
    if (password.length < 8) {
      return sendJson(res, 400, { error: 'Use uma senha com pelo menos 8 caracteres.' })
    }

    const salt = crypto.randomBytes(16).toString('hex')
    await storage.writeSettings({
      ...settings,
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt, settings.passwordIterations),
    })

    const sessionId = createSession()
    return sendJson(res, 201, { user: LOCAL_USER, mode: 'server', setupRequired: false }, { 'Set-Cookie': sessionCookie(req, sessionId) })
  }

  if (req.method === 'POST' && url.pathname === '/api/login') {
    const ip = req.socket.remoteAddress || 'local'
    if (tooManyAttempts(ip)) {
      return sendJson(res, 429, { error: 'Muitas tentativas. Aguarde alguns minutos.' })
    }

    if (!settings.passwordHash) {
      return sendJson(res, 409, { error: 'Configure a senha do administrador primeiro.' })
    }

    const body = await readBody(req)
    const password = String(body.password || '')
    const candidate = hashPassword(password, settings.passwordSalt, settings.passwordIterations)

    if (candidate !== settings.passwordHash) {
      registerFailedAttempt(ip)
      return sendJson(res, 401, { error: 'Senha incorreta.' })
    }

    loginAttempts.delete(ip)
    const sessionId = createSession()
    return sendJson(res, 200, { user: LOCAL_USER, mode: 'server', setupRequired: false }, { 'Set-Cookie': sessionCookie(req, sessionId) })
  }

  if (req.method === 'POST' && url.pathname === '/api/logout') {
    clearSession(req)
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': expiredCookie(req) })
  }

  if (!requireAuth(req, res)) return

  if (req.method === 'POST' && url.pathname === '/api/import/mio') {
    const body = await readBody(req)
    const importPath = String(body.path || '').trim()

    if (!importPath) {
      return sendJson(res, 400, { error: 'Informe o caminho do arquivo MiO.' })
    }

    if (!fs.existsSync(MIO_IMPORT_SCRIPT)) {
      return sendJson(res, 500, { error: 'Script de importacao do MiO nao encontrado.' })
    }

    const importedPayload = runMioImport(importPath)
    const importedRecords = Array.isArray(importedPayload.records) ? importedPayload.records : []
    const currentCollaborators = await storage.list('colaboradores')
    const merged = mergeImportedCollaborators(currentCollaborators, importedRecords)

    await storage.replace('colaboradores', merged.items)

    return sendJson(res, 200, {
      ok: true,
      source: importedPayload.source || importPath,
      imported: importedRecords.length,
      inserted: merged.inserted,
      updated: merged.updated,
    })
  }

  if (req.method === 'POST' && url.pathname === '/api/export/executive/pptx') {
    const body = await readBody(req)
    if (!body.summary) {
      return sendJson(res, 400, { error: 'Resumo executivo nao informado.' })
    }

    const buffer = await buildExecutivePptBuffer(body.summary)
    res.writeHead(200, {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'Content-Disposition': 'attachment; filename="ProcessLab-Resumo-Executivo.pptx"',
      'Content-Length': Buffer.byteLength(buffer),
    })
    res.end(buffer)
    return
  }

  const match = url.pathname.match(/^\/api\/records\/([a-z_]+)(?:\/([^/]+))?$/)
  if (!match) {
    return sendJson(res, 404, { error: 'Rota nao encontrada.' })
  }

  const [, rawTable, recordId] = match
  const table = normalizeTableName(rawTable)
  if (!TABLES.has(table)) {
    return sendJson(res, 404, { error: 'Tabela invalida.' })
  }

  if (req.method === 'GET' && !recordId) {
    const items = await storage.list(table)
    return sendJson(res, 200, { data: items })
  }

  if (req.method === 'POST' && !recordId) {
    const body = sanitizeRecord(await readBody(req), table, LOCAL_USER.id)
    const record = {
      ...body,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    }
    const inserted = await storage.insert(table, record)
    return sendJson(res, 201, { data: inserted })
  }

  if (req.method === 'PUT' && recordId) {
    const currentItems = await storage.list(table)
    const current = currentItems.find(item => item.id === recordId)
    if (!current) return sendJson(res, 404, { error: 'Registro nao encontrado.' })
    const body = sanitizeRecord(await readBody(req), table, LOCAL_USER.id)
    const record = {
      ...current,
      ...body,
      id: recordId,
    }
    const updated = await storage.update(table, recordId, record)
    return sendJson(res, 200, { data: updated })
  }

  if (req.method === 'DELETE' && recordId) {
    await storage.remove(table, recordId)
    return sendJson(res, 200, { ok: true })
  }

  return sendJson(res, 405, { error: 'Metodo nao suportado.' })
}

function serveStatic(req, res, url) {
  const targetPath = url.pathname === '/' ? '/index.html' : url.pathname
  const filePath = path.join(BUILD_DIR, targetPath)
  const fallbackPath = path.join(BUILD_DIR, 'index.html')

  const safePath = path.normalize(filePath)
  if (!safePath.startsWith(BUILD_DIR)) {
    return sendText(res, 403, 'Acesso negado.')
  }

  const pathToServe = fs.existsSync(safePath) && fs.statSync(safePath).isFile() ? safePath : fallbackPath
  if (!fs.existsSync(pathToServe)) {
    return sendText(res, 200, 'Build nao encontrado. Rode "npm run secure" ou "npm run build" antes de iniciar o servidor.')
  }

  const extension = path.extname(pathToServe)
  res.writeHead(200, { 'Content-Type': MIME_TYPES[extension] || 'application/octet-stream' })
  fs.createReadStream(pathToServe).pipe(res)
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`)
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url)
      return
    }
    serveStatic(req, res, url)
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Erro interno do servidor.' })
  }
})

async function startServer() {
  await storage.init()
  server.listen(PORT, () => {
    console.log(`ProcessLab secure server running at http://localhost:${PORT}`)
    console.log(`ProcessLab storage mode: ${storage.mode}`)
    if (storage.mode === 'json-file') {
      console.log(`ProcessLab data directory: ${DATA_DIR}`)
    }
  })
}

if (require.main === module) {
  startServer().catch(error => {
    console.error('Falha ao iniciar o ProcessLab:', error.message || error)
    process.exit(1)
  })
}
