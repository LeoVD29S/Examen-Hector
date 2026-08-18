import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '../components/Modal'
import { FilterBar } from '../components/FilterBar'
import { useData } from '../context/DataContext'
import { generateId } from '../services/storage'
import type { Medico } from '../types'

export function MedicosPage() {
  const { db, updateDb } = useData()
  const [search, setSearch] = useState('')
  const [espFilter, setEspFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [edit, setEdit] = useState<Medico | null>(null)
  const [form, setForm] = useState<Partial<Medico>>({})

  const filtered = useMemo(() => db.medicos.filter((m) => {
    if (espFilter && m.especialidadId !== espFilter) return false
    if (search) return `${m.nombre} ${m.apellido}`.toLowerCase().includes(search.toLowerCase())
    return true
  }), [db.medicos, search, espFilter])

  const getEsp = (id: string) => db.especialidades.find((e) => e.id === id)?.nombre ?? '—'
  const getCon = (id: string) => db.consultorios.find((c) => c.id === id)?.numero ?? '—'

  const openNew = () => {
    setEdit(null)
    setForm({ nombre: '', apellido: '', cedula: '', especialidadId: db.especialidades[0]?.id, consultorioId: db.consultorios[0]?.id, horarioInicio: '08:00', horarioFin: '14:00', activo: true })
    setModal(true)
  }

  const save = () => {
    updateDb((d) => {
      if (edit) return { ...d, medicos: d.medicos.map((m) => m.id === edit.id ? { ...form, id: edit.id } as Medico : m) }
      return { ...d, medicos: [...d.medicos, { ...form, id: generateId('med', d, 'medicos') } as Medico] }
    })
    setModal(false)
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Médicos</h1><p className="page-subtitle">{filtered.length} médicos registrados</p></div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nuevo médico</button>
      </div>
      <FilterBar onClear={() => { setSearch(''); setEspFilter('') }}>
        <input className="input" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ minWidth: 200 }} />
        <select className="select" value={espFilter} onChange={(e) => setEspFilter(e.target.value)}>
          <option value="">Todas especialidades</option>
          {db.especialidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
      </FilterBar>
      <div className="glass-card" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Nombre</th><th>Cédula</th><th>Especialidad</th><th>Consultorio</th><th>Horario</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id}>
                <td><span className="badge badge-info">{m.id}</span></td>
                <td>Dr. {m.nombre} {m.apellido}</td><td>{m.cedula}</td>
                <td>{getEsp(m.especialidadId)}</td><td>{getCon(m.consultorioId)}</td>
                <td>{m.horarioInicio} - {m.horarioFin}</td>
                <td><span className={`badge ${m.activo ? 'badge-success' : 'badge-danger'}`}>{m.activo ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => { setEdit(m); setForm(m); setModal(true) }}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: 4, marginLeft: 4 }} onClick={() => confirm('¿Eliminar?') && updateDb((d) => ({ ...d, medicos: d.medicos.filter((x) => x.id !== m.id) }))}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title={edit ? 'Editar médico' : 'Nuevo médico'}>
        <div className="form-row">
          <div className="form-group"><label>Nombre</label><input className="input" value={form.nombre ?? ''} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></div>
          <div className="form-group"><label>Apellido</label><input className="input" value={form.apellido ?? ''} onChange={(e) => setForm({ ...form, apellido: e.target.value })} /></div>
        </div>
        <div className="form-group"><label>Cédula</label><input className="input" value={form.cedula ?? ''} onChange={(e) => setForm({ ...form, cedula: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label>Especialidad</label><select className="select" value={form.especialidadId ?? ''} onChange={(e) => setForm({ ...form, especialidadId: e.target.value })}>{db.especialidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></div>
          <div className="form-group"><label>Consultorio</label><select className="select" value={form.consultorioId ?? ''} onChange={(e) => setForm({ ...form, consultorioId: e.target.value })}>{db.consultorios.map((c) => <option key={c.id} value={c.id}>{c.numero}</option>)}</select></div>
        </div>
        <button className="btn btn-primary" onClick={save} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Guardar</button>
      </Modal>
    </div>
  )
}
