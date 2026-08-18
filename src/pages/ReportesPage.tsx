import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles, Brain, TrendingUp, Clock, Activity, AlertTriangle,
  Pill, DollarSign, BedDouble, User, RefreshCw, BarChart2, LineChart as LineIcon, FileText,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, Radar,
  FunnelChart, Funnel, LabelList,
  ScatterChart, Scatter, Line, ComposedChart, Legend, ReferenceLine, ZAxis,
  Area, LineChart,
} from 'recharts'
import { FilterBar } from '../components/FilterBar'
import { ReportGeneratorPanel } from '../components/ReportGeneratorPanel'
import { ChartCard, CHART_TOOLTIP, AXIS_TICK, AXIS_LABEL, GRID_STROKE, CHART_COLORS } from '../components/ChartCard'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { type AnalyticsFilters, type AIInsight } from '../services/analytics'
import { getExtendedAnalytics } from '../services/reportGenerator'
import {
  getRoleConfig,
  getTabsForRole,
  getDefaultFiltersForRole,
  type AnalysisTab,
} from '../services/roleAnalytics'
import { ROLE_LABELS } from '../types'

const INSIGHT_ICONS: Record<string, typeof Sparkles> = {
  trending: TrendingUp, clock: Clock, activity: Activity,
  alert: AlertTriangle, pill: Pill, dollar: DollarSign,
  bed: BedDouble, user: User,
}

function InsightCard({ insight }: { insight: AIInsight }) {
  const Icon = INSIGHT_ICONS[insight.icono] ?? Brain
  return (
    <motion.div className={`ai-insight ${insight.categoria}`} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <Icon size={20} color="var(--cyan)" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 600 }}>{insight.titulo}</h4>
            <span className="badge badge-purple">{insight.categoria}</span>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.82rem', margin: '8px 0', lineHeight: 1.5 }}>{insight.descripcion}</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--teal)' }}>💡 {insight.recomendacion}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Confianza IA:</span>
            <div className="confidence-bar" style={{ flex: 1 }}>
              <div className="confidence-fill" style={{ width: `${insight.confianza}%` }} />
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--cyan)', fontWeight: 600 }}>{insight.confianza}%</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

type Tab = AnalysisTab

