import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '../components/Modal'
import { FilterBar } from '../components/FilterBar'
import { useData } from '../context/DataContext'
import { generateId } from '../services/storage'
import type { Cita, EstadoCita } from '../types'

const ESTADO_BADGE: Record<EstadoCita, string> = {
  programada: 'badge-info', confirmada: 'badge-success', completada: 'badge-purple',
  cancelada: 'badge-danger', no_asistio: 'badge-warning',
}

export function CitasPage() {
  const { db, updateDb } = useData()
  const [estadoFilter, setEstadoFilter] = useState('')
  const [medFilter, setMedFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<Cita>>({})

  const filtered = useMemo(() => db.citas.filter((c) => {
    if (estadoFilter && c.estado !== estadoFilter) return false
    if (medFilter && c.medicoId !== medFilter) return false
    return true
  }), [db.citas, estadoFilter, medFilter])

  const getPac = (id: string) => { const p = db.pacientes.find((x) => x.id === id); return p ? `${p.nombre} ${p.apellido}` : id }
  const getMed = (id: string) => { const m = db.medicos.find((x) => x.id === id); return m ? `Dr. ${m.apellido}` : id }

  const openNew = () => {
    setEditId(null)
    setForm({ pacienteId: db.pacientes[0]?.id, medicoId: db.medicos[0]?.id, consultorioId: db.consultorios[0]?.id, fecha: new Date().toISOString().slice(0, 10), hora: '09:00', motivo: 'Consulta', estado: 'programada', costo: 500 })
    setModal(true)
  }

  const save = () => {
    updateDb((d) => {
      if (editId) return { ...d, citas: d.citas.map((c) => c.id === editId ? { ...form, id: editId } as Cita : c) }
      return { ...d, citas: [...d.citas, { ...form, id: generateId('cit', d, 'citas') } as Cita] }
    })
    setModal(false)
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Citas</h1><p className="page-subtitle">{filtered.length} citas · seguimiento y control</p></div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nueva cita</button>
      </div>
      <FilterBar onClear={() => { setEstadoFilter(''); setMedFilter('') }}>
        <select className="select" value={estadoFilter} onChange={(e) => setEstadoFilter(e.target.value)}>
          <option value="">Todos los estados</option>
          {(['programada', 'confirmada', 'completada', 'cancelada', 'no_asistio'] as EstadoCita[]).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" value={medFilter} onChange={(e) => setMedFilter(e.target.value)}>
          <option value="">Todos los médicos</option>
          {db.medicos.map((m) => <option key={m.id} value={m.id}>Dr. {m.apellido}</option>)}
        </select>
      </FilterBar>
      <div className="glass-card" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Paciente</th><th>Médico</th><th>Fecha</th><th>Hora</th><th>Motivo</th><th>Estado</th><th>Costo</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td><span className="badge badge-info">{c.id}</span></td>
                <td>{getPac(c.pacienteId)}</td><td>{getMed(c.medicoId)}</td>
                <td>{c.fecha}</td><td>{c.hora}</td><td>{c.motivo}</td>
                <td><span className={`badge ${ESTADO_BADGE[c.estado]}`}>{c.estado}</span></td>
                <td>${c.costo}</td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => { setEditId(c.id); setForm(c); setModal(true) }}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: 4, marginLeft: 4 }} onClick={() => confirm('¿Eliminar?') && updateDb((d) => ({ ...d, citas: d.citas.filter((x) => x.id !== c.id) }))}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar cita' : 'Nueva cita'}>
        <div className="form-group"><label>Paciente</label><select className="select" value={form.pacienteId ?? ''} onChange={(e) => setForm({ ...form, pacienteId: e.target.value })}>{db.pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}</select></div>
        <div className="form-group"><label>Médico</label><select className="select" value={form.medicoId ?? ''} onChange={(e) => setForm({ ...form, medicoId: e.target.value })}>{db.medicos.map((m) => <option key={m.id} value={m.id}>Dr. {m.apellido}</option>)}</select></div>
        <div className="form-row">
          <div className="form-group"><label>Fecha</label><input className="input" type="date" value={form.fecha ?? ''} onChange={(e) => setForm({ ...form, fecha: e.target.value })} /></div>
          <div className="form-group"><label>Hora</label><input className="input" value={form.hora ?? ''} onChange={(e) => setForm({ ...form, hora: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Estado</label><select className="select" value={form.estado ?? 'programada'} onChange={(e) => setForm({ ...form, estado: e.target.value as EstadoCita })}>{(['programada', 'confirmada', 'completada', 'cancelada', 'no_asistio'] as EstadoCita[]).map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="form-group"><label>Costo</label><input className="input" type="number" value={form.costo ?? 0} onChange={(e) => setForm({ ...form, costo: +e.target.value })} /></div>
        </div>
        <div className="form-group"><label>Motivo</label><input className="input" value={form.motivo ?? ''} onChange={(e) => setForm({ ...form, motivo: e.target.value })} /></div>
        <button className="btn btn-primary" onClick={save} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Guardar</button>
      </Modal>
    </div>
  )
}
