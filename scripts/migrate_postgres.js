const fs = require('fs')
const path = require('path')
const { createStorage, normalizeDataShape, TABLES, LOCAL_USER } = require('../serverStorage')

const DATABASE_URL = String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim()
const DATA_DIR =
  process.env.PROCESSLAB_DATA_DIR ||
  process.env.RAILWAY_VOLUME_MOUNT_PATH ||
  path.join(__dirname, '..', 'data')
const DATA_FILE = path.join(DATA_DIR, 'processlab.json')

async function main() {
  if (!DATABASE_URL) {
    throw new Error('Defina DATABASE_URL ou POSTGRES_URL antes de rodar a migracao.')
  }

  if (!fs.existsSync(DATA_FILE)) {
    throw new Error(`Arquivo de origem nao encontrado: ${DATA_FILE}`)
  }

  const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
  const data = normalizeDataShape(raw)
  const storage = createStorage({
    connectionString: DATABASE_URL,
    dataDir: DATA_DIR,
    localUserId: LOCAL_USER.id,
  })

  try {
    await storage.init()
    await storage.writeSettings(data.settings)

    for (const table of TABLES) {
      const items = Array.isArray(data[table]) ? data[table] : []
      await storage.replace(table, items)
      console.log(`${table}: ${items.length} registro(s) migrado(s).`)
    }

    console.log('Migracao concluida com sucesso para Postgres.')
  } finally {
    await storage.close()
  }
}

main().catch(error => {
  console.error('Falha na migracao para Postgres:', error.message || error)
  process.exit(1)
})
