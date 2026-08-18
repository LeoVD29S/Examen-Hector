import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface FilterBarProps {
  children: ReactNode
  onClear?: () => void
}

export function FilterBar({ children, onClear }: FilterBarProps) {
  return (
    <motion.div
      className="glass-card filter-bar"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
    >
      {children}
      {onClear && (
        <button className="btn btn-ghost" onClick={onClear} style={{ marginLeft: 'auto' }}>
          Limpiar filtros
        </button>
      )}
    </motion.div>
  )
}
