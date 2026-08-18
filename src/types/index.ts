export type UserRole =
  | 'administrador'
  | 'medico'
  | 'recepcion'
  | 'enfermeria'
  | 'analista'

export interface User {
  id: string
  nombre: string
  email: string
  password: string
  rol: UserRole
  medicoId?: string
}

export interface Especialidad {
  id: string
  nombre: string
  descripcion: string
}

export interface Consultorio {
  id: string
  numero: string
  piso: number
  especialidadId: string
}

export interface Medico {
  id: string
  nombre: string
  apellido: string
  cedula: string
  especialidadId: string
  consultorioId: string
  horarioInicio: string
  horarioFin: string
  activo: boolean
}

export interface Paciente {
  id: string
  nombre: string
  apellido: string
  curp: string
  fechaNacimiento: string
  sexo: 'M' | 'F'
  telefono: string
  email: string
  tipoSangre: string
  alergias: string
  fechaRegistro: string
}

export type EstadoCita = 'programada' | 'confirmada' | 'completada' | 'cancelada' | 'no_asistio'

export interface Cita {
  id: string
  pacienteId: string
  medicoId: string
  consultorioId: string
  fecha: string
  hora: string
  motivo: string
  estado: EstadoCita
  costo: number
}

export interface Consulta {
  id: string
  citaId: string
  pacienteId: string
  medicoId: string
  fecha: string
  sintomas: string
  notas: string
  presion: string
  temperatura: number
  peso: number
}

export interface Diagnostico {
  id: string
  consultaId: string
  pacienteId: string
  codigoCIE: string
  enfermedad: string
  gravedad: 'leve' | 'moderada' | 'grave'
  fecha: string
}

export interface Medicamento {
  id: string
  nombre: string
  principioActivo: string
  presentacion: string
  stock: number
  precio: number
}

export interface Tratamiento {
  id: string
  diagnosticoId: string
  pacienteId: string
  medicamentoId: string
  dosis: string
  duracionDias: number
  fechaInicio: string
  activo: boolean
}

export interface EstudioClinico {
  id: string
  pacienteId: string
  consultaId: string
  tipo: string
  resultado: string
  fecha: string
  costo: number
}

export type EstadoHospitalizacion = 'activa' | 'alta' | 'transferida'

export interface Hospitalizacion {
  id: string
  pacienteId: string
  medicoId: string
  habitacion: string
  fechaIngreso: string
  fechaAlta?: string
  motivo: string
  estado: EstadoHospitalizacion
  costoDia: number
}

export interface Pago {
  id: string
  pacienteId: string
  concepto: string
  monto: number
  fecha: string
  metodo: 'efectivo' | 'tarjeta' | 'seguro'
  referenciaId?: string
}

export interface Database {
  users: User[]
  especialidades: Especialidad[]
  consultorios: Consultorio[]
  medicos: Medico[]
  pacientes: Paciente[]
  citas: Cita[]
  consultas: Consulta[]
  diagnosticos: Diagnostico[]
  medicamentos: Medicamento[]
  tratamientos: Tratamiento[]
  estudios: EstudioClinico[]
  hospitalizaciones: Hospitalizacion[]
  pagos: Pago[]
}

export const ROLE_LABELS: Record<UserRole, string> = {
  administrador: 'Administrador',
  medico: 'Médico',
  recepcion: 'Recepción',
  enfermeria: 'Enfermería',
  analista: 'Analista BI',
}

export const ROLE_ROUTES: Record<UserRole, string[]> = {
  administrador: ['*'],
  medico: ['/', '/pacientes', '/medicos', '/citas', '/consultas', '/diagnosticos', '/tratamientos', '/hospitalizacion', '/reportes'],
  recepcion: ['/', '/pacientes', '/medicos', '/citas', '/reportes'],
  enfermeria: ['/', '/pacientes', '/hospitalizacion', '/tratamientos', '/reportes'],
  analista: ['/', '/reportes'],
}
