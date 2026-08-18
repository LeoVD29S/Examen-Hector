import type { User, UserRole } from '../types'
import { loadDatabase } from './storage'

const SESSION_KEY = 'sig_hospital_session'

export interface Session {
  userId: string
  rol: UserRole
  nombre: string
  email: string
  medicoId?: string
}

export function login(email: string, password: string): Session | null {
  const db = loadDatabase()
  const user = db.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
  )
  if (!user) return null
  const session: Session = {
    userId: user.id,
    rol: user.rol,
    nombre: user.nombre,
    email: user.email,
    medicoId: user.medicoId,
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function logout(): void {
  localStorage.removeItem(SESSION_KEY)
}

export function getSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

export function canAccess(rol: UserRole, path: string): boolean {
  const routes: Record<UserRole, string[]> = {
    administrador: ['*'],
    medico: ['/', '/pacientes', '/medicos', '/citas', '/consultas', '/diagnosticos', '/tratamientos', '/hospitalizacion', '/reportes'],
    recepcion: ['/', '/pacientes', '/medicos', '/citas', '/reportes'],
    enfermeria: ['/', '/pacientes', '/hospitalizacion', '/tratamientos', '/reportes'],
    analista: ['/', '/reportes'],
  }
  const allowed = routes[rol]
  if (allowed.includes('*')) return true
  return allowed.some((r) => path === r || (r !== '/' && path.startsWith(r)))
}

export function getDemoUsers(): Pick<User, 'email' | 'rol' | 'nombre'>[] {
  return loadDatabase().users.map(({ email, rol, nombre }) => ({ email, rol, nombre }))
}
