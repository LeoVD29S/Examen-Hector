import { useState, useMemo } from 'react'
import {
  Users, Stethoscope, Calendar, BedDouble, DollarSign, Activity,
  TrendingUp, AlertTriangle,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area, Legend,
} from 'recharts'
import { KPICard } from '../components/KPICard'
import { FilterBar } from '../components/FilterBar'
import { ChartCard, CHART_TOOLTIP, AXIS_TICK, AXIS_LABEL, GRID_STROKE, CHART_COLORS } from '../components/ChartCard'
import { useData } from '../context/DataContext'
import { runAnalytics, type AnalyticsFilters } from '../services/analytics'

export function DashboardPage() {
  const { db } = useData()
  const [filters, setFilters] = useState<AnalyticsFilters>({})

  const data = useMemo(() => runAnalytics(filters), [db, filters])

  const meses = [...new Set(db.citas.map((c) => c.fecha.slice(0, 7)))].sort()

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Hospitalario</h1>
          <p className="page-subtitle">Indicadores en tiempo real · SIG-Hospital</p>
        </div>
      </div>

      <FilterBar onClear={() => setFilters({})}>
        <select className="select" value={filters.especialidadId ?? ''} onChange={(e) => setFilters({ ...filters, especialidadId: e.target.value || undefined })}>
          <option value="">Todas las especialidades</option>
          {db.especialidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
        <select className="select" value={filters.medicoId ?? ''} onChange={(e) => setFilters({ ...filters, medicoId: e.target.value || undefined })}>
          <option value="">Todos los médicos</option>
          {db.medicos.map((m) => <option key={m.id} value={m.id}>Dr. {m.nombre} {m.apellido}</option>)}
        </select>
        <select className="select" value={filters.mes ?? ''} onChange={(e) => setFilters({ ...filters, mes: e.target.value || undefined })}>
          <option value="">Todos los meses</option>
          {meses.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="select" value={filters.estadoCita ?? ''} onChange={(e) => setFilters({ ...filters, estadoCita: e.target.value || undefined })}>
          <option value="">Estado de cita</option>
          <option value="programada">Programada</option>
          <option value="confirmada">Confirmada</option>
          <option value="completada">Completada</option>
          <option value="cancelada">Cancelada</option>
          <option value="no_asistio">No asistió</option>
        </select>
      </FilterBar>

      <div className="page-grid grid-4" style={{ marginBottom: 24 }}>
        <KPICard title="Pacientes" value={data.kpis.pacientes} icon={Users} />
        <KPICard title="Médicos activos" value={data.kpis.medicos} icon={Stethoscope} color="var(--teal)" />
        <KPICard title="Citas (filtro)" value={data.kpis.citasTotal} icon={Calendar} color="var(--purple)" />
        <KPICard title="Cancelación" value={`${data.kpis.cancelacionPct}%`} icon={AlertTriangle} color="var(--danger)" trend={data.kpis.cancelacionPct > 10 ? '⚠ Sobre umbral' : '✓ Normal'} />
        <KPICard title="Hospitalización" value={data.kpis.hospitalizacionesActivas} icon={BedDouble} color="var(--warning)" />
        <KPICard title="Ingresos" value={`$${data.kpis.ingresos.toLocaleString('es-MX')}`} icon={DollarSign} color="var(--teal)" />
        <KPICard title="Diagnósticos" value={data.kpis.diagnosticos} icon={Activity} />
        <KPICard title="Insights IA" value={data.insights.length} icon={TrendingUp} color="var(--purple)" trend="Análisis activo" />
      </div>

      <div className="page-grid grid-2">
        <ChartCard
          title="Demanda por especialidad"
          explanation="Volumen de citas de cada especialidad. Identifica los servicios con mayor saturación para redistribuir agenda o personal."
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.demandaEspecialidad} margin={{ top: 8, right: 16, left: 8, bottom: 48 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 10 }} angle={-18} textAnchor="end" interval={0} label={{ value: 'Especialidad médica', position: 'insideBottom', offset: -36, ...AXIS_LABEL }} />
              <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', offset: 8, ...AXIS_LABEL }} />
              <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Demanda']} />
              <Bar dataKey="value" fill="#5b8fb9" radius={[8, 8, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Saturación horaria"
          explanation="Cantidad de citas agrupadas por hora del día. Permite ver picos de recepción y horarios con menor carga."
        >
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.saturacionHoraria} margin={{ top: 12, right: 16, left: 8, bottom: 32 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
              <XAxis dataKey="name" tick={AXIS_TICK} label={{ value: 'Hora del día', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
              <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', ...AXIS_LABEL }} />
              <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Carga']} />
              <Area type="monotone" dataKey="value" stroke="#6bb3a8" strokeWidth={2} fill="rgba(107,179,168,0.18)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Estado de citas"
          explanation="Proporción de citas programadas, confirmadas, completadas, canceladas o no asistidas. Resume el resultado operativo de la agenda."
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

        <ChartCard
          title="Ingresos por mes"
          explanation="Evolución mensual de los pagos registrados. Sirve para observar la tendencia financiera del hospital."
        >
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.costosPorMes} margin={{ top: 12, right: 16, left: 12, bottom: 32 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
              <XAxis dataKey="name" tick={AXIS_TICK} label={{ value: 'Mes', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
              <YAxis tick={AXIS_TICK} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} label={{ value: 'Ingresos (MXN)', angle: -90, position: 'insideLeft', ...AXIS_LABEL }} />
              <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`$${Number(v).toLocaleString('es-MX')}`, 'Ingresos']} />
              <Line type="monotone" dataKey="value" stroke="#6b7ea8" strokeWidth={2.5} dot={{ fill: '#6b7ea8', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Citas por día de la semana"
          explanation="Distribución de la agenda entre lunes y domingo. Ayuda a planear turnos de recepción y médicos en los días de mayor afluencia."
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.citasPorDiaSemana} margin={{ top: 8, right: 16, left: 8, bottom: 32 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="name" tick={AXIS_TICK} label={{ value: 'Día de la semana', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
              <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de citas', angle: -90, position: 'insideLeft', offset: 8, ...AXIS_LABEL }} />
              <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Volumen']} />
              <Bar dataKey="value" fill="#6bb3a8" radius={[8, 8, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Médicos con más citas"
          explanation="Carga de agenda por médico. Identifica quién está saturado y dónde conviene redistribuir pacientes."
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.medicosMasDemandados} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 28 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} horizontal={false} />
              <XAxis type="number" tick={AXIS_TICK} label={{ value: 'Número de citas', position: 'insideBottom', offset: -14, ...AXIS_LABEL }} />
              <YAxis dataKey="name" type="category" tick={{ ...AXIS_TICK, fontSize: 10 }} width={90} />
              <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} citas`, 'Carga']} />
              <Bar dataKey="value" fill="#8b9dc3" radius={[0, 8, 8, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Forma de pago"
          explanation="Monto cobrado según efectivo, tarjeta o seguro. Útil para tesorería y convenios con aseguradoras."
        >
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={data.pagosPorMetodo} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={48} outerRadius={92} paddingAngle={3} label={({ name }) => name}>
                {data.pagosPorMetodo.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`$${Number(v).toLocaleString('es-MX')}`, 'Monto']} />
              <Legend verticalAlign="bottom" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Pacientes por grupo de edad"
          explanation="Pirámide etaria de la población atendida. Orienta campañas preventivas (pediatría, adultos, geriatría)."
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.pacientesPorEdad} margin={{ top: 8, right: 16, left: 8, bottom: 32 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="name" tick={AXIS_TICK} label={{ value: 'Grupo de edad (años)', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
              <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: 'Número de pacientes', angle: -90, position: 'insideLeft', offset: 8, ...AXIS_LABEL }} />
              <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [`${v} pacientes`, 'Población']} />
              <Bar dataKey="value" fill="#d4a574" radius={[8, 8, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  )
}
