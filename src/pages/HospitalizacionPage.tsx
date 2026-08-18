import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '../components/Modal'
import { FilterBar } from '../components/FilterBar'
import { useData } from '../context/DataContext'
import { generateId } from '../services/storage'
import type { Hospitalizacion } from '../types'

export function HospitalizacionPage() {
  const { db, updateDb } = useData()
  const [estadoFilter, setEstadoFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<Hospitalizacion>>({})

  const filtered = useMemo(() => db.hospitalizaciones.filter((h) => !estadoFilter || h.estado === estadoFilter), [db.hospitalizaciones, estadoFilter])
  const getPac = (id: string) => { const p = db.pacientes.find((x) => x.id === id); return p ? `${p.nombre} ${p.apellido}` : id }

  const openNew = () => {
    setEditId(null)
    setForm({ pacienteId: db.pacientes[0]?.id, medicoId: db.medicos[0]?.id, habitacion: '201', fechaIngreso: new Date().toISOString().slice(0, 10), motivo: '', estado: 'activa', costoDia: 2500 })
    setModal(true)
  }

  const darAlta = (id: string) => {
    updateDb((d) => ({
      ...d,
      hospitalizaciones: d.hospitalizaciones.map((h) =>
        h.id === id ? { ...h, estado: 'alta' as const, fechaAlta: new Date().toISOString().slice(0, 10) } : h,
      ),
    }))
  }

  const save = () => {
    updateDb((d) => {
      if (editId) return { ...d, hospitalizaciones: d.hospitalizaciones.map((h) => h.id === editId ? { ...form, id: editId } as Hospitalizacion : h) }
      return { ...d, hospitalizaciones: [...d.hospitalizaciones, { ...form, id: generateId('hos', d, 'hospitalizaciones') } as Hospitalizacion] }
    })
    setModal(false)
  }

  const activas = db.hospitalizaciones.filter((h) => h.estado === 'activa').length

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hospitalización</h1>
          <p className="page-subtitle">{activas} camas ocupadas · {filtered.length} registros</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nuevo ingreso</button>
      </div>
      <FilterBar onClear={() => setEstadoFilter('')}>
        <select className="select" value={estadoFilter} onChange={(e) => setEstadoFilter(e.target.value)}>
          <option value="">Todos</option><option value="activa">Activas</option><option value="alta">Con alta</option>
        </select>
      </FilterBar>
      <div className="glass-card" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Paciente</th><th>Habitación</th><th>Ingreso</th><th>Alta</th><th>Motivo</th><th>Costo/día</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtered.map((h) => (
              <tr key={h.id}>
                <td><span className="badge badge-info">{h.id}</span></td>
                <td>{getPac(h.pacienteId)}</td><td>{h.habitacion}</td>
                <td>{h.fechaIngreso}</td><td>{h.fechaAlta ?? '—'}</td><td>{h.motivo}</td>
                <td>${h.costoDia.toLocaleString()}</td>
                <td><span className={`badge ${h.estado === 'activa' ? 'badge-warning' : 'badge-success'}`}>{h.estado}</span></td>
                <td>
                  {h.estado === 'activa' && <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: '0.75rem' }} onClick={() => darAlta(h.id)}>Alta</button>}
                  <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => { setEditId(h.id); setForm(h); setModal(true) }}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: 4, marginLeft: 4 }} onClick={() => confirm('¿Eliminar?') && updateDb((d) => ({ ...d, hospitalizaciones: d.hospitalizaciones.filter((x) => x.id !== h.id) }))}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar hospitalización' : 'Nuevo ingreso'}>
        <div className="form-group"><label>Paciente</label><select className="select" value={form.pacienteId ?? ''} onChange={(e) => setForm({ ...form, pacienteId: e.target.value })}>{db.pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}</select></div>
        <div className="form-row">
          <div className="form-group"><label>Habitación</label><input className="input" value={form.habitacion ?? ''} onChange={(e) => setForm({ ...form, habitacion: e.target.value })} /></div>
          <div className="form-group"><label>Costo/día</label><input className="input" type="number" value={form.costoDia ?? 0} onChange={(e) => setForm({ ...form, costoDia: +e.target.value })} /></div>
        </div>
        <div className="form-group"><label>Motivo</label><input className="input" value={form.motivo ?? ''} onChange={(e) => setForm({ ...form, motivo: e.target.value })} /></div>
        <button className="btn btn-primary" onClick={save} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Guardar</button>
      </Modal>
    </div>
  )
}
