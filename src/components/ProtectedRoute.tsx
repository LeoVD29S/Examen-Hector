import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { canAccess } from '../services/auth'

export function ProtectedRoute() {
  const { session } = useAuth()
  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}

export function RoleRoute({ path }: { path: string }) {
  const { session } = useAuth()
  if (!session) return <Navigate to="/login" replace />
  if (!canAccess(session.rol, path)) return <Navigate to="/" replace />
  return <Outlet />
}
