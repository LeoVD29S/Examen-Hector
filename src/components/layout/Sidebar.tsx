import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Users, Stethoscope, Calendar, ClipboardList,
  Activity, Pill, BedDouble, BarChart3, LogOut, HeartPulse, Shield,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { canAccess } from '../../services/auth'
import { ROLE_LABELS } from '../../types'

const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/pacientes', label: 'Pacientes', icon: Users },
  { path: '/medicos', label: 'Médicos', icon: Stethoscope },
  { path: '/citas', label: 'Citas', icon: Calendar },
  { path: '/consultas', label: 'Consultas', icon: ClipboardList },
  { path: '/diagnosticos', label: 'Diagnósticos', icon: Activity },
  { path: '/tratamientos', label: 'Tratamientos', icon: Pill },
  { path: '/hospitalizacion', label: 'Hospitalización', icon: BedDouble },
  { path: '/reportes', label: 'Análisis IA', icon: BarChart3 },
]

export function Sidebar() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  if (!session) return null

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside style={{
      width: 260, minHeight: '100vh', padding: '24px 16px',
      background: '#fff', borderRight: '1px solid var(--border-glow)',
      display: 'flex', flexDirection: 'column', position: 'fixed', left: 0, top: 0, zIndex: 100,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32, padding: '0 8px' }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'var(--cyan)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <HeartPulse size={24} color="#fff" />
        </div>
        <div>
          <h1 className="brand" style={{ fontSize: '0.95rem', lineHeight: 1.2 }}>SIG-Hospital</h1>
          <p style={{ fontSize: '0.65rem', color: 'var(--muted)' }}>Sistema Integral de Gestión</p>
        </div>
      </div>

      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {NAV.filter((item) => canAccess(session.rol, item.path)).map((item, i) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 14px', borderRadius: 10,
              color: isActive ? 'var(--cyan)' : 'var(--muted)',
              background: isActive ? '#e8f1f6' : 'transparent',
              border: isActive ? '1px solid #cfe0ea' : '1px solid transparent',
              fontSize: '0.85rem', fontWeight: isActive ? 600 : 400,
              transition: 'all 0.2s',
            })}
          >
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <item.icon size={18} />
            </motion.div>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ borderTop: '1px solid var(--border-glow)', paddingTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', marginBottom: 8 }}>
          <Shield size={16} color="var(--teal)" />
          <div>
            <p style={{ fontSize: '0.8rem', fontWeight: 600 }}>{session.nombre}</p>
            <p style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>{ROLE_LABELS[session.rol]}</p>
          </div>
        </div>
        <button className="btn btn-ghost" onClick={handleLogout} style={{ width: '100%', justifyContent: 'center' }}>
          <LogOut size={16} /> Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
