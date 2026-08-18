import type { Database } from '../types'

const uid = (p: string, n: number) => `${p}${String(n).padStart(3, '0')}`

export function createSeedDatabase(): Database {
  const especialidades = [
    { id: 'esp001', nombre: 'Medicina General', descripcion: 'Atención primaria integral' },
    { id: 'esp002', nombre: 'Cardiología', descripcion: 'Enfermedades del corazón' },
    { id: 'esp003', nombre: 'Pediatría', descripcion: 'Atención infantil' },
    { id: 'esp004', nombre: 'Ginecología', descripcion: 'Salud reproductiva femenina' },
    { id: 'esp005', nombre: 'Traumatología', descripcion: 'Lesiones óseas y musculares' },
    { id: 'esp006', nombre: 'Neurología', descripcion: 'Sistema nervioso' },
    { id: 'esp007', nombre: 'Dermatología', descripcion: 'Piel y anexos' },
    { id: 'esp008', nombre: 'Urgencias', descripcion: 'Atención de emergencias' },
  ]

  const consultorios = Array.from({ length: 12 }, (_, i) => ({
    id: uid('con', i + 1),
    numero: String(101 + i),
    piso: Math.floor(i / 4) + 1,
    especialidadId: especialidades[i % especialidades.length].id,
  }))

  const medicos = [
    { id: 'med001', nombre: 'Ana', apellido: 'Rivera', cedula: 'MED-4521', especialidadId: 'esp001', consultorioId: 'con001', horarioInicio: '08:00', horarioFin: '14:00', activo: true },
    { id: 'med002', nombre: 'Carlos', apellido: 'Mendoza', cedula: 'MED-4522', especialidadId: 'esp002', consultorioId: 'con002', horarioInicio: '09:00', horarioFin: '15:00', activo: true },
    { id: 'med003', nombre: 'Laura', apellido: 'Vega', cedula: 'MED-4523', especialidadId: 'esp003', consultorioId: 'con003', horarioInicio: '08:00', horarioFin: '13:00', activo: true },
    { id: 'med004', nombre: 'Roberto', apellido: 'Sánchez', cedula: 'MED-4524', especialidadId: 'esp004', consultorioId: 'con004', horarioInicio: '10:00', horarioFin: '16:00', activo: true },
    { id: 'med005', nombre: 'Patricia', apellido: 'López', cedula: 'MED-4525', especialidadId: 'esp005', consultorioId: 'con005', horarioInicio: '07:00', horarioFin: '14:00', activo: true },
    { id: 'med006', nombre: 'Miguel', apellido: 'Torres', cedula: 'MED-4526', especialidadId: 'esp006', consultorioId: 'con006', horarioInicio: '09:00', horarioFin: '17:00', activo: true },
    { id: 'med007', nombre: 'Sofía', apellido: 'Ramírez', cedula: 'MED-4527', especialidadId: 'esp007', consultorioId: 'con007', horarioInicio: '08:00', horarioFin: '15:00', activo: true },
    { id: 'med008', nombre: 'Jorge', apellido: 'Herrera', cedula: 'MED-4528', especialidadId: 'esp008', consultorioId: 'con008', horarioInicio: '00:00', horarioFin: '23:59', activo: true },
  ]

  const nombres = ['María', 'Juan', 'Pedro', 'Lucía', 'Diego', 'Carmen', 'Luis', 'Elena', 'Ricardo', 'Gabriela', 'Fernando', 'Isabel', 'Antonio', 'Rosa', 'Alberto', 'Claudia', 'Raúl', 'Teresa', 'Oscar', 'Mónica', 'Héctor', 'Adriana', 'Francisco', 'Beatriz', 'Daniel', 'Silvia', 'Arturo', 'Yolanda', 'Enrique', 'Norma', 'Sergio', 'Patricia', 'Iván', 'Leticia', 'Emilio', 'Alicia', 'Rubén', 'Martha', 'Gerardo', 'Verónica']
  const apellidos = ['García', 'López', 'Martínez', 'Hernández', 'González', 'Rodríguez', 'Pérez', 'Sánchez', 'Ramírez', 'Cruz', 'Flores', 'Morales', 'Jiménez', 'Ruiz', 'Díaz', 'Reyes', 'Torres', 'Vargas', 'Castillo', 'Romero']

  const pacientes = Array.from({ length: 40 }, (_, i) => ({
    id: uid('pac', i + 1),
    nombre: nombres[i % nombres.length],
    apellido: apellidos[i % apellidos.length],
    curp: `CURP${String(i + 1).padStart(6, '0')}HDFRRN00`,
    fechaNacimiento: `${1970 + (i % 40)}-${String((i % 12) + 1).padStart(2, '0')}-15`,
    sexo: (i % 2 === 0 ? 'F' : 'M') as 'F' | 'M',
    telefono: `55${String(10000000 + i).slice(0, 8)}`,
    email: `paciente${i + 1}@email.com`,
    tipoSangre: ['O+', 'A+', 'B+', 'AB+', 'O-'][i % 5],
    alergias: i % 5 === 0 ? 'Penicilina' : i % 7 === 0 ? 'Polen' : 'Ninguna',
    fechaRegistro: `2025-${String((i % 12) + 1).padStart(2, '0')}-01`,
  }))

  const estados: Array<'programada' | 'confirmada' | 'completada' | 'cancelada' | 'no_asistio'> =
    ['programada', 'confirmada', 'completada', 'cancelada', 'no_asistio']
  const horas = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00']

  const citas = Array.from({ length: 80 }, (_, i) => {
    const med = medicos[i % medicos.length]
    const pac = pacientes[i % pacientes.length]
    const mes = (i % 6) + 1
    const dia = (i % 28) + 1
    return {
      id: uid('cit', i + 1),
      pacienteId: pac.id,
      medicoId: med.id,
      consultorioId: med.consultorioId,
      fecha: `2026-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
      hora: horas[i % horas.length],
      motivo: ['Control', 'Revisión', 'Dolor', 'Seguimiento', 'Urgencia'][i % 5],
      estado: estados[i % 5],
      costo: 350 + (i % 8) * 100,
    }
  })

  const consultas = citas
    .filter((c) => c.estado === 'completada')
    .slice(0, 45)
    .map((c, i) => ({
      id: uid('cns', i + 1),
      citaId: c.id,
      pacienteId: c.pacienteId,
      medicoId: c.medicoId,
      fecha: c.fecha,
      sintomas: ['Fiebre', 'Dolor cabeza', 'Tos', 'Fatiga', 'Dolor abdominal'][i % 5],
      notas: 'Exploración física realizada. Paciente estable.',
      presion: `${110 + (i % 20)}/${70 + (i % 15)}`,
      temperatura: 36.5 + (i % 3) * 0.3,
      peso: 60 + (i % 30),
    }))

  const enfermedades = [
    { codigo: 'J06', nombre: 'Infección respiratoria', gravedad: 'leve' as const },
    { codigo: 'I10', nombre: 'Hipertensión arterial', gravedad: 'moderada' as const },
    { codigo: 'E11', nombre: 'Diabetes mellitus', gravedad: 'moderada' as const },
    { codigo: 'M54', nombre: 'Dorsalgia', gravedad: 'leve' as const },
    { codigo: 'K21', nombre: 'Reflujo gastroesofágico', gravedad: 'leve' as const },
    { codigo: 'J45', nombre: 'Asma', gravedad: 'moderada' as const },
    { codigo: 'F41', nombre: 'Trastorno de ansiedad', gravedad: 'leve' as const },
    { codigo: 'N39', nombre: 'Infección urinaria', gravedad: 'leve' as const },
  ]

  const diagnosticos = consultas.map((c, i) => {
    const e = enfermedades[i % enfermedades.length]
    return {
      id: uid('dia', i + 1),
      consultaId: c.id,
      pacienteId: c.pacienteId,
      codigoCIE: e.codigo,
      enfermedad: e.nombre,
      gravedad: e.gravedad,
      fecha: c.fecha,
    }
  })

  const medicamentos = [
    { id: 'medm001', nombre: 'Paracetamol', principioActivo: 'Acetaminofén', presentacion: '500mg tab', stock: 500, precio: 25 },
    { id: 'medm002', nombre: 'Ibuprofeno', principioActivo: 'Ibuprofeno', presentacion: '400mg tab', stock: 320, precio: 35 },
    { id: 'medm003', nombre: 'Amoxicilina', principioActivo: 'Amoxicilina', presentacion: '500mg cap', stock: 180, precio: 85 },
    { id: 'medm004', nombre: 'Losartán', principioActivo: 'Losartán potásico', presentacion: '50mg tab', stock: 200, precio: 120 },
    { id: 'medm005', nombre: 'Metformina', principioActivo: 'Metformina', presentacion: '850mg tab', stock: 250, precio: 45 },
    { id: 'medm006', nombre: 'Omeprazol', principioActivo: 'Omeprazol', presentacion: '20mg cap', stock: 400, precio: 55 },
    { id: 'medm007', nombre: 'Salbutamol', principioActivo: 'Salbutamol', presentacion: 'Inhalador', stock: 90, precio: 180 },
    { id: 'medm008', nombre: 'Loratadina', principioActivo: 'Loratadina', presentacion: '10mg tab', stock: 300, precio: 30 },
  ]

  const tratamientos = diagnosticos.slice(0, 35).map((d, i) => ({
    id: uid('tra', i + 1),
    diagnosticoId: d.id,
    pacienteId: d.pacienteId,
    medicamentoId: medicamentos[i % medicamentos.length].id,
    dosis: '1 cada 8 horas',
    duracionDias: 7 + (i % 14),
    fechaInicio: d.fecha,
    activo: i % 4 !== 0,
  }))

  const estudios = consultas.slice(0, 25).map((c, i) => ({
    id: uid('est', i + 1),
    pacienteId: c.pacienteId,
    consultaId: c.id,
    tipo: ['Radiografía', 'Análisis sangre', 'Electrocardiograma', 'Ultrasonido', 'Tomografía'][i % 5],
    resultado: 'Resultados dentro de parámetros normales',
    fecha: c.fecha,
    costo: 500 + (i % 5) * 300,
  }))

  const hospitalizaciones = Array.from({ length: 15 }, (_, i) => ({
    id: uid('hos', i + 1),
    pacienteId: pacientes[i].id,
    medicoId: medicos[i % medicos.length].id,
    habitacion: `${200 + i}`,
    fechaIngreso: `2026-0${(i % 6) + 1}-${String((i % 20) + 1).padStart(2, '0')}`,
    fechaAlta: i % 3 === 0 ? `2026-0${(i % 6) + 1}-${String((i % 20) + 5).padStart(2, '0')}` : undefined,
    motivo: ['Post-operatorio', 'Observación', 'Tratamiento IV', 'Recuperación'][i % 4],
    estado: (i % 3 === 0 ? 'alta' : 'activa') as 'activa' | 'alta',
    costoDia: 2500 + (i % 5) * 500,
  }))

  const pagos = [
    ...citas.filter((c) => c.estado === 'completada').map((c, i) => ({
      id: uid('pag', i + 1),
      pacienteId: c.pacienteId,
      concepto: 'Consulta médica',
      monto: c.costo,
      fecha: c.fecha,
      metodo: (['efectivo', 'tarjeta', 'seguro'] as const)[i % 3],
      referenciaId: c.id,
    })),
    ...estudios.map((e, i) => ({
      id: uid('pag', 100 + i),
      pacienteId: e.pacienteId,
      concepto: `Estudio: ${e.tipo}`,
      monto: e.costo,
      fecha: e.fecha,
      metodo: 'tarjeta' as const,
      referenciaId: e.id,
    })),
  ]

  const users = [
    { id: 'usr001', nombre: 'Admin Sistema', email: 'admin@sig-hospital.mx', password: 'admin123', rol: 'administrador' as const },
    { id: 'usr002', nombre: 'Dr. Carlos Mendoza', email: 'medico@sig-hospital.mx', password: 'medico123', rol: 'medico' as const, medicoId: 'med002' },
    { id: 'usr003', nombre: 'Recepción Central', email: 'recepcion@sig-hospital.mx', password: 'recep123', rol: 'recepcion' as const },
    { id: 'usr004', nombre: 'Enfermería General', email: 'enfermeria@sig-hospital.mx', password: 'enfer123', rol: 'enfermeria' as const },
    { id: 'usr005', nombre: 'Analista BI', email: 'analista@sig-hospital.mx', password: 'analista123', rol: 'analista' as const },
  ]

  return {
    users,
    especialidades,
    consultorios,
    medicos,
    pacientes,
    citas,
    consultas,
    diagnosticos,
    medicamentos,
    tratamientos,
    estudios,
    hospitalizaciones,
    pagos,
  }
}
