/** Regresión lineal simple y utilidades estadísticas (Unidad: Extracción de conocimiento) */

export interface Point {
  x: number
  y: number
  label?: string
}

export interface RegressionResult {
  slope: number
  intercept: number
  r2: number
  mse: number
  mae: number
  predict: (x: number) => number
  equation: string
  interpretation: string
}

export function linearRegression(points: Point[]): RegressionResult | null {
  if (points.length < 2) return null
  const n = points.length
  const sumX = points.reduce((s, p) => s + p.x, 0)
  const sumY = points.reduce((s, p) => s + p.y, 0)
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0)
  const sumX2 = points.reduce((s, p) => s + p.x * p.x, 0)
  const denom = n * sumX2 - sumX * sumX
  if (denom === 0) return null

  const slope = (n * sumXY - sumX * sumY) / denom
  const intercept = (sumY - slope * sumX) / n
  const predict = (x: number) => slope * x + intercept

  const meanY = sumY / n
  const ssTot = points.reduce((s, p) => s + (p.y - meanY) ** 2, 0)
  const ssRes = points.reduce((s, p) => s + (p.y - predict(p.x)) ** 2, 0)
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0
  const mse = ssRes / n
  const mae = points.reduce((s, p) => s + Math.abs(p.y - predict(p.x)), 0) / n

  const trend = slope > 0 ? 'creciente' : slope < 0 ? 'decreciente' : 'estable'
  const equation = `y = ${slope.toFixed(2)}x + ${intercept.toFixed(2)}`

  return {
    slope,
    intercept,
    r2,
    mse,
    mae,
    predict,
    equation,
    interpretation: `Tendencia ${trend}. R² = ${(r2 * 100).toFixed(1)}% · MSE = ${mse.toFixed(0)} · MAE = ${mae.toFixed(0)}.`,
  }
}

export function forecastNext(
  points: Point[],
  steps: number,
): { historical: Point[]; forecast: Point[]; regression: RegressionResult | null } {
  const reg = linearRegression(points)
  if (!reg) return { historical: points, forecast: [], regression: null }

  const maxX = Math.max(...points.map((p) => p.x))
  const forecast: Point[] = []
  for (let i = 1; i <= steps; i++) {
    const x = maxX + i
    forecast.push({ x, y: Math.max(0, reg.predict(x)), label: `Proy. +${i}` })
  }
  return { historical: points, forecast, regression: reg }
}

/** Clasificación simple por umbrales (árbol de decisión simplificado) */
export interface ClassificationBucket {
  label: string
  count: number
  color: string
  criterio: string
}

export function classifyCancelacionRisk(
  cancelPct: number,
  noAsistioPct: number,
): ClassificationBucket[] {
  const bajo = cancelPct < 8 && noAsistioPct < 5
  const medio = cancelPct >= 8 && cancelPct < 15
  const alto = cancelPct >= 15 || noAsistioPct >= 10

  return [
    { label: 'Riesgo bajo', count: bajo ? 1 : 0, color: '#00e5a0', criterio: 'Cancelación < 8% y no-asistencia < 5%' },
    { label: 'Riesgo medio', count: medio ? 1 : 0, color: '#ffb347', criterio: 'Cancelación entre 8% y 15%' },
    { label: 'Riesgo alto', count: alto ? 1 : 0, color: '#ff4d6d', criterio: 'Cancelación ≥ 15% o no-asistencia ≥ 10%' },
  ].map((b, _, arr) => {
    const active = b.count === 1
    if (!active && arr.some((x) => x.count === 1)) return { ...b, count: 0 }
    if (!arr.some((x) => x.count === 1)) {
      if (b.label === 'Riesgo medio') return { ...b, count: 1 }
    }
    return b
  })
}

/** Matriz de correlación simplificada entre variables numéricas */
export function pearsonCorrelation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length)
  if (n < 2) return 0
  const meanA = a.slice(0, n).reduce((s, v) => s + v, 0) / n
  const meanB = b.slice(0, n).reduce((s, v) => s + v, 0) / n
  let num = 0
  let denA = 0
  let denB = 0
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA
    const db = b[i] - meanB
    num += da * db
    denA += da * da
    denB += db * db
  }
  const den = Math.sqrt(denA * denB)
  return den === 0 ? 0 : num / den
}

export function movingAverage(values: number[], window = 3): number[] {
  return values.map((_, i) => {
    const start = Math.max(0, i - window + 1)
    const slice = values.slice(start, i + 1)
    return slice.reduce((s, v) => s + v, 0) / slice.length
  })
}
