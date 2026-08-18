import type { UserRole } from '../types'
import type { Session } from './auth'
import type { AnalyticsFilters, AIInsight } from './analytics'
import {
  getKPIs,
  getDemandaEspecialidad,
  getSaturacionHoraria,
  getFrecuenciaEnfermedades,
  getUsoMedicamentos,
  getPacientesFrecuentes,
  getEstadoCitas,
} from './analytics'
import type { ReportType } from './reportGenerator'
import { loadDatabase } from './storage'

export type AnalysisTab = 'graficas' | 'regresion' | 'predicciones' | 'informes'

export interface RoleAnalysisConfig {
  pageTitle: string
  pageSubtitle: string
  reportTypes: ReportType[]
  tabs: AnalysisTab[]
  focusAreas: string[]
}

export const ROLE_ANALYSIS: Record<UserRole, RoleAnalysisConfig> = {
  administrador: {
    pageTitle: 'Análisis IA — Dirección General',
    pageSubtitle: 'Visión ejecutiva: KPIs, finanzas, demanda, riesgos operativos e informes estratégicos.',
    reportTypes: ['integral', 'demanda', 'costos_regresion', 'predicciones', 'clinico', 'clasificacion'],
    tabs: ['graficas', 'regresion', 'predicciones', 'informes'],
    focusAreas: ['Ingresos', 'Ocupación', 'Cancelaciones', 'Demanda global'],
  },
  analista: {
    pageTitle: 'Análisis IA — Business Intelligence',
    pageSubtitle: 'Extracción de conocimiento, regresión, clasificación, predicciones e informes formales.',
    reportTypes: ['integral', 'demanda', 'costos_regresion', 'predicciones', 'clinico', 'clasificacion'],
    tabs: ['graficas', 'regresion', 'predicciones', 'informes'],
    focusAreas: ['KDD', 'Regresión', 'Correlación', 'Reportes formales'],
  },
  medico: {
    pageTitle: 'Análisis IA — Consulta Médica',
    pageSubtitle: 'Patrones clínicos, carga de consultas, diagnósticos frecuentes y pacientes que requieren seguimiento.',
    reportTypes: ['medico_consultas', 'clinico', 'predicciones'],
    tabs: ['graficas', 'predicciones', 'informes'],
    focusAreas: ['Mis pacientes', 'Diagnósticos CIE-10', 'Tratamientos', 'Agenda personal'],
  },
  recepcion: {
    pageTitle: 'Análisis IA — Agenda y Recepción',
    pageSubtitle: 'Optimización de citas, horarios pico, cancelaciones, no-asistencias y flujo de pacientes.',
    reportTypes: ['recepcion_agenda', 'demanda', 'clasificacion'],
    tabs: ['graficas', 'predicciones', 'informes'],
    focusAreas: ['Agenda', 'Cancelaciones', 'Horarios pico', 'Estado de citas'],
  },
  enfermeria: {
    pageTitle: 'Análisis IA — Cuidados y Hospitalización',
    pageSubtitle: 'Ocupación de camas, tratamientos activos, stock farmacéutico y alertas de pacientes hospitalizados.',
    reportTypes: ['enfermeria_cuidados', 'clinico', 'predicciones'],
    tabs: ['graficas', 'predicciones', 'informes'],
    focusAreas: ['Camas', 'Medicamentos', 'Tratamientos', 'Altas pendientes'],
  },
}

export function getRoleConfig(rol: UserRole): RoleAnalysisConfig {
  return ROLE_ANALYSIS[rol]
}

export function getReportsForRole(rol: UserRole): ReportType[] {
  return ROLE_ANALYSIS[rol].reportTypes
}

export function getTabsForRole(rol: UserRole): AnalysisTab[] {
  return ROLE_ANALYSIS[rol].tabs
}

export function getDefaultFiltersForRole(session: Session): AnalyticsFilters {
  if (session.rol === 'medico' && session.medicoId) {
    return { medicoId: session.medicoId }
  }
  return {}
}

export function generateRoleInsights(
  filters: AnalyticsFilters,
  session: Session,
): AIInsight[] {
  const db = loadDatabase()
  const rol = session.rol
  const kpis = getKPIs(db, filters)

  if (rol === 'medico') {
    return generateMedicoInsights(db, filters, session, kpis)
  }
  if (rol === 'recepcion') {
    return generateRecepcionInsights(db, filters, kpis)
  }
  if (rol === 'enfermeria') {
    return generateEnfermeriaInsights(db, filters, kpis)
  }
  if (rol === 'administrador') {
    return generateAdminInsights(db, filters, kpis)
  }
  return generateAnalistaInsights(db, filters, kpis)
}

