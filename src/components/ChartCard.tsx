import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface ChartCardProps {
  title: string
  explanation: string
  children: ReactNode
  height?: number
}

export function ChartCard({ title, explanation, children }: ChartCardProps) {
  return (
    <motion.div
      className="glass-card chart-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <h3 className="chart-title">{title}</h3>
      <p className="chart-explain">{explanation}</p>
      <div className="chart-body">{children}</div>
    </motion.div>
  )
}

export const CHART_TOOLTIP = {
  background: '#ffffff',
  border: '1px solid #dce6ee',
  borderRadius: 10,
  color: '#1e3a4c',
  fontSize: 12,
  boxShadow: '0 8px 24px rgba(30, 58, 76, 0.08)',
}

export const AXIS_TICK = { fill: '#6b7c8a', fontSize: 11 }
export const AXIS_LABEL = { fill: '#3d7ea6', fontSize: 12, fontWeight: 600 }
export const GRID_STROKE = 'rgba(61, 126, 166, 0.12)'

export const CHART_COLORS = ['#5b8fb9', '#6bb3a8', '#8b9dc3', '#d4a574', '#c48b9f', '#7cb89a', '#7aa8c4', '#c97b7b']
