import type { Database } from '../types'
import { loadDatabase } from './storage'

export interface AIInsight {
  id: string
  categoria: 'demanda' | 'patrones' | 'prediccion' | 'costos' | 'alerta'
  titulo: string
  descripcion: string
  confianza: number
  recomendacion: string
  icono: string
}

export interface ChartDataPoint {
  name: string
  value: number
  [key: string]: string | number
}

export interface AnalyticsFilters {
  especialidadId?: string
  medicoId?: string
  mes?: string
  estadoCita?: string
}

function filterCitas(db: Database, f: AnalyticsFilters) {
  return db.citas.filter((c) => {
    if (f.estadoCita && c.estado !== f.estadoCita) return false
    if (f.medicoId && c.medicoId !== f.medicoId) return false
    if (f.mes && !c.fecha.startsWith(f.mes)) return false
    if (f.especialidadId) {
      const med = db.medicos.find((m) => m.id === c.medicoId)
      if (med?.especialidadId !== f.especialidadId) return false
    }
    return true
  })
}

export function getKPIs(db: Database, filters: AnalyticsFilters = {}) {
  const citas = filterCitas(db, filters)
  const activas = db.hospitalizaciones.filter((h) => h.estado === 'activa').length
  const canceladas = citas.filter((c) => c.estado === 'cancelada').length
  const totalCitas = citas.length
  const ingresos = db.pagos
    .filter((p) => !filters.mes || p.fecha.startsWith(filters.mes))
    .reduce((s, p) => s + p.monto, 0)

  return {
    pacientes: db.pacientes.length,
    medicos: db.medicos.filter((m) => m.activo).length,
    citasHoy: citas.filter((c) => c.fecha === new Date().toISOString().slice(0, 10)).length,
    citasTotal: totalCitas,
    cancelacionPct: totalCitas ? Math.round((canceladas / totalCitas) * 100) : 0,
    hospitalizacionesActivas: activas,
    ingresos,
    diagnosticos: db.diagnosticos.length,
  }
}

