import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '../components/Modal'
import { FilterBar } from '../components/FilterBar'
import { useData } from '../context/DataContext'
import { generateId } from '../services/storage'
import type { Diagnostico } from '../types'

const GRAV_BADGE = { leve: 'badge-success', moderada: 'badge-warning', grave: 'badge-danger' }

export function DiagnosticosPage() {
  const { db, updateDb } = useData()
  const [gravFilter, setGravFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<Diagnostico>>({})

  const filtered = useMemo(() => db.diagnosticos.filter((d) => !gravFilter || d.gravedad === gravFilter), [db.diagnosticos, gravFilter])
  const getPac = (id: string) => { const p = db.pacientes.find((x) => x.id === id); return p ? `${p.nombre} ${p.apellido}` : id }

  const openNew = () => {
    setEditId(null)
    setForm({ pacienteId: db.pacientes[0]?.id, consultaId: db.consultas[0]?.id ?? '', codigoCIE: 'J06', enfermedad: '', gravedad: 'leve', fecha: new Date().toISOString().slice(0, 10) })
    setModal(true)
  }

  const save = () => {
    updateDb((d) => {
      if (editId) return { ...d, diagnosticos: d.diagnosticos.map((x) => x.id === editId ? { ...form, id: editId } as Diagnostico : x) }
      return { ...d, diagnosticos: [...d.diagnosticos, { ...form, id: generateId('dia', d, 'diagnosticos') } as Diagnostico] }
    })
    setModal(false)
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Diagnósticos</h1><p className="page-subtitle">{filtered.length} diagnósticos · CIE-10</p></div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nuevo diagnóstico</button>
      </div>
      <FilterBar onClear={() => setGravFilter('')}>
        <select className="select" value={gravFilter} onChange={(e) => setGravFilter(e.target.value)}>
          <option value="">Todas las gravedades</option>
          <option value="leve">Leve</option><option value="moderada">Moderada</option><option value="grave">Grave</option>
        </select>
      </FilterBar>
      <div className="glass-card" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Paciente</th><th>CIE-10</th><th>Enfermedad</th><th>Gravedad</th><th>Fecha</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id}>
                <td><span className="badge badge-info">{d.id}</span></td>
                <td>{getPac(d.pacienteId)}</td><td>{d.codigoCIE}</td><td>{d.enfermedad}</td>
                <td><span className={`badge ${GRAV_BADGE[d.gravedad]}`}>{d.gravedad}</span></td><td>{d.fecha}</td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => { setEditId(d.id); setForm(d); setModal(true) }}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: 4, marginLeft: 4 }} onClick={() => confirm('¿Eliminar?') && updateDb((db) => ({ ...db, diagnosticos: db.diagnosticos.filter((x) => x.id !== d.id) }))}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar diagnóstico' : 'Nuevo diagnóstico'}>
        <div className="form-group"><label>Paciente</label><select className="select" value={form.pacienteId ?? ''} onChange={(e) => setForm({ ...form, pacienteId: e.target.value })}>{db.pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}</select></div>
        <div className="form-row">
          <div className="form-group"><label>Código CIE-10</label><input className="input" value={form.codigoCIE ?? ''} onChange={(e) => setForm({ ...form, codigoCIE: e.target.value })} /></div>
          <div className="form-group"><label>Gravedad</label><select className="select" value={form.gravedad ?? 'leve'} onChange={(e) => setForm({ ...form, gravedad: e.target.value as Diagnostico['gravedad'] })}><option value="leve">Leve</option><option value="moderada">Moderada</option><option value="grave">Grave</option></select></div>
        </div>
        <div className="form-group"><label>Enfermedad</label><input className="input" value={form.enfermedad ?? ''} onChange={(e) => setForm({ ...form, enfermedad: e.target.value })} /></div>
        <button className="btn btn-primary" onClick={save} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Guardar</button>
      </Modal>
    </div>
  )
}
