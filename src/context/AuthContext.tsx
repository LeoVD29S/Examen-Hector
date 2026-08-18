import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import type { Session } from '../services/auth'
import { getSession, login as authLogin, logout as authLogout } from '../services/auth'

interface AuthContextType {
  session: Session | null
  login: (email: string, password: string) => boolean
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => getSession())

  const login = useCallback((email: string, password: string) => {
    const s = authLogin(email, password)
    if (s) {
      setSession(s)
      return true
    }
    return false
  }, [])

  const logout = useCallback(() => {
    authLogout()
    setSession(null)
  }, [])

  return (
    <AuthContext.Provider value={{ session, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