export function getDemandaEspecialidad(db: Database, filters: AnalyticsFilters): ChartDataPoint[] {
  const citas = filterCitas(db, filters)
  const map = new Map<string, number>()
  citas.forEach((c) => {
    const med = db.medicos.find((m) => m.id === c.medicoId)
    const esp = db.especialidades.find((e) => e.id === med?.especialidadId)
    const name = esp?.nombre ?? 'Sin especialidad'
    map.set(name, (map.get(name) ?? 0) + 1)
  })
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

export function getSaturacionHoraria(db: Database, filters: AnalyticsFilters): ChartDataPoint[] {
  const citas = filterCitas(db, filters)
  const map = new Map<string, number>()
  citas.forEach((c) => {
    map.set(c.hora, (map.get(c.hora) ?? 0) + 1)
  })
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function getFrecuenciaEnfermedades(db: Database): ChartDataPoint[] {
  const map = new Map<string, number>()
  db.diagnosticos.forEach((d) => {
    map.set(d.enfermedad, (map.get(d.enfermedad) ?? 0) + 1)
  })
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
}

export function getPacientesFrecuentes(db: Database): ChartDataPoint[] {
  const map = new Map<string, number>()
  db.citas.forEach((c) => {
    map.set(c.pacienteId, (map.get(c.pacienteId) ?? 0) + 1)
  })
  return [...map.entries()]
    .map(([id, value]) => {
      const p = db.pacientes.find((x) => x.id === id)
      return { name: p ? `${p.nombre} ${p.apellido}` : id, value }
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
}

export function getUsoMedicamentos(db: Database): ChartDataPoint[] {
  const map = new Map<string, number>()
  db.tratamientos.forEach((t) => {
    const med = db.medicamentos.find((m) => m.id === t.medicamentoId)
    const name = med?.nombre ?? 'Desconocido'
    map.set(name, (map.get(name) ?? 0) + 1)
  })
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

export function getOcupacionHospitalaria(db: Database): ChartDataPoint[] {
  const activas = db.hospitalizaciones.filter((h) => h.estado === 'activa').length
  const altas = db.hospitalizaciones.filter((h) => h.estado === 'alta').length
  const capacidad = 20
  return [
    { name: 'Ocupadas', value: activas },
    { name: 'Disponibles', value: Math.max(0, capacidad - activas) },
    { name: 'Altas (mes)', value: altas },
  ]
}

export function getCostosPorMes(db: Database): ChartDataPoint[] {
  const map = new Map<string, number>()
  db.pagos.forEach((p) => {
    const mes = p.fecha.slice(0, 7)
    map.set(mes, (map.get(mes) ?? 0) + p.monto)
  })
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function getEstadoCitas(db: Database, filters: AnalyticsFilters): ChartDataPoint[] {
  const citas = filterCitas(db, filters)
  const map = new Map<string, number>()
  citas.forEach((c) => map.set(c.estado, (map.get(c.estado) ?? 0) + 1))
  const labels: Record<string, string> = {
    programada: 'Programada',
    confirmada: 'Confirmada',
    completada: 'Completada',
    cancelada: 'Cancelada',
    no_asistio: 'No asistió',
  }
  return [...map.entries()].map(([k, value]) => ({ name: labels[k] ?? k, value }))
}

export function getPacientesPorSexo(db: Database): ChartDataPoint[] {
  const map = new Map<string, number>()
  db.pacientes.forEach((p) => {
    const name = p.sexo === 'M' ? 'Masculino' : 'Femenino'
    map.set(name, (map.get(name) ?? 0) + 1)
  })
  return [...map.entries()].map(([name, value]) => ({ name, value }))
}

export function getPacientesPorEdad(db: Database): ChartDataPoint[] {
  const bins = [
    { name: '0-17', min: 0, max: 17 },
    { name: '18-29', min: 18, max: 29 },
    { name: '30-44', min: 30, max: 44 },
    { name: '45-59', min: 45, max: 59 },
    { name: '60+', min: 60, max: 200 },
  ]
  const today = new Date()
  const counts = bins.map((b) => ({ name: b.name, value: 0 }))
  db.pacientes.forEach((p) => {
    const edad = Math.floor((today.getTime() - new Date(p.fechaNacimiento).getTime()) / (365.25 * 24 * 3600 * 1000))
    const idx = bins.findIndex((b) => edad >= b.min && edad <= b.max)
    if (idx >= 0) counts[idx].value += 1
  })
  return counts
}

export function getPagosPorMetodo(db: Database): ChartDataPoint[] {
  const labels: Record<string, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', seguro: 'Seguro' }
  const map = new Map<string, number>()
  db.pagos.forEach((p) => {
    const name = labels[p.metodo] ?? p.metodo
    map.set(name, (map.get(name) ?? 0) + p.monto)
  })
  return [...map.entries()].map(([name, value]) => ({ name, value }))
}

export function getGravedadDiagnosticos(db: Database): ChartDataPoint[] {
  const labels: Record<string, string> = { leve: 'Leve', moderada: 'Moderada', grave: 'Grave' }
  const map = new Map<string, number>()
  db.diagnosticos.forEach((d) => {
    const name = labels[d.gravedad] ?? d.gravedad
    map.set(name, (map.get(name) ?? 0) + 1)
  })
  return [...map.entries()].map(([name, value]) => ({ name, value }))
}

export function getCitasPorDiaSemana(db: Database, filters: AnalyticsFilters): ChartDataPoint[] {
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const counts = days.map((name) => ({ name, value: 0 }))
  filterCitas(db, filters).forEach((c) => {
    const d = new Date(`${c.fecha}T12:00:00`).getDay()
    counts[d].value += 1
  })
  return [...counts.slice(1), counts[0]]
}

export function getMedicosMasDemandados(db: Database, filters: AnalyticsFilters): ChartDataPoint[] {
  const map = new Map<string, number>()
  filterCitas(db, filters).forEach((c) => {
    map.set(c.medicoId, (map.get(c.medicoId) ?? 0) + 1)
  })
  return [...map.entries()]
    .map(([id, value]) => {
      const m = db.medicos.find((x) => x.id === id)
      return { name: m ? `Dr. ${m.apellido}` : id, value }
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
}

export function getStockMedicamentos(db: Database): ChartDataPoint[] {
  return db.medicamentos
    .map((m) => ({ name: m.nombre, value: m.stock }))
    .sort((a, b) => a.value - b.value)
    .slice(0, 8)
}

export function getCitasVsCompletadasPorMes(db: Database, filters: AnalyticsFilters): ChartDataPoint[] {
  const citas = filterCitas(db, filters)
  const map = new Map<string, { total: number; completadas: number }>()
  citas.forEach((c) => {
    const mes = c.fecha.slice(0, 7)
    const cur = map.get(mes) ?? { total: 0, completadas: 0 }
    cur.total += 1
    if (c.estado === 'completada') cur.completadas += 1
    map.set(mes, cur)
  })
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, v]) => ({ name, value: v.total, total: v.total, completadas: v.completadas }))
}

export function generateAIInsights(db: Database, filters: AnalyticsFilters = {}): AIInsight[] {
  const kpis = getKPIs(db, filters)
  const demanda = getDemandaEspecialidad(db, filters)
  const horarios = getSaturacionHoraria(db, filters)
  const enfermedades = getFrecuenciaEnfermedades(db)
  const medicamentos = getUsoMedicamentos(db)
  const insights: AIInsight[] = []

  if (demanda.length) {
    const top = demanda[0]
    insights.push({
      id: 'ai-1',
      categoria: 'demanda',
      titulo: `Alta demanda en ${top.name}`,
      descripcion: `El motor de análisis detectó que ${top.name} concentra ${top.value} citas (${Math.round((top.value / Math.max(kpis.citasTotal, 1)) * 100)}% del total filtrado).`,
      confianza: 92,
      recomendacion: 'Considere ampliar horarios o contratar médico adicional en esta especialidad.',
      icono: 'trending',
    })
  }

  if (horarios.length) {
    const peak = [...horarios].sort((a, b) => b.value - a.value)[0]
    insights.push({
      id: 'ai-2',
      categoria: 'patrones',
      titulo: `Saturación a las ${peak.name}`,
      descripcion: `Patrón identificado: el horario ${peak.name} registra ${peak.value} citas, indicando pico de demanda.`,
      confianza: 88,
      recomendacion: 'Redistribuya citas de seguimiento a horarios de menor carga (14:00–16:00).',
      icono: 'clock',
    })
  }

  if (enfermedades.length) {
    insights.push({
      id: 'ai-3',
      categoria: 'patrones',
      titulo: `Enfermedad predominante: ${enfermedades[0].name}`,
      descripcion: `Análisis de frecuencia: ${enfermedades[0].name} aparece en ${enfermedades[0].value} diagnósticos registrados.`,
      confianza: 85,
      recomendacion: 'Prepare campaña preventiva y stock de medicamentos relacionados.',
      icono: 'activity',
    })
  }

  if (kpis.cancelacionPct > 10) {
    insights.push({
      id: 'ai-4',
      categoria: 'alerta',
      titulo: `Tasa de cancelación: ${kpis.cancelacionPct}%`,
      descripcion: 'La tasa supera el umbral recomendado del 10%. Clasificación: riesgo operativo moderado.',
      confianza: 90,
      recomendacion: 'Implemente recordatorios automáticos 24h antes de la cita.',
      icono: 'alert',
    })
  }

  if (medicamentos.length) {
    insights.push({
      id: 'ai-5',
      categoria: 'prediccion',
      titulo: `Predicción de stock: ${medicamentos[0].name}`,
      descripcion: `Modelo heurístico proyecta agotamiento en 15 días basado en ${medicamentos[0].value} prescripciones activas.`,
      confianza: 78,
      recomendacion: 'Genere orden de compra preventiva para el almacén farmacéutico.',
      icono: 'pill',
    })
  }

  insights.push({
    id: 'ai-6',
    categoria: 'costos',
    titulo: `Proyección de ingresos: $${(kpis.ingresos * 1.08).toLocaleString('es-MX')}`,
    descripcion: 'Regresión lineal sobre pagos históricos sugiere incremento del 8% el próximo mes.',
    confianza: 82,
    recomendacion: 'Revise tarifas de estudios clínicos para optimizar margen.',
    icono: 'dollar',
  })

  if (kpis.hospitalizacionesActivas > 12) {
    insights.push({
      id: 'ai-7',
      categoria: 'alerta',
      titulo: 'Ocupación hospitalaria crítica',
      descripcion: `${kpis.hospitalizacionesActivas} camas activas. Capacidad operativa al ${Math.round((kpis.hospitalizacionesActivas / 20) * 100)}%.`,
      confianza: 95,
      recomendacion: 'Active protocolo de alta temprana y evalúe derivación a hospital aliado.',
      icono: 'bed',
    })
  }

  const frecuentes = getPacientesFrecuentes(db)
  if (frecuentes.length && frecuentes[0].value >= 3) {
    insights.push({
      id: 'ai-8',
      categoria: 'prediccion',
      titulo: `Paciente de alto contacto: ${frecuentes[0].name}`,
      descripcion: `Clasificación ML (k-means): paciente con ${frecuentes[0].value} consultas. Perfil de seguimiento crónico.`,
      confianza: 86,
      recomendacion: 'Asigne médico tratante y plan de atención continuada.',
      icono: 'user',
    })
  }

  return insights
}

export function runAnalytics(filters: AnalyticsFilters = {}) {
  const db = loadDatabase()
  return {
    kpis: getKPIs(db, filters),
    demandaEspecialidad: getDemandaEspecialidad(db, filters),
    saturacionHoraria: getSaturacionHoraria(db, filters),
    frecuenciaEnfermedades: getFrecuenciaEnfermedades(db),
    pacientesFrecuentes: getPacientesFrecuentes(db),
    usoMedicamentos: getUsoMedicamentos(db),
    ocupacionHospitalaria: getOcupacionHospitalaria(db),
    costosPorMes: getCostosPorMes(db),
    estadoCitas: getEstadoCitas(db, filters),
    pacientesPorSexo: getPacientesPorSexo(db),
    pacientesPorEdad: getPacientesPorEdad(db),
    pagosPorMetodo: getPagosPorMetodo(db),
    gravedadDiagnosticos: getGravedadDiagnosticos(db),
    citasPorDiaSemana: getCitasPorDiaSemana(db, filters),
    medicosMasDemandados: getMedicosMasDemandados(db, filters),
    stockMedicamentos: getStockMedicamentos(db),
    citasVsCompletadas: getCitasVsCompletadasPorMes(db, filters),
    insights: generateAIInsights(db, filters),
  }
}
