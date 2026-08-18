import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, Download, CheckCircle, Clock, Trash2 } from 'lucide-react'
import {
  REPORT_TYPES,
  createAndDownloadReport,
  getSavedReports,
  type ReportType,
  type GeneratedReport,
} from '../services/reportGenerator'
import type { AnalyticsFilters } from '../services/analytics'
import { useAuth } from '../context/AuthContext'
import { getReportsForRole } from '../services/roleAnalytics'

interface Props {
  filters: AnalyticsFilters
}

export function ReportGeneratorPanel({ filters }: Props) {
  const { session } = useAuth()
  const reportTypes = session ? getReportsForRole(session.rol) : []
  const [history, setHistory] = useState<GeneratedReport[]>(() =>
    getSavedReports().filter((r) => !session || r.rol === session.rol || r.generadoPor === session.nombre),
  )
  const [generating, setGenerating] = useState<ReportType | null>(null)
  const [lastGenerated, setLastGenerated] = useState<ReportType | null>(null)

  const handleGenerate = async (tipo: ReportType) => {
    if (!session) return
    setGenerating(tipo)
    setLastGenerated(null)
    await new Promise((r) => setTimeout(r, 800))
    createAndDownloadReport(tipo, filters, session)
    setHistory(getSavedReports())
    setLastGenerated(tipo)
    setGenerating(null)
  }

  const clearHistory = () => {
    localStorage.removeItem('sig_hospital_reports')
    setHistory([])
  }

  return (
    <div>
      <motion.div
        className="glass-card"
        style={{ padding: 24, marginBottom: 24 }}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--cyan)' }}>
          <FileText size={20} /> Generador de Informes Formales
        </h3>
        <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: 20 }}>
          Informes adaptados a su rol ({session?.rol}). Cada uno se descarga por separado en HTML formal
          con logo, folio, KPIs y recomendaciones IA. Use <strong>Ctrl+P → Guardar como PDF</strong>.
        </p>

        <div className="report-grid">
          {reportTypes.map((tipo) => {
            const meta = REPORT_TYPES[tipo]
            const isGenerating = generating === tipo
            const justDone = lastGenerated === tipo

            return (
              <motion.div
                key={tipo}
                className="report-card"
                whileHover={{ y: -3 }}
              >
                <div className="report-card-icon">
                  <FileText size={22} color="var(--cyan)" />
                </div>
                <h4>{meta.titulo.replace('Informe ', '')}</h4>
                <p>{meta.descripcion}</p>
                <span className="report-method">{meta.metodologia.slice(0, 80)}…</span>
                <button
                  className="btn btn-primary report-dl-btn"
                  disabled={!!generating}
                  onClick={() => handleGenerate(tipo)}
                >
                  {isGenerating ? (
                    <>Generando…</>
                  ) : justDone ? (
                    <><CheckCircle size={16} /> Descargado</>
                  ) : (
                    <><Download size={16} /> Generar y descargar</>
                  )}
                </button>
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {history.length > 0 && (
        <motion.div className="glass-card" style={{ padding: 20 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem', color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={18} /> Historial de reportes ({history.length})
            </h3>
            <button className="btn btn-ghost" onClick={clearHistory} style={{ fontSize: '0.78rem' }}>
              <Trash2 size={14} /> Limpiar historial
            </button>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Folio / Tipo</th>
                <th>Título</th>
                <th>Generado por</th>
                <th>Fecha</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.id}>
                  <td><span className="badge badge-info">{r.tipo}</span></td>
                  <td style={{ fontSize: '0.82rem' }}>{r.titulo}</td>
                  <td>{r.generadoPor}</td>
                  <td>{new Date(r.fechaGeneracion).toLocaleString('es-MX')}</td>
                  <td>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                      onClick={() => session && handleGenerate(r.tipo)}
                    >
                      <Download size={12} /> Re-descargar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}
    </div>
  )
}
