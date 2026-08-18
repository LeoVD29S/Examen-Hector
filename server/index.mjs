import { Pool } from 'pg'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,PUT,OPTIONS',
  'Content-Type': 'application/json',
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
  max: 4,
})

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS hospital_state (
      id INTEGER PRIMARY KEY DEFAULT 1,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
}

async function getState() {
  await ensureTable()
  const res = await pool.query('SELECT data FROM hospital_state WHERE id = 1')
  return res.rows[0]?.data ?? null
}

async function putState(data) {
  await ensureTable()
  await pool.query(
    `INSERT INTO hospital_state (id, data, updated_at)
     VALUES (1, $1::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
    [JSON.stringify(data)],
  )
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: CORS,
    body: JSON.stringify(body),
  }
}

export async function handler(event) {
  const method = event.requestContext?.http?.method || event.httpMethod || 'GET'
  const path = event.rawPath || event.path || '/'

  if (method === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' }

  try {
    if (method === 'GET' && (path === '/' || path === '/state' || path.endsWith('/state'))) {
      const data = await getState()
      if (!data) return json(404, { error: 'empty' })
      return json(200, { data })
    }

    if (method === 'PUT' && (path === '/' || path === '/state' || path.endsWith('/state'))) {
      const raw = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body) : '{}'
      const parsed = JSON.parse(raw)
      const data = parsed.data ?? parsed
      if (!data || typeof data !== 'object') return json(400, { error: 'invalid payload' })
      await putState(data)
      return json(200, { ok: true })
    }

    return json(404, { error: 'not found' })
  } catch (err) {
    console.error(err)
    return json(500, { error: 'server_error', message: String(err.message || err) })
  }
}

if (process.env.RUN_LOCAL === '1') {
  const http = await import('node:http')
  const port = Number(process.env.PORT || 8080)
  http.createServer(async (req, res) => {
    const chunks = []
    for await (const c of req) chunks.push(c)
    const result = await handler({
      requestContext: { http: { method: req.method } },
      rawPath: req.url?.split('?')[0],
      body: Buffer.concat(chunks).toString('utf8'),
    })
    res.writeHead(result.statusCode, result.headers)
    res.end(result.body)
  }).listen(port, () => console.log(`API local in :${port}`))
}
