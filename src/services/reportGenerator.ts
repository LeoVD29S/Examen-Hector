import type { AnalyticsFilters, AIInsight } from './analytics'
import { runAnalytics } from './analytics'
import type { Session } from './auth'
import { loadDatabase } from './storage'
import { linearRegression, forecastNext, type RegressionResult } from './regression'
import { generateRoleInsights } from './roleAnalytics'

export type ReportType =
  | 'integral'
  | 'demanda'
  | 'costos_regresion'
  | 'predicciones'
  | 'clinico'
  | 'clasificacion'
  | 'medico_consultas'
  | 'recepcion_agenda'
  | 'enfermeria_cuidados'

export interface GeneratedReport {
  id: string
  tipo: ReportType
  titulo: string
  fechaGeneracion: string
  filtros: AnalyticsFilters
  generadoPor: string
  rol: string
}

const REPORTS_KEY = 'sig_hospital_reports'

export const REPORT_TYPES: Record<ReportType, { titulo: string; descripcion: string; metodologia: string }> = {
  integral: {
    titulo: 'Informe Integral de Gestión Hospitalaria',
    descripcion: 'Consolidado ejecutivo con KPIs, patrones, predicciones y recomendaciones IA.',
    metodologia: 'KDD (Knowledge Discovery in Databases): selección, preprocesamiento, transformación, minería, evaluación e interpretación.',
  },
  demanda: {
    titulo: 'Informe de Demanda y Saturación de Servicios',
    descripcion: 'Análisis descriptivo de demanda por especialidad, horarios pico y distribución de citas.',
    metodologia: 'Análisis descriptivo, frecuencias, distribución temporal y segmentación por especialidad médica.',
  },
  costos_regresion: {
    titulo: 'Informe Financiero con Regresión Lineal',
    descripcion: 'Proyección de ingresos mediante regresión lineal sobre series mensuales de pagos.',
    metodologia: 'Regresión lineal simple (mínimos cuadrados), coeficiente R², proyección a 3 periodos.',
  },
  predicciones: {
    titulo: 'Informe Predictivo e Inteligencia Artificial',
    descripcion: 'Predicciones de demanda, stock farmacéutico, ingresos y clasificación de riesgos.',
    metodologia: 'Modelos heurísticos, regresión y clasificación por umbrales.',
  },
  clinico: {
    titulo: 'Informe Clínico-Epidemiológico',
    descripcion: 'Frecuencia de enfermedades, medicamentos prescritos y pacientes de alto contacto.',
    metodologia: 'Análisis de frecuencia (CIE-10), reglas de asociación medicamento-diagnóstico, perfilamiento de pacientes.',
  },
  clasificacion: {
    titulo: 'Informe de Clasificación y Riesgo Operativo',
    descripcion: 'Clasificación de riesgo de cancelación, ocupación hospitalaria y alertas operativas.',
    metodologia: 'Árbol de decisión simplificado, umbrales clínicos-administrativos, matriz de correlación.',
  },
  medico_consultas: {
    titulo: 'Informe Médico — Consultas y Seguimiento de Pacientes',
    descripcion: 'Carga de consultas, diagnósticos frecuentes, pacientes crónicos y recomendaciones clínicas IA.',
    metodologia: 'Análisis de frecuencia CIE-10, perfilamiento de pacientes y detección de patrones clínicos.',
  },
  recepcion_agenda: {
    titulo: 'Informe de Recepción — Agenda y Flujo de Citas',
    descripcion: 'Estado de citas, horarios pico, cancelaciones, no-asistencias y optimización de agenda.',
    metodologia: 'Análisis descriptivo temporal, clasificación de riesgo de cancelación y distribución horaria.',
  },
  enfermeria_cuidados: {
    titulo: 'Informe de Enfermería — Cuidados y Hospitalización',
    descripcion: 'Ocupación de camas, tratamientos activos, stock farmacéutico y alertas de pacientes.',
    metodologia: 'Monitoreo de indicadores clínicos-operativos, alertas de stock y análisis de estancias.',
  },
}

