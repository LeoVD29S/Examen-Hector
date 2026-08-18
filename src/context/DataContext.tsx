import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import type { Database } from '../types'
import { loadDatabase, saveDatabase, resetDatabase, hydrateFromApi } from '../services/storage'

interface DataContextType {
  db: Database
  refresh: () => void
  updateDb: (updater: (db: Database) => Database) => void
  reset: () => void
}

const DataContext = createContext<DataContextType | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(() => loadDatabase())

  useEffect(() => {
    void hydrateFromApi().then((remote) => {
      if (remote) setDb(remote)
    })
  }, [])

  const refresh = useCallback(() => setDb(loadDatabase()), [])

  const updateDb = useCallback((updater: (db: Database) => Database) => {
    setDb((prev) => {
      const next = updater(prev)
      saveDatabase(next)
      return next
    })
  }, [])

  const reset = useCallback(() => {
    const seed = resetDatabase()
    setDb(seed)
  }, [])

  useEffect(() => {
    const handler = () => refresh()
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [refresh])

  return (
    <DataContext.Provider value={{ db, refresh, updateDb, reset }}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
