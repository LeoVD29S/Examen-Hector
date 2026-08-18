import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '../components/Modal'
import { FilterBar } from '../components/FilterBar'
import { useData } from '../context/DataContext'
import { generateId } from '../services/storage'
import type { Tratamiento } from '../types'

export function TratamientosPage() {
  const { db, updateDb } = useData()
  const [activoFilter, setActivoFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<Tratamiento>>({})

  const filtered = useMemo(() => db.tratamientos.filter((t) => {
    if (activoFilter === 'si' && !t.activo) return false
    if (activoFilter === 'no' && t.activo) return false
    return true
  }), [db.tratamientos, activoFilter])

  const getPac = (id: string) => { const p = db.pacientes.find((x) => x.id === id); return p ? `${p.nombre} ${p.apellido}` : id }
  const getMed = (id: string) => db.medicamentos.find((m) => m.id === id)?.nombre ?? id

  const openNew = () => {
    setEditId(null)
    setForm({ pacienteId: db.pacientes[0]?.id, diagnosticoId: db.diagnosticos[0]?.id ?? '', medicamentoId: db.medicamentos[0]?.id, dosis: '1 cada 8h', duracionDias: 7, fechaInicio: new Date().toISOString().slice(0, 10), activo: true })
    setModal(true)
  }

  const save = () => {
    updateDb((d) => {
      if (editId) return { ...d, tratamientos: d.tratamientos.map((t) => t.id === editId ? { ...form, id: editId } as Tratamiento : t) }
      return { ...d, tratamientos: [...d.tratamientos, { ...form, id: generateId('tra', d, 'tratamientos') } as Tratamiento] }
    })
    setModal(false)
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Tratamientos & Medicamentos</h1><p className="page-subtitle">{filtered.length} tratamientos activos</p></div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nuevo tratamiento</button>
      </div>
      <FilterBar onClear={() => setActivoFilter('')}>
        <select className="select" value={activoFilter} onChange={(e) => setActivoFilter(e.target.value)}>
          <option value="">Todos</option><option value="si">Activos</option><option value="no">Inactivos</option>
        </select>
      </FilterBar>
      <div className="glass-card" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Paciente</th><th>Medicamento</th><th>Dosis</th><th>Duración</th><th>Inicio</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.id}>
                <td><span className="badge badge-info">{t.id}</span></td>
                <td>{getPac(t.pacienteId)}</td><td>{getMed(t.medicamentoId)}</td>
                <td>{t.dosis}</td><td>{t.duracionDias} días</td><td>{t.fechaInicio}</td>
                <td><span className={`badge ${t.activo ? 'badge-success' : 'badge-danger'}`}>{t.activo ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => { setEditId(t.id); setForm(t); setModal(true) }}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: 4, marginLeft: 4 }} onClick={() => confirm('¿Eliminar?') && updateDb((d) => ({ ...d, tratamientos: d.tratamientos.filter((x) => x.id !== t.id) }))}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="glass-card" style={{ padding: 16, marginTop: 20 }}>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--cyan)', marginBottom: 12 }}>Inventario de medicamentos</h3>
        <table className="data-table">
          <thead><tr><th>Medicamento</th><th>Principio activo</th><th>Presentación</th><th>Stock</th><th>Precio</th></tr></thead>
          <tbody>
            {db.medicamentos.map((m) => (
              <tr key={m.id}>
                <td>{m.nombre}</td><td>{m.principioActivo}</td><td>{m.presentacion}</td>
                <td><span className={`badge ${m.stock < 100 ? 'badge-danger' : 'badge-success'}`}>{m.stock}</span></td>
                <td>${m.precio}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar tratamiento' : 'Nuevo tratamiento'}>
        <div className="form-group"><label>Paciente</label><select className="select" value={form.pacienteId ?? ''} onChange={(e) => setForm({ ...form, pacienteId: e.target.value })}>{db.pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}</select></div>
        <div className="form-group"><label>Medicamento</label><select className="select" value={form.medicamentoId ?? ''} onChange={(e) => setForm({ ...form, medicamentoId: e.target.value })}>{db.medicamentos.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></div>
        <div className="form-row">
          <div className="form-group"><label>Dosis</label><input className="input" value={form.dosis ?? ''} onChange={(e) => setForm({ ...form, dosis: e.target.value })} /></div>
          <div className="form-group"><label>Duración (días)</label><input className="input" type="number" value={form.duracionDias ?? 0} onChange={(e) => setForm({ ...form, duracionDias: +e.target.value })} /></div>
        </div>
        <button className="btn btn-primary" onClick={save} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Guardar</button>
      </Modal>
    </div>
  )
}
