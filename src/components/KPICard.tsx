import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'

interface KPICardProps {
  title: string
  value: string | number
  icon: LucideIcon
  trend?: string
  color?: string
}

export function KPICard({ title, value, icon: Icon, trend, color = 'var(--cyan)' }: KPICardProps) {
  return (
    <motion.div
      className="glass-card pulse-glow"
      style={{ padding: '20px 24px' }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ color: 'var(--muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {title}
          </p>
          <p className="kpi-value" style={{ marginTop: 8 }}>{value}</p>
          {trend && (
            <p style={{ color: 'var(--teal)', fontSize: '0.75rem', marginTop: 6 }}>{trend}</p>
          )}
        </div>
        <div style={{
          width: 48, height: 48, borderRadius: 12,
          background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={24} color={color} />
        </div>
      </div>
    </motion.div>
  )
}