export function getSavedReports(): GeneratedReport[] {
  try {
    return JSON.parse(localStorage.getItem(REPORTS_KEY) ?? '[]') as GeneratedReport[]
  } catch {
    return []
  }
}

function saveReportMeta(report: GeneratedReport) {
  const list = getSavedReports()
  list.unshift(report)
  localStorage.setItem(REPORTS_KEY, JSON.stringify(list.slice(0, 20)))
}

function filterLabel(filters: AnalyticsFilters, db: ReturnType<typeof loadDatabase>): string {
  const parts: string[] = []
  if (filters.especialidadId) {
    const e = db.especialidades.find((x) => x.id === filters.especialidadId)
    if (e) parts.push(`Especialidad: ${e.nombre}`)
  }
  if (filters.medicoId) {
    const m = db.medicos.find((x) => x.id === filters.medicoId)
    if (m) parts.push(`Médico: Dr. ${m.apellido}`)
  }
  if (filters.mes) parts.push(`Periodo: ${filters.mes}`)
  if (filters.estadoCita) parts.push(`Estado cita: ${filters.estadoCita}`)
  return parts.length ? parts.join(' · ') : 'Sin filtros (datos completos)'
}

function logoSvg(): string {
  return `<svg width="56" height="56" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <rect width="64" height="64" rx="14" fill="#0a4d6e"/>
    <path d="M32 14v36M20 26h24" stroke="#00d4ff" stroke-width="4" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="22" stroke="#00e5c0" stroke-width="2" fill="none" opacity="0.6"/>
  </svg>`
}

function buildRegressionSection(): { html: string; reg: RegressionResult | null } {
  const costos = runAnalytics().costosPorMes
  const points = costos.map((c, i) => ({ x: i + 1, y: c.value, label: c.name }))
  const reg = linearRegression(points)
  const forecast = forecastNext(points, 3)

  let html = `<h2>3. Análisis de Regresión Lineal — Ingresos</h2>`
  if (!reg) {
    html += `<p>Datos insuficientes para regresión (mínimo 2 periodos).</p>`
    return { html, reg: null }
  }

  html += `
    <table class="data">
      <tr><th>Modelo</th><td>${reg.equation}</td></tr>
      <tr><th>R² (bondad de ajuste)</th><td>${(reg.r2 * 100).toFixed(2)}%</td></tr>
      <tr><th>MSE (error cuadrático medio)</th><td>${reg.mse.toFixed(2)}</td></tr>
      <tr><th>MAE (error absoluto medio)</th><td>${reg.mae.toFixed(2)}</td></tr>
      <tr><th>Interpretación</th><td>${reg.interpretation}</td></tr>
      <tr><th>Pendiente (β₁)</th><td>${reg.slope.toFixed(2)}</td></tr>
      <tr><th>Intercepto (β₀)</th><td>$${reg.intercept.toFixed(2)}</td></tr>
    </table>
    <h3>3.1 Serie histórica de ingresos</h3>
    <table class="data">
      <tr><th>Periodo</th><th>Ingresos ($)</th></tr>
      ${costos.map((c) => `<tr><td>${c.name}</td><td>$${Number(c.value).toLocaleString('es-MX')}</td></tr>`).join('')}
    </table>
    <h3>3.2 Proyección (3 periodos)</h3>
    <table class="data">
      <tr><th>Periodo proyectado</th><th>Ingreso estimado ($)</th></tr>
      ${forecast.forecast.map((f, i) => `<tr><td>M+${i + 1}</td><td>$${Math.round(f.y).toLocaleString('es-MX')}</td></tr>`).join('')}
    </table>
  `
  return { html, reg }
}