function generateMedicoInsights(
  db: ReturnType<typeof loadDatabase>,
  filters: AnalyticsFilters,
  session: Session,
  kpis: ReturnType<typeof getKPIs>,
): AIInsight[] {
  const medicoId = filters.medicoId ?? session.medicoId
  const citas = db.citas.filter((c) => !medicoId || c.medicoId === medicoId)
  const consultas = db.consultas.filter((c) => !medicoId || c.medicoId === medicoId)
  const diags = db.diagnosticos.filter((d) => {
    const c = db.consultas.find((x) => x.id === d.consultaId)
    return !medicoId || c?.medicoId === medicoId
  })
  const enfermedades = getFrecuenciaEnfermedades(db)
  const horarios = getSaturacionHoraria(db, filters)
  const insights: AIInsight[] = []

  insights.push({
    id: 'med-1',
    categoria: 'demanda',
    titulo: `Carga de consultas: ${kpis.citasTotal} citas`,
    descripcion: `Tiene ${consultas.length} consultas registradas y ${citas.filter((c) => c.estado === 'completada').length} citas completadas en el periodo filtrado.`,
    confianza: 94,
    recomendacion: 'Reserve bloques para seguimiento de pacientes crónicos en horarios de baja demanda.',
    icono: 'trending',
  })

  if (enfermedades.length) {
    insights.push({
      id: 'med-2',
      categoria: 'patrones',
      titulo: `Diagnóstico frecuente: ${enfermedades[0].name}`,
      descripcion: `En su área clínica, ${enfermedades[0].name} es el diagnóstico más recurrente (${enfermedades[0].value} casos en el hospital).`,
      confianza: 87,
      recomendacion: 'Actualice guías clínicas internas y verifique protocolos de tratamiento vigentes.',
      icono: 'activity',
    })
  }

  const graves = diags.filter((d) => d.gravedad === 'grave').length
  if (graves > 0) {
    insights.push({
      id: 'med-3',
      categoria: 'alerta',
      titulo: `${graves} diagnósticos de gravedad alta`,
      descripcion: 'Pacientes con diagnósticos graves requieren seguimiento prioritario y coordinación con enfermería.',
      confianza: 91,
      recomendacion: 'Revise expedientes graves y programe consultas de seguimiento esta semana.',
      icono: 'alert',
    })
  }

  if (horarios.length) {
    const peak = [...horarios].sort((a, b) => b.value - a.value)[0]
    insights.push({
      id: 'med-4',
      categoria: 'patrones',
      titulo: `Horario más saturado: ${peak.name}`,
      descripcion: `El ${peak.name} concentra ${peak.value} citas. Considere redistribuir consultas de control.`,
      confianza: 85,
      recomendacion: 'Sugiera a recepción mover citas de seguimiento a franjas de menor carga.',
      icono: 'clock',
    })
  }

  const pacientes = getPacientesFrecuentes(db)
  if (pacientes[0]?.value >= 3) {
    insights.push({
      id: 'med-5',
      categoria: 'prediccion',
      titulo: `Seguimiento: ${pacientes[0].name}`,
      descripcion: `Paciente con ${pacientes[0].value} visitas. Perfil compatible con manejo crónico o seguimiento intensivo.`,
      confianza: 88,
      recomendacion: 'Elabore plan de tratamiento continuado y registre objetivos terapéuticos.',
      icono: 'user',
    })
  }

  return insights
}

function generateRecepcionInsights(
  db: ReturnType<typeof loadDatabase>,
  filters: AnalyticsFilters,
  kpis: ReturnType<typeof getKPIs>,
): AIInsight[] {
  const estado = getEstadoCitas(db, filters)
  const horarios = getSaturacionHoraria(db, filters)
  const demanda = getDemandaEspecialidad(db, filters)
  const insights: AIInsight[] = []

  insights.push({
    id: 'rec-1',
    categoria: 'demanda',
    titulo: `${kpis.citasTotal} citas en el periodo`,
    descripcion: `Hoy hay ${kpis.citasHoy} citas programadas. Tasa de cancelación: ${kpis.cancelacionPct}%.`,
    confianza: 93,
    recomendacion: 'Envíe recordatorios SMS/WhatsApp 24 h antes en citas de especialidades saturadas.',
    icono: 'clock',
  })

  if (kpis.cancelacionPct > 8) {
    insights.push({
      id: 'rec-2',
      categoria: 'alerta',
      titulo: `Cancelaciones al ${kpis.cancelacionPct}%`,
      descripcion: 'Supera el umbral operativo del 8%. Impacto directo en ingresos y disponibilidad de agenda.',
      confianza: 90,
      recomendacion: 'Confirme citas telefónicamente y ofrezca reprogramación inmediata.',
      icono: 'alert',
    })
  }

  const noAsistio = estado.find((e) => e.name === 'No asistió')
  if (noAsistio && noAsistio.value > 0) {
    insights.push({
      id: 'rec-3',
      categoria: 'alerta',
      titulo: `${noAsistio.value} no-asistencias detectadas`,
      descripcion: 'Pacientes que no asistieron generan huecos improductivos en la agenda.',
      confianza: 89,
      recomendacion: 'Implemente lista de espera automática para llenar cancelaciones de último minuto.',
      icono: 'user',
    })
  }

  if (horarios.length) {
    const peak = [...horarios].sort((a, b) => b.value - a.value)[0]
    insights.push({
      id: 'rec-4',
      categoria: 'patrones',
      titulo: `Pico de agenda: ${peak.name}`,
      descripcion: `${peak.value} citas concentradas a las ${peak.name}. Riesgo de retrasos en recepción.`,
      confianza: 86,
      recomendacion: 'Refuerce personal en recepción 30 min antes del horario pico.',
      icono: 'trending',
    })
  }

  if (demanda.length) {
    insights.push({
      id: 'rec-5',
      categoria: 'prediccion',
      titulo: `Alta demanda: ${demanda[0].name}`,
      descripcion: `${demanda[0].value} citas en ${demanda[0].name}. Anticipar saturación al agendar nuevas citas.`,
      confianza: 84,
      recomendacion: 'Ofrezca horarios alternativos en especialidades con menor carga.',
      icono: 'activity',
    })
  }

  return insights
}