export function ReportesPage() {
  const { db } = useData()
  const { session } = useAuth()
  const roleConfig = session ? getRoleConfig(session.rol) : null
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    session ? getDefaultFiltersForRole(session) : {},
  )
  const [generating, setGenerating] = useState(false)
  const [tab, setTab] = useState<Tab>(() =>
    session ? getTabsForRole(session.rol)[0] : 'graficas',
  )

  const effectiveFilters = useMemo(() => {
    if (session?.rol === 'medico' && session.medicoId) {
      return { ...filters, medicoId: session.medicoId }
    }
    return filters
  }, [filters, session])

  const data = useMemo(
    () => getExtendedAnalytics(effectiveFilters, session ?? undefined),
    [db, effectiveFilters, session],
  )

  const handleRegenerate = () => {
    setGenerating(true)
    setTimeout(() => setGenerating(false), 1200)
  }

  const radarData = data.frecuenciaEnfermedades.slice(0, 6).map((e) => ({
    enfermedad: e.name.slice(0, 15),
    frecuencia: e.value,
  }))

  const meses = [...new Set(db.citas.map((c) => c.fecha.slice(0, 7)))].sort()

  const tabDefs: { id: Tab; label: string; icon: typeof BarChart2 }[] = [
    { id: 'graficas', label: 'Gráficas analíticas', icon: BarChart2 },
    { id: 'regresion', label: 'Regresión & correlación', icon: LineIcon },
    { id: 'predicciones', label: 'Predicciones IA', icon: Brain },
    { id: 'informes', label: 'Informes formales', icon: FileText },
  ]
  const allowedTabs = session ? getTabsForRole(session.rol) : ['graficas', 'regresion', 'predicciones', 'informes']
  const tabs = tabDefs.filter((t) => allowedTabs.includes(t.id))

  if (!session || !roleConfig) return null

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles color="var(--purple)" /> {roleConfig.pageTitle}
          </h1>
          <p className="page-subtitle">{roleConfig.pageSubtitle}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            <span className="badge badge-purple">{ROLE_LABELS[session.rol]}</span>
            {roleConfig.focusAreas.map((area) => (
              <span key={area} className="badge badge-info">{area}</span>
            ))}
          </div>
        </div>
        <button className="btn btn-ghost" onClick={handleRegenerate} disabled={generating}>
          <RefreshCw size={16} className={generating ? 'spin' : ''} />
          {generating ? 'Recalculando…' : 'Recalcular análisis'}
        </button>
      </div>

      <FilterBar onClear={() => setFilters(getDefaultFiltersForRole(session))}>
        {session.rol !== 'medico' && (
          <select className="select" value={filters.especialidadId ?? ''} onChange={(e) => setFilters({ ...filters, especialidadId: e.target.value || undefined })}>
            <option value="">Especialidad</option>
            {db.especialidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        )}
        {session.rol !== 'medico' && (
          <select className="select" value={filters.medicoId ?? ''} onChange={(e) => setFilters({ ...filters, medicoId: e.target.value || undefined })}>
            <option value="">Médico</option>
            {db.medicos.map((m) => <option key={m.id} value={m.id}>Dr. {m.apellido}</option>)}
          </select>
        )}
        {session.rol === 'medico' && session.medicoId && (
          <span className="badge badge-success" style={{ alignSelf: 'center' }}>
            Mis consultas — Dr. {db.medicos.find((m) => m.id === session.medicoId)?.apellido ?? session.nombre}
          </span>
        )}
        <select className="select" value={filters.mes ?? ''} onChange={(e) => setFilters({ ...filters, mes: e.target.value || undefined })}>
          <option value="">Mes</option>
          {meses.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="select" value={filters.estadoCita ?? ''} onChange={(e) => setFilters({ ...filters, estadoCita: e.target.value || undefined })}>
          <option value="">Estado cita</option>
          <option value="completada">Completada</option>
          <option value="cancelada">Cancelada</option>
          <option value="no_asistio">No asistió</option>
        </select>
      </FilterBar>

      {/* Tabs — evita que se revuelvan gráficas e informes */}
      <div className="report-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`report-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'graficas' && (
        <div className="page-grid grid-2" style={{ marginBottom: 24 }}>
          <ChartCard
            title="Frecuencia de enfermedades (CIE-10)"
            explanation="Compara cuántos diagnósticos se registraron por patología. Sirve para priorizar campañas preventivas y stock clínico."
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.frecuenciaEnfermedades} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 28 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} label={{ value: 'Número de casos', position: 'insideBottom', offset: -14, ...AXIS_LABEL }} />
                <YAxis dataKey="name" type="category" tick={{ ...AXIS_TICK, fontSize: 10 }} width={128} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} casos`, 'Frecuencia']} />
                <Bar dataKey="value" fill="#c48b9f" radius={[0, 8, 8, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Radar de patologías"
            explanation="Muestra las 6 enfermedades más frecuentes en forma radial. Mientras más se aleja del centro, mayor es la incidencia."
          >
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData} margin={{ top: 16, right: 24, bottom: 16, left: 24 }}>
                <PolarGrid stroke="rgba(61,126,166,0.18)" />
                <PolarAngleAxis dataKey="enfermedad" tick={{ fill: '#6b7c8a', fontSize: 10 }} />
                <Radar name="Casos" dataKey="frecuencia" stroke="#6b7ea8" fill="rgba(107,126,168,0.28)" strokeWidth={2} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} casos`, 'Frecuencia']} />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Uso de medicamentos"
            explanation="Distribución de prescripciones por fármaco. Ayuda a detectar los medicamentos de mayor consumo en tratamientos activos."
          >
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={data.usoMedicamentos} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={52} outerRadius={92} paddingAngle={3}>
                  {data.usoMedicamentos.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} prescripciones`, 'Uso']} />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Pacientes con más visitas"
            explanation="Ranking de pacientes según el número de citas. Identifica perfiles de alto contacto que requieren seguimiento continuado."
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.pacientesFrecuentes} margin={{ top: 8, right: 16, left: 8, bottom: 48 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 9 }} angle={-22} textAnchor="end" interval={0} label={{ value: 'Paciente', position: 'insideBottom', offset: -36, ...AXIS_LABEL }} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', offset: 8, ...AXIS_LABEL }} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Visitas']} />
                <Bar dataKey="value" fill="#6bb3a8" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Ocupación hospitalaria"
            explanation="Relación entre camas ocupadas, disponibles y altas recientes. Permite evaluar saturación de hospitalización."
          >
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={data.ocupacionHospitalaria} dataKey="value" nameKey="name" cx="50%" cy="48%" outerRadius={92} paddingAngle={2} label={({ name, value }) => `${name}: ${value}`}>
                  {data.ocupacionHospitalaria.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} camas / altas`, 'Cantidad']} />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Embudo de demanda por especialidad"
            explanation="Ordena las especialidades de mayor a menor volumen de citas. Facilita ver dónde se concentra la demanda hospitalaria."
          >
            <ResponsiveContainer width="100%" height={280}>
              <FunnelChart margin={{ top: 8, right: 80, left: 20, bottom: 8 }}>
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Demanda']} />
                <Funnel dataKey="value" data={data.demandaEspecialidad.slice(0, 6)} isAnimationActive fill="#5b8fb9">
                  <LabelList position="right" fill="#1e3a4c" stroke="none" dataKey="name" />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Gravedad de diagnósticos"
            explanation="Clasifica los diagnósticos en leve, moderada y grave. Prioriza seguimiento clínico y recursos de hospitalización."
          >
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={data.gravedadDiagnosticos} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={48} outerRadius={92} paddingAngle={3} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                  {data.gravedadDiagnosticos.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} casos`, 'Diagnósticos']} />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Citas programadas vs completadas"
            explanation="Compara el total de citas de cada mes con las que sí se atendieron. Mide productividad y cumplimiento de agenda."
          >
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={data.citasVsCompletadas} margin={{ top: 12, right: 16, left: 8, bottom: 32 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
                <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 10 }} label={{ value: 'Mes', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', ...AXIS_LABEL }} />
                <Tooltip contentStyle={CHART_TOOLTIP} />
                <Legend />
                <Bar dataKey="total" name="Programadas" fill="#c5d8e6" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="completadas" name="Completadas" fill="#5b8fb9" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Stock de medicamentos"
            explanation="Inventario actual de los fármacos con menor existencias. Sirve para ordenar compras antes de un desabasto."
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.stockMedicamentos} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 28 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} label={{ value: 'Unidades en inventario', position: 'insideBottom', offset: -14, ...AXIS_LABEL }} />
                <YAxis dataKey="name" type="category" tick={{ ...AXIS_TICK, fontSize: 10 }} width={110} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} unidades`, 'Stock']} />
                <Bar dataKey="value" fill="#d4a574" radius={[0, 8, 8, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Pacientes por sexo"
            explanation="Composición demográfica de la población registrada. Complementa el análisis de edad para perfilar la demanda."
          >
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={data.pacientesPorSexo} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={48} outerRadius={92} paddingAngle={3} label={({ name, value }) => `${name}: ${value}`}>
                  {data.pacientesPorSexo.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} pacientes`, 'Población']} />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}

      {tab === 'regresion' && (
        <div className="page-grid grid-2">
          <ChartCard
            title="Ingresos mensuales y tendencia"
            explanation="Compara los ingresos reales de cada mes con la línea de tendencia. Permite ver si la facturación sube, baja o se mantiene."
          >
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={data.scatterIngresos} margin={{ top: 12, right: 16, left: 12, bottom: 32 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
                <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 10 }} label={{ value: 'Periodo (mes)', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
                <YAxis tick={AXIS_TICK} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} label={{ value: 'Ingresos (MXN)', angle: -90, position: 'insideLeft', offset: 0, ...AXIS_LABEL }} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`$${Number(v).toLocaleString('es-MX')}`, '']} />
                <Legend />
                <Bar dataKey="real" name="Ingresos reales" fill="#5b8fb9" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Line type="monotone" dataKey="regresion" name="Tendencia" stroke="#c48b9f" strokeWidth={2.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Citas por periodo"
            explanation="Cada punto es el volumen de citas de un mes. La línea naranja indica la tendencia de la demanda en el tiempo."
          >
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 12, right: 16, left: 12, bottom: 32 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
                <XAxis dataKey="x" name="Periodo" tick={AXIS_TICK} label={{ value: 'Periodo (número de mes)', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
                <YAxis dataKey="y" name="Citas" tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', ...AXIS_LABEL }} />
                <ZAxis range={[90, 280]} />
                <Tooltip contentStyle={CHART_TOOLTIP} cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Citas por mes" data={data.citasPorMes.map((c, i) => ({ x: i + 1, y: c.value, name: c.name }))} fill="#6bb3a8" />
                {data.citasRegression && (
                  <ReferenceLine
                    segment={[
                      { x: 1, y: data.citasRegression.predict(1) },
                      { x: data.citasPorMes.length, y: data.citasRegression.predict(data.citasPorMes.length) },
                    ]}
                    stroke="#d4a574"
                    strokeWidth={2}
                  />
                )}
              </ScatterChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Serie temporal de citas"
            explanation="Evolución mensual del número de citas. Sirve para detectar picos de demanda y periodos de menor actividad."
          >
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={data.citasPorMes} margin={{ top: 12, right: 16, left: 12, bottom: 32 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
                <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 10 }} label={{ value: 'Mes', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', ...AXIS_LABEL }} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Volumen']} />
                <Area type="monotone" dataKey="value" fill="rgba(107,126,168,0.2)" stroke="#6b7ea8" strokeWidth={2} name="Citas" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Correlación entre indicadores"
            explanation="Indica qué tan relacionadas están dos variables. Un valor cercano a 1 o −1 implica relación fuerte; cercano a 0, relación débil."
          >
            <table className="data-table">
              <thead><tr><th>Variables</th><th>Coeficiente r</th><th>Fuerza</th></tr></thead>
              <tbody>
                {data.correlaciones.map((c) => (
                  <tr key={c.par}>
                    <td>{c.par}</td>
                    <td>{c.r.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${Math.abs(c.r) > 0.7 ? 'badge-success' : Math.abs(c.r) > 0.4 ? 'badge-warning' : 'badge-info'}`}>
                        {Math.abs(c.r) > 0.7 ? 'Fuerte' : Math.abs(c.r) > 0.4 ? 'Moderada' : 'Débil'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ChartCard>
        </div>
      )}

      {tab === 'predicciones' && (
        <>
          <motion.div className="glass-card" style={{ padding: 24, marginBottom: 24 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, color: 'var(--purple)' }}>
              <Brain size={20} /> Predicciones IA — {data.insights.length} insights
            </h3>
            {data.insights.map((ins) => <InsightCard key={ins.id} insight={ins} />)}
          </motion.div>

          <div className="page-grid grid-2">
            <ChartCard
              title="Proyección de ingresos (3 meses)"
              explanation="Últimos 3 meses reales más 3 meses estimados. Permite anticipar tesorería y ajustar tarifas o volumen de servicios."
            >
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={[
                  ...data.costosPorMes.slice(-3).map((c) => ({ name: c.name, valor: c.value })),
                  ...data.forecast.forecast.map((f, i) => ({ name: `Proy. +${i + 1}`, valor: Math.round(f.y) })),
                ]} margin={{ top: 12, right: 16, left: 12, bottom: 32 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
                  <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 10 }} label={{ value: 'Periodo', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
                  <YAxis tick={AXIS_TICK} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} label={{ value: 'Ingresos (MXN)', angle: -90, position: 'insideLeft', ...AXIS_LABEL }} />
                  <Tooltip formatter={(v) => [`$${Number(v).toLocaleString('es-MX')}`, 'Ingresos']} contentStyle={CHART_TOOLTIP} />
                  <Bar dataKey="valor" fill="#8b9dc3" radius={[8, 8, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Riesgo de cancelación y no-asistencia"
              explanation="Porcentaje de citas canceladas y de pacientes que no asistieron. Un valor alto indica pérdida de agenda y de ingresos."
            >
              <div style={{ padding: '12px 8px 8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span>Cancelación</span>
                  <span className={`badge ${data.cancelacionRisk.cancelPct > 10 ? 'badge-danger' : 'badge-success'}`}>{data.cancelacionRisk.cancelPct}%</span>
                </div>
                <div className="confidence-bar" style={{ height: 10, marginBottom: 22 }}>
                  <div className="confidence-fill" style={{ width: `${Math.min(data.cancelacionRisk.cancelPct * 5, 100)}%`, background: data.cancelacionRisk.cancelPct > 10 ? 'var(--danger)' : 'var(--success)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span>No asistió</span>
                  <span className="badge badge-warning">{data.cancelacionRisk.noAsistioPct}%</span>
                </div>
                <div className="confidence-bar" style={{ height: 10 }}>
                  <div className="confidence-fill" style={{ width: `${Math.min(data.cancelacionRisk.noAsistioPct * 5, 100)}%`, background: 'var(--warning)' }} />
                </div>
                <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 18 }}>
                  Clasificación: {data.cancelacionRisk.cancelPct > 15 ? 'Riesgo alto' : data.cancelacionRisk.cancelPct > 8 ? 'Riesgo medio' : 'Riesgo bajo'}
                </p>
              </div>
            </ChartCard>

            <ChartCard
              title="Proyección de citas"
              explanation="Histórico mensual de citas más 3 periodos estimados. Anticipa carga de agenda para médicos y recepción."
            >
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={[
                  ...data.citasPorMes.map((c) => ({ name: c.name, citas: c.value })),
                  ...data.citasForecast.map((f, i) => ({ name: `Proy. +${i + 1}`, citas: Math.round(f.y) })),
                ]} margin={{ top: 12, right: 16, left: 12, bottom: 32 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
                  <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 9 }} label={{ value: 'Mes / periodo proyectado', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
                  <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', ...AXIS_LABEL }} />
                  <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Volumen']} />
                  <Line type="monotone" dataKey="citas" stroke="#5b8fb9" strokeWidth={2.5} dot={{ fill: '#5b8fb9', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Estado de citas"
              explanation="Clasifica las citas según su estatus (programada, completada, cancelada, etc.). Resume el flujo operativo de la agenda."
            >
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={data.estadoCitas} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={48} outerRadius={92} paddingAngle={3} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                    {data.estadoCitas.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Cantidad']} />
                  <Legend verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}

      {tab === 'informes' && <ReportGeneratorPanel filters={effectiveFilters} />}
    </div>
  )
}