function insightsHtml(insights: AIInsight[]): string {
  return insights
    .map(
      (ins, i) => `
    <div class="insight">
      <h4>${i + 1}. ${ins.titulo} <span class="tag">${ins.categoria}</span></h4>
      <p>${ins.descripcion}</p>
      <p class="rec"><strong>Recomendación:</strong> ${ins.recomendacion}</p>
      <p class="conf">Confianza del modelo: ${ins.confianza}%</p>
    </div>`,
    )
    .join('')
}

export function generateFormalReportHtml(
  tipo: ReportType,
  filters: AnalyticsFilters,
  session: Session,
): string {
  const db = loadDatabase()
  const data = runAnalytics(filters)
  const roleInsights = generateRoleInsights(filters, session)
  const meta = REPORT_TYPES[tipo]
  const filtrosTxt = filterLabel(filters, db)
  const fecha = new Date().toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' })
  const folio = `SIG-${tipo.toUpperCase().slice(0, 3)}-${Date.now().toString(36).toUpperCase()}`

  const { html: regHtml } = buildRegressionSection()

  let bodyExtra = ''

  if (tipo === 'demanda' || tipo === 'integral') {
    bodyExtra += `
      <h2>4. Demanda por Especialidad</h2>
      <table class="data"><tr><th>Especialidad</th><th>Citas</th><th>% del total</th></tr>
      ${data.demandaEspecialidad.map((d) => `<tr><td>${d.name}</td><td>${d.value}</td><td>${((d.value / Math.max(data.kpis.citasTotal, 1)) * 100).toFixed(1)}%</td></tr>`).join('')}
      </table>
      <h2>5. Saturación Horaria</h2>
      <table class="data"><tr><th>Hora</th><th>Citas</th></tr>
      ${data.saturacionHoraria.map((h) => `<tr><td>${h.name}</td><td>${h.value}</td></tr>`).join('')}
      </table>`
  }

  if (tipo === 'clinico' || tipo === 'integral') {
    bodyExtra += `
      <h2>6. Frecuencia de Enfermedades (CIE-10)</h2>
      <table class="data"><tr><th>Enfermedad</th><th>Casos</th></tr>
      ${data.frecuenciaEnfermedades.map((e) => `<tr><td>${e.name}</td><td>${e.value}</td></tr>`).join('')}
      </table>
      <h2>7. Medicamentos más prescritos</h2>
      <table class="data"><tr><th>Medicamento</th><th>Prescripciones</th></tr>
      ${data.usoMedicamentos.map((m) => `<tr><td>${m.name}</td><td>${m.value}</td></tr>`).join('')}
      </table>`
  }

  if (tipo === 'costos_regresion' || tipo === 'integral' || tipo === 'predicciones') {
    bodyExtra += regHtml
  }

  if (tipo === 'predicciones' || tipo === 'integral' || tipo === 'clasificacion'
    || tipo === 'medico_consultas' || tipo === 'recepcion_agenda' || tipo === 'enfermeria_cuidados') {
    bodyExtra += `
      <h2>8. Análisis Inteligente — Recomendaciones para ${session.rol}</h2>
      ${insightsHtml(roleInsights)}`
  }

  if (tipo === 'medico_consultas') {
    const medicoId = filters.medicoId ?? session.medicoId
    const citasMed = db.citas.filter((c) => !medicoId || c.medicoId === medicoId)
    const completadas = citasMed.filter((c) => c.estado === 'completada').length
    bodyExtra = `
      <h2>4. Resumen de Consultas Médicas</h2>
      <table class="data">
        <tr><th>Indicador</th><th>Valor</th></tr>
        <tr><td>Total citas</td><td>${citasMed.length}</td></tr>
        <tr><td>Completadas</td><td>${completadas}</td></tr>
        <tr><td>Canceladas</td><td>${citasMed.filter((c) => c.estado === 'cancelada').length}</td></tr>
        <tr><td>Consultas registradas</td><td>${db.consultas.filter((c) => !medicoId || c.medicoId === medicoId).length}</td></tr>
      </table>
      <h2>5. Diagnósticos frecuentes (CIE-10)</h2>
      <table class="data"><tr><th>Enfermedad</th><th>Casos</th></tr>
      ${data.frecuenciaEnfermedades.map((e) => `<tr><td>${e.name}</td><td>${e.value}</td></tr>`).join('')}
      </table>
      <h2>6. Pacientes con mayor seguimiento</h2>
      <table class="data"><tr><th>Paciente</th><th>Visitas</th></tr>
      ${data.pacientesFrecuentes.map((p) => `<tr><td>${p.name}</td><td>${p.value}</td></tr>`).join('')}
      </table>` + bodyExtra
  }

  if (tipo === 'recepcion_agenda') {
    bodyExtra = `
      <h2>4. Estado de la Agenda</h2>
      <table class="data"><tr><th>Estado</th><th>Citas</th></tr>
      ${data.estadoCitas.map((e) => `<tr><td>${e.name}</td><td>${e.value}</td></tr>`).join('')}
      </table>
      <h2>5. Saturación Horaria</h2>
      <table class="data"><tr><th>Hora</th><th>Citas</th></tr>
      ${data.saturacionHoraria.map((h) => `<tr><td>${h.name}</td><td>${h.value}</td></tr>`).join('')}
      </table>
      <h2>6. Demanda por Especialidad</h2>
      <table class="data"><tr><th>Especialidad</th><th>Citas</th></tr>
      ${data.demandaEspecialidad.map((d) => `<tr><td>${d.name}</td><td>${d.value}</td></tr>`).join('')}
      </table>
      <h2>7. Indicadores de Riesgo</h2>
      <table class="data">
        <tr><th>Indicador</th><th>Valor</th><th>Estado</th></tr>
        <tr><td>Tasa cancelación</td><td>${data.kpis.cancelacionPct}%</td><td>${data.kpis.cancelacionPct > 10 ? '⚠ Alto' : '✓ Normal'}</td></tr>
        <tr><td>Citas hoy</td><td>${data.kpis.citasHoy}</td><td>—</td></tr>
      </table>` + bodyExtra
  }

  if (tipo === 'enfermeria_cuidados') {
    const activas = db.hospitalizaciones.filter((h) => h.estado === 'activa')
    const stockBajo = db.medicamentos.filter((m) => m.stock < 50)
    bodyExtra = `
      <h2>4. Ocupación Hospitalaria</h2>
      <table class="data"><tr><th>Concepto</th><th>Valor</th></tr>
      ${data.ocupacionHospitalaria.map((o) => `<tr><td>${o.name}</td><td>${o.value}</td></tr>`).join('')}
      </table>
      <h2>5. Pacientes Hospitalizados Activos</h2>
      <table class="data"><tr><th>Habitación</th><th>Motivo</th><th>Ingreso</th></tr>
      ${activas.slice(0, 15).map((h) => {
        const p = db.pacientes.find((x) => x.id === h.pacienteId)
        return `<tr><td>${h.habitacion}</td><td>${p?.nombre ?? ''} ${p?.apellido ?? ''} — ${h.motivo.slice(0, 40)}</td><td>${h.fechaIngreso}</td></tr>`
      }).join('')}
      </table>
      <h2>6. Medicamentos con stock bajo</h2>
      <table class="data"><tr><th>Medicamento</th><th>Stock</th></tr>
      ${stockBajo.map((m) => `<tr><td>${m.nombre}</td><td>${m.stock}</td></tr>`).join('') || '<tr><td colspan="2">Sin alertas de stock</td></tr>'}
      </table>
      <h2>7. Tratamientos activos</h2>
      <table class="data"><tr><th>Medicamento</th><th>Prescripciones</th></tr>
      ${data.usoMedicamentos.map((m) => `<tr><td>${m.name}</td><td>${m.value}</td></tr>`).join('')}
      </table>` + bodyExtra
  }

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <title>${meta.titulo} — SIG-Hospital</title>
  <style>
    @page { margin: 2cm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; color: #1a2b3c; line-height: 1.55; max-width: 900px; margin: 0 auto; padding: 40px 48px; }
    .header { display: flex; align-items: center; gap: 20px; border-bottom: 3px solid #0a4d6e; padding-bottom: 20px; margin-bottom: 28px; }
    .header-text h1 { font-size: 1.35rem; color: #0a4d6e; margin: 0 0 4px; letter-spacing: 0.02em; }
    .header-text p { margin: 0; color: #5a7a8a; font-size: 0.85rem; }
    .folio { text-align: right; font-size: 0.75rem; color: #888; margin-bottom: 24px; }
    .folio strong { color: #0a4d6e; }
    h2 { color: #0a4d6e; font-size: 1.05rem; border-left: 4px solid #00d4ff; padding-left: 12px; margin-top: 28px; }
    h3 { color: #2a5a6e; font-size: 0.95rem; margin-top: 18px; }
    h4 { font-size: 0.9rem; margin: 0 0 6px; color: #1a3a4a; }
    .meta-box { background: #f0f8fc; border: 1px solid #c0dce8; border-radius: 8px; padding: 16px 20px; margin-bottom: 24px; font-size: 0.85rem; }
    .meta-box dt { font-weight: 700; color: #0a4d6e; display: inline; }
    .meta-box dd { display: inline; margin: 0 16px 0 4px; }
    table.data { width: 100%; border-collapse: collapse; margin: 12px 0 20px; font-size: 0.85rem; }
    table.data th { background: #0a4d6e; color: #fff; padding: 8px 12px; text-align: left; }
    table.data td { padding: 7px 12px; border-bottom: 1px solid #dde8ee; }
    table.data tr:nth-child(even) td { background: #f7fbfd; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 16px 0; }
    .kpi { background: linear-gradient(135deg, #0a4d6e, #0e7098); color: #fff; border-radius: 8px; padding: 14px; text-align: center; }
    .kpi .val { font-size: 1.4rem; font-weight: 700; }
    .kpi .lbl { font-size: 0.7rem; opacity: 0.85; margin-top: 4px; }
    .insight { border-left: 3px solid #00d4ff; padding: 12px 16px; margin: 12px 0; background: #f5fbff; border-radius: 0 8px 8px 0; }
    .insight .tag { background: #7b68ee; color: #fff; font-size: 0.65rem; padding: 2px 8px; border-radius: 10px; margin-left: 8px; }
    .insight .rec { color: #0a6640; font-size: 0.82rem; }
    .insight .conf { color: #888; font-size: 0.75rem; margin: 4px 0 0; }
    .methodology { background: #fafcff; border: 1px dashed #aac; padding: 14px; border-radius: 8px; font-size: 0.82rem; color: #456; margin: 16px 0; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 2px solid #0a4d6e; font-size: 0.72rem; color: #888; display: flex; justify-content: space-between; }
    .sig-line { margin-top: 48px; }
    .sig-line .line { border-top: 1px solid #333; width: 260px; margin-top: 40px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    ${logoSvg()}
    <div class="header-text">
      <h1>SIG-Hospital</h1>
      <p>Sistema Integral de Gestión y Análisis Hospitalario</p>
      <p>Institución Hospitalaria Privada · Dirección de Análisis e Inteligencia de Datos</p>
    </div>
  </div>

  <div class="folio">
    <strong>Folio:</strong> ${folio}<br/>
    <strong>Fecha de emisión:</strong> ${fecha}
  </div>

  <h1 style="text-align:center; color:#0a4d6e; font-size:1.2rem; margin-bottom:8px;">${meta.titulo}</h1>
  <p style="text-align:center; color:#5a7a8a; font-size:0.88rem; margin-bottom:24px;">${meta.descripcion}</p>

  <div class="meta-box">
    <dl>
      <dt>Generado por:</dt><dd>${session.nombre} (${session.rol})</dd>
      <dt>Filtros aplicados:</dt><dd>${filtrosTxt}</dd>
      <dt>Metodología:</dt><dd>${meta.metodologia}</dd>
    </dl>
  </div>

  <h2>1. Resumen Ejecutivo</h2>
  <p>Este informe forma parte del proceso de <strong>Extracción de Conocimiento (KDD)</strong> aplicado a los datos operativos del hospital.
  Se procesaron <strong>${data.kpis.citasTotal}</strong> citas, <strong>${data.kpis.pacientes}</strong> pacientes y <strong>${data.kpis.diagnosticos}</strong> diagnósticos
  bajo los filtros especificados, identificando patrones para apoyar la toma de decisiones gerenciales y clínicas.</p>

  <div class="kpi-grid">
    <div class="kpi"><div class="val">${data.kpis.pacientes}</div><div class="lbl">Pacientes</div></div>
    <div class="kpi"><div class="val">${data.kpis.citasTotal}</div><div class="lbl">Citas</div></div>
    <div class="kpi"><div class="val">${data.kpis.cancelacionPct}%</div><div class="lbl">Cancelación</div></div>
    <div class="kpi"><div class="val">$${data.kpis.ingresos.toLocaleString('es-MX')}</div><div class="lbl">Ingresos</div></div>
    <div class="kpi"><div class="val">${data.kpis.hospitalizacionesActivas}</div><div class="lbl">Camas ocupadas</div></div>
    <div class="kpi"><div class="val">${data.kpis.medicos}</div><div class="lbl">Médicos</div></div>
    <div class="kpi"><div class="val">${data.kpis.diagnosticos}</div><div class="lbl">Diagnósticos</div></div>
    <div class="kpi"><div class="val">${data.insights.length}</div><div class="lbl">Insights IA</div></div>
  </div>

  <h2>2. Indicadores Detallados</h2>
  <table class="data">
    <tr><th>Indicador</th><th>Valor</th><th>Interpretación</th></tr>
    <tr><td>Tasa de cancelación</td><td>${data.kpis.cancelacionPct}%</td><td>${data.kpis.cancelacionPct > 10 ? '⚠ Sobre umbral (10%)' : '✓ Dentro de parámetros'}</td></tr>
    <tr><td>Ocupación hospitalaria</td><td>${data.kpis.hospitalizacionesActivas}/20 camas</td><td>${Math.round((data.kpis.hospitalizacionesActivas / 20) * 100)}% de capacidad</td></tr>
    <tr><td>Ingresos del periodo</td><td>$${data.kpis.ingresos.toLocaleString('es-MX')}</td><td>Sumatoria de pagos registrados</td></tr>
    <tr><td>Insights generados</td><td>${data.insights.length}</td><td>Patrones, predicciones y alertas IA</td></tr>
  </table>

  <div class="methodology">
    <strong>Nota metodológica (Secuencia didáctica — Extracción de conocimiento):</strong>
    Este análisis aplica técnicas de la Unidad 5: estadística descriptiva, regresión lineal, clasificación,
    análisis de frecuencias, detección de patrones, predicción y generación de reportes para toma de decisiones.
  </div>

  ${bodyExtra}

  <h2>Conclusiones y Recomendaciones</h2>
  <ul>
    ${data.insights.slice(0, 5).map((ins) => `<li><strong>${ins.titulo}:</strong> ${ins.recomendacion}</li>`).join('')}
  </ul>

  <div class="sig-line">
    <div class="line"></div>
    <p style="font-size:0.82rem;">${session.nombre}<br/>${session.rol} · SIG-Hospital<br/>Documento generado automáticamente</p>
  </div>

  <div class="footer">
    <span>SIG-Hospital © ${new Date().getFullYear()} · Confidencial</span>
    <span>${folio}</span>
  </div>
</body>
</html>`

  return html
}

export function downloadReportHtml(html: string, filename: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function createAndDownloadReport(
  tipo: ReportType,
  filters: AnalyticsFilters,
  session: Session,
): GeneratedReport {
  const html = generateFormalReportHtml(tipo, filters, session)
  const meta = REPORT_TYPES[tipo]
  const fecha = new Date().toISOString().slice(0, 10)
  const filename = `SIG-Hospital_${tipo}_${fecha}.html`

  downloadReportHtml(html, filename)

  const report: GeneratedReport = {
    id: `rep-${Date.now()}`,
    tipo,
    titulo: meta.titulo,
    fechaGeneracion: new Date().toISOString(),
    filtros: filters,
    generadoPor: session.nombre,
    rol: session.rol,
  }
  saveReportMeta(report)
  return report
}

export function getExtendedAnalytics(filters: AnalyticsFilters, session?: Session) {
  const db = loadDatabase()
  const base = runAnalytics(filters)
  const insights = session ? generateRoleInsights(filters, session) : base.insights

  const costos = base.costosPorMes
  const regPoints = costos.map((c, i) => ({ x: i + 1, y: c.value, label: c.name }))
  const regression = linearRegression(regPoints)
  const forecast = forecastNext(regPoints, 3)

  const scatterIngresos = costos.map((c, i) => ({
    name: c.name,
    x: i + 1,
    y: c.value,
    real: c.value,
    regresion: regression ? regression.predict(i + 1) : 0,
  }))

  const scatterDataWithForecast = [
    ...scatterIngresos.map((s) => ({ ...s, tipo: 'Histórico' as const })),
    ...forecast.forecast.map((f, i) => ({
      name: `Proy. +${i + 1}`,
      x: f.x,
      y: f.y,
      real: null as number | null,
      regresion: f.y,
      tipo: 'Proyección' as const,
    })),
  ]

  const citasPorMes = new Map<string, number>()
  db.citas.forEach((c) => {
    const mes = c.fecha.slice(0, 7)
    citasPorMes.set(mes, (citasPorMes.get(mes) ?? 0) + 1)
  })
  const citasMesArr = [...citasPorMes.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  const citasRegPoints = citasMesArr.map(([, v], i) => ({ x: i + 1, y: v }))
  const citasRegression = linearRegression(citasRegPoints)
  const citasForecast = forecastNext(citasRegPoints, 3)

  const canceladas = base.kpis.cancelacionPct
  const noAsistio = db.citas.filter((c) => c.estado === 'no_asistio').length
  const total = base.kpis.citasTotal || 1
  const noAsistioPct = Math.round((noAsistio / total) * 100)

  const correlaciones = [
    { par: 'Citas ↔ Ingresos', r: pearsonSafe(citasMesArr.map(([, v]) => v), costos.map((c) => c.value)) },
    { par: 'Faltas ↔ Cancelación', r: canceladas / 100 },
    { par: 'Ocupación ↔ Demanda', r: base.kpis.hospitalizacionesActivas / 20 },
  ]

  return {
    ...base,
    insights,
    regression,
    forecast,
    scatterIngresos: scatterDataWithForecast,
    citasRegression,
    citasForecast: citasForecast.forecast,
    citasPorMes: citasMesArr.map(([name, value]) => ({ name, value })),
    cancelacionRisk: { cancelPct: canceladas, noAsistioPct },
    correlaciones,
  }
}

function pearsonSafe(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length)
  if (n < 2) return 0
  const meanA = a.slice(0, n).reduce((s, v) => s + v, 0) / n
  const meanB = b.slice(0, n).reduce((s, v) => s + v, 0) / n
  let num = 0, denA = 0, denB = 0
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA, db = b[i] - meanB
    num += da * db; denA += da * da; denB += db * db
  }
  const den = Math.sqrt(denA * denB)
  return den === 0 ? 0 : Math.round((num / den) * 100) / 100
}