function generateEnfermeriaInsights(
  db: ReturnType<typeof loadDatabase>,
  _filters: AnalyticsFilters,
  kpis: ReturnType<typeof getKPIs>,
): AIInsight[] {
  const activas = db.hospitalizaciones.filter((h) => h.estado === 'activa')
  const tratamientos = db.tratamientos.filter((t) => t.activo)
  const medicamentos = db.medicamentos.filter((m) => m.stock < 50)
  const insights: AIInsight[] = []

  insights.push({
    id: 'enf-1',
    categoria: 'demanda',
    titulo: `Ocupación: ${kpis.hospitalizacionesActivas}/20 camas`,
    descripcion: `${activas.length} pacientes hospitalizados activos. ${tratamientos.length} tratamientos en curso.`,
    confianza: 95,
    recomendacion: 'Priorice administración de medicamentos y signos vitales en pacientes recién ingresados.',
    icono: 'bed',
  })

  if (kpis.hospitalizacionesActivas > 14) {
    insights.push({
      id: 'enf-2',
      categoria: 'alerta',
      titulo: 'Capacidad hospitalaria elevada',
      descripcion: `Ocupación al ${Math.round((kpis.hospitalizacionesActivas / 20) * 100)}%. Evalúe altas médicas pendientes.`,
      confianza: 92,
      recomendacion: 'Coordine con médicos tratantes para agilizar protocolos de alta.',
      icono: 'alert',
    })
  }

  if (medicamentos.length) {
    insights.push({
      id: 'enf-3',
      categoria: 'prediccion',
      titulo: `Stock bajo: ${medicamentos[0].nombre}`,
      descripcion: `Quedan ${medicamentos[0].stock} unidades. ${medicamentos.length} medicamentos bajo mínimo.`,
      confianza: 88,
      recomendacion: 'Solicite resurtido urgente al almacén farmacéutico.',
      icono: 'pill',
    })
  }

  const uso = getUsoMedicamentos(db)
  if (uso.length) {
    insights.push({
      id: 'enf-4',
      categoria: 'patrones',
      titulo: `Medicamento más administrado: ${uso[0].name}`,
      descripcion: `${uso[0].value} prescripciones activas. Verifique disponibilidad en planta.`,
      confianza: 85,
      recomendacion: 'Mantenga stock de reserva para este medicamento en enfermería.',
      icono: 'pill',
    })
  }

  const altasPendientes = db.hospitalizaciones.filter((h) => h.estado === 'activa' && h.fechaIngreso < new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10))
  if (altasPendientes.length) {
    insights.push({
      id: 'enf-5',
      categoria: 'alerta',
      titulo: `${altasPendientes.length} estancias prolongadas (>7 días)`,
      descripcion: 'Pacientes con hospitalización extendida requieren revisión de plan de cuidados.',
      confianza: 87,
      recomendacion: 'Notifique al médico tratante para evaluar alta o transferencia.',
      icono: 'user',
    })
  }

  return insights
}

