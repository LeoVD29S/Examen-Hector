import type { Database } from '../types'
import { createSeedDatabase } from './seed'

const DB_KEY = 'sig_hospital_db'
const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

let memory: Database | null = null
let persistTimer: ReturnType<typeof setTimeout> | null = null

function readLocal(): Database | null {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Database
  } catch {
    return null
  }
}

export function loadDatabase(): Database {
  if (memory) return memory
  const local = readLocal()
  if (local) {
    memory = local
    return local
  }
  const seed = createSeedDatabase()
  saveDatabase(seed)
  return seed
}

export function saveDatabase(db: Database): void {
  memory = db
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    /* quota */
  }
  if (!API_URL) return
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    void fetch(`${API_URL}/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: db }),
    }).catch(() => undefined)
  }, 400)
}

export async function hydrateFromApi(): Promise<Database | null> {
  if (!API_URL) return null
  try {
    const res = await fetch(`${API_URL}/state`)
    if (res.status === 404) {
      const current = loadDatabase()
      saveDatabase(current)
      return current
    }
    if (!res.ok) return null
    const payload = await res.json() as { data?: Database }
    if (payload.data) {
      memory = payload.data
      localStorage.setItem(DB_KEY, JSON.stringify(payload.data))
      return payload.data
    }
  } catch {
    return null
  }
  return null
}

export function resetDatabase(): Database {
  const seed = createSeedDatabase()
  saveDatabase(seed)
  return seed
}

export function generateId(prefix: string, db: Database, collection: keyof Database): string {
  const items = db[collection] as { id: string }[]
  const nums = items
    .map((x) => parseInt(x.id.replace(/\D/g, ''), 10))
    .filter((n) => !Number.isNaN(n))
  const next = (nums.length ? Math.max(...nums) : 0) + 1
  return `${prefix}${String(next).padStart(3, '0')}`
}

export function getApiUrl(): string {
  return API_URL
}
