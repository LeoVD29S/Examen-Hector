import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { HeartPulse, Shield, User, Lock, ChevronRight, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getDemoUsers } from '../services/auth'
import { ROLE_LABELS, type UserRole } from '../types'

const ROLE_COLORS: Record<UserRole, string> = {
  administrador: '#3d7ea6',
  medico: '#4a9b8c',
  recepcion: '#6b7ea8',
  enfermeria: '#c4923d',
  analista: '#c48b9f',
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const demoUsers = getDemoUsers()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (login(email, password)) {
      navigate('/')
    } else {
      setError('Credenciales incorrectas')
    }
  }

  const quickLogin = (e: string, p: string) => {
    setEmail(e)
    setPassword(p)
    if (login(e, p)) navigate('/')
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, position: 'relative', overflow: 'hidden',
    }}>
      {/* Background effects */}
      <div style={{
        position: 'absolute', width: 600, height: 600, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(61,126,166,0.08) 0%, transparent 70%)',
        top: '-10%', right: '-5%', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', width: 400, height: 400, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(74,155,140,0.08) 0%, transparent 70%)',
        bottom: '-5%', left: '10%', pointerEvents: 'none',
      }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, maxWidth: 960, width: '100%', alignItems: 'center' }}>
        {/* Left branding */}
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
          <div style={{ marginBottom: 24 }}>
            <HeartPulse size={64} color="var(--cyan)" strokeWidth={1.5} />
          </div>
          <h1 className="brand" style={{ fontSize: '2.2rem', marginBottom: 12 }}>
            SIG-Hospital
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '1rem', lineHeight: 1.6, marginBottom: 24 }}>
            Sistema Integral de Gestión y Análisis Hospitalario.
            Convierte datos clínicos en conocimiento para la toma de decisiones.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {(['Pacientes', 'Citas', 'Diagnósticos', 'IA Analytics'] as const).map((tag) => (
              <span key={tag} className="badge badge-info">{tag}</span>
            ))}
          </div>
        </motion.div>

        {/* Right login form */}
        <motion.div
          className="glass-card"
          style={{ padding: 36 }}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
            <Shield size={20} color="var(--cyan)" />
            <h2 style={{ fontSize: '1.2rem' }}>Acceso seguro</h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label><User size={12} style={{ display: 'inline', marginRight: 4 }} /> Correo</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@sig-hospital.mx" required />
            </div>
            <div className="form-group">
              <label><Lock size={12} style={{ display: 'inline', marginRight: 4 }} /> Contraseña</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: 12 }}>{error}</p>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
              Ingresar <ChevronRight size={16} />
            </button>
          </form>

          <div style={{ marginTop: 28, borderTop: '1px solid var(--border-glow)', paddingTop: 20 }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="var(--purple)" /> Acceso rápido por rol
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {demoUsers.map((u) => (
                <button
                  key={u.email}
                  className="btn btn-ghost"
                  style={{ justifyContent: 'space-between', fontSize: '0.8rem' }}
                  onClick={() => quickLogin(u.email, u.email.includes('admin') ? 'admin123' : u.email.includes('medico') ? 'medico123' : u.email.includes('recep') ? 'recep123' : u.email.includes('enfer') ? 'enfer123' : 'analista123')}
                >
                  <span style={{ color: ROLE_COLORS[u.rol] }}>{ROLE_LABELS[u.rol]}</span>
                  <span style={{ color: 'var(--muted)' }}>{u.nombre}</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