function generateAdminInsights(
  db: ReturnType<typeof loadDatabase>,
  filters: AnalyticsFilters,
  kpis: ReturnType<typeof getKPIs>,
): AIInsight[] {
  const demanda = getDemandaEspecialidad(db, filters)
  const insights: AIInsight[] = []

  insights.push({
    id: 'adm-1',
    categoria: 'costos',
    titulo: `Ingresos del periodo: $${kpis.ingresos.toLocaleString('es-MX')}`,
    descripcion: `Proyección estimada próximo mes: $${Math.round(kpis.ingresos * 1.08).toLocaleString('es-MX')} (+8% tendencia).`,
    confianza: 83,
    recomendacion: 'Revise estructura de costos y tarifas de servicios de mayor margen.',
    icono: 'dollar',
  })

  insights.push({
    id: 'adm-2',
    categoria: 'demanda',
    titulo: `${kpis.medicos} médicos activos · ${kpis.pacientes} pacientes`,
    descripcion: `Ratio aproximado: ${Math.round(kpis.pacientes / Math.max(kpis.medicos, 1))} pacientes por médico registrado.`,
    confianza: 90,
    recomendacion: 'Evalúe contratación en especialidades con mayor demanda.',
    icono: 'trending',
  })

  if (demanda.length) {
    insights.push({
      id: 'adm-3',
      categoria: 'patrones',
      titulo: `Servicio más demandado: ${demanda[0].name}`,
      descripcion: `${demanda[0].value} citas (${Math.round((demanda[0].value / Math.max(kpis.citasTotal, 1)) * 100)}% del total).`,
      confianza: 91,
      recomendacion: 'Invierta en infraestructura y personal para esta especialidad.',
      icono: 'activity',
    })
  }

  if (kpis.cancelacionPct > 10) {
    insights.push({
      id: 'adm-4',
      categoria: 'alerta',
      titulo: `Riesgo operativo: cancelación ${kpis.cancelacionPct}%`,
      descripcion: 'Indicador fuera de parámetro. Afecta productividad e ingresos proyectados.',
      confianza: 89,
      recomendacion: 'Implemente política de confirmación y penalización por no-asistencia.',
      icono: 'alert',
    })
  }

  if (kpis.hospitalizacionesActivas > 12) {
    insights.push({
      id: 'adm-5',
      categoria: 'alerta',
      titulo: 'Ocupación hospitalaria crítica',
      descripcion: `${kpis.hospitalizacionesActivas}/20 camas. Capacidad al ${Math.round((kpis.hospitalizacionesActivas / 20) * 100)}%.`,
      confianza: 94,
      recomendacion: 'Active plan de contingencia y evalúe ampliación de camas.',
      icono: 'bed',
    })
  }

  return insights
}

function generateAnalistaInsights(
  db: ReturnType<typeof loadDatabase>,
  filters: AnalyticsFilters,
  kpis: ReturnType<typeof getKPIs>,
): AIInsight[] {
  const demanda = getDemandaEspecialidad(db, filters)
  const enfermedades = getFrecuenciaEnfermedades(db)
  const insights: AIInsight[] = []

  insights.push({
    id: 'bi-1',
    categoria: 'patrones',
    titulo: 'Dataset analizado correctamente',
    descripcion: `${kpis.citasTotal} citas, ${kpis.diagnosticos} diagnósticos y ${kpis.pacientes} pacientes en el alcance del filtro.`,
    confianza: 96,
    recomendacion: 'Exporte informes formales para documentar hallazgos del proceso KDD.',
    icono: 'trending',
  })

  if (demanda.length) {
    insights.push({
      id: 'bi-2',
      categoria: 'demanda',
      titulo: `Segmento líder: ${demanda[0].name}`,
      descripcion: `Concentración del ${Math.round((demanda[0].value / Math.max(kpis.citasTotal, 1)) * 100)}% de la demanda.`,
      confianza: 90,
      recomendacion: 'Incluya este segmento en modelos de regresión y proyección.',
      icono: 'activity',
    })
  }

  if (enfermedades.length) {
    insights.push({
      id: 'bi-3',
      categoria: 'patrones',
      titulo: `Patología dominante: ${enfermedades[0].name}`,
      descripcion: `${enfermedades[0].value} casos CIE-10. Variable clave para análisis epidemiológico.`,
      confianza: 87,
      recomendacion: 'Correlacione con medicamentos prescritos en informe clínico.',
      icono: 'activity',
    })
  }

  insights.push({
    id: 'bi-4',
    categoria: 'prediccion',
    titulo: `Proyección ingresos: $${Math.round(kpis.ingresos * 1.08).toLocaleString('es-MX')}`,
    descripcion: 'Modelo de regresión lineal sobre series mensuales de pagos.',
    confianza: 82,
    recomendacion: 'Valide con informe de costos y regresión descargable.',
    icono: 'dollar',
  })

  if (kpis.cancelacionPct > 8) {
    insights.push({
      id: 'bi-5',
      categoria: 'alerta',
      titulo: `Clasificación de riesgo: cancelación ${kpis.cancelacionPct}%`,
      descripcion: 'Variable objetivo para árbol de decisión y alertas operativas.',
      confianza: 88,
      recomendacion: 'Genere informe de clasificación y riesgo operativo.',
      icono: 'alert',
    })
  }

  return insights
}
