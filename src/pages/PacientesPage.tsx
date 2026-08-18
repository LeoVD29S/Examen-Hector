import { useState, useMemo } from 'react'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '../components/Modal'
import { FilterBar } from '../components/FilterBar'
import { useData } from '../context/DataContext'
import { generateId } from '../services/storage'
import type { Paciente } from '../types'

const empty: Omit<Paciente, 'id'> = {
  nombre: '', apellido: '', curp: '', fechaNacimiento: '', sexo: 'M',
  telefono: '', email: '', tipoSangre: 'O+', alergias: 'Ninguna', fechaRegistro: new Date().toISOString().slice(0, 10),
}

export function PacientesPage() {
  const { db, updateDb } = useData()
  const [search, setSearch] = useState('')
  const [sexoFilter, setSexoFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [edit, setEdit] = useState<Paciente | null>(null)
  const [form, setForm] = useState(empty)

  const filtered = useMemo(() => {
    return db.pacientes.filter((p) => {
      if (sexoFilter && p.sexo !== sexoFilter) return false
      if (search) {
        const q = search.toLowerCase()
        return `${p.nombre} ${p.apellido} ${p.curp}`.toLowerCase().includes(q)
      }
      return true
    })
  }, [db.pacientes, search, sexoFilter])

  const openNew = () => { setEdit(null); setForm(empty); setModal(true) }
  const openEdit = (p: Paciente) => { setEdit(p); setForm({ ...p }); setModal(true) }

  const save = () => {
    updateDb((d) => {
      if (edit) {
        return { ...d, pacientes: d.pacientes.map((p) => p.id === edit.id ? { ...form, id: edit.id } as Paciente : p) }
      }
      const np: Paciente = { ...form, id: generateId('pac', d, 'pacientes') }
      return { ...d, pacientes: [...d.pacientes, np] }
    })
    setModal(false)
  }

  const remove = (id: string) => {
    if (confirm('¿Eliminar paciente?')) {
      updateDb((d) => ({ ...d, pacientes: d.pacientes.filter((p) => p.id !== id) }))
    }
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Pacientes</h1><p className="page-subtitle">{filtered.length} registros</p></div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nuevo paciente</button>
      </div>
      <FilterBar onClear={() => { setSearch(''); setSexoFilter('') }}>
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--muted)' }} />
          <input className="input" style={{ paddingLeft: 34, minWidth: 220 }} placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" value={sexoFilter} onChange={(e) => setSexoFilter(e.target.value)}>
          <option value="">Todos</option><option value="M">Masculino</option><option value="F">Femenino</option>
        </select>
      </FilterBar>
      <div className="glass-card" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Nombre</th><th>CURP</th><th>Sexo</th><th>Teléfono</th><th>Tipo sangre</th><th>Alergias</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td><span className="badge badge-info">{p.id}</span></td>
                <td>{p.nombre} {p.apellido}</td><td>{p.curp}</td>
                <td>{p.sexo === 'M' ? 'Masculino' : 'Femenino'}</td><td>{p.telefono}</td>
                <td>{p.tipoSangre}</td><td>{p.alergias}</td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => openEdit(p)}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: 4, marginLeft: 4 }} onClick={() => remove(p.id)}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title={edit ? 'Editar paciente' : 'Nuevo paciente'}>
        <div className="form-row">
          <div className="form-group"><label>Nombre</label><input className="input" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></div>
          <div className="form-group"><label>Apellido</label><input className="input" value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>CURP</label><input className="input" value={form.curp} onChange={(e) => setForm({ ...form, curp: e.target.value })} /></div>
          <div className="form-group"><label>Sexo</label><select className="select" value={form.sexo} onChange={(e) => setForm({ ...form, sexo: e.target.value as 'M' | 'F' })}><option value="M">Masculino</option><option value="F">Femenino</option></select></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Teléfono</label><input className="input" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} /></div>
          <div className="form-group"><label>Email</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Tipo sangre</label><input className="input" value={form.tipoSangre} onChange={(e) => setForm({ ...form, tipoSangre: e.target.value })} /></div>
          <div className="form-group"><label>Alergias</label><input className="input" value={form.alergias} onChange={(e) => setForm({ ...form, alergias: e.target.value })} /></div>
        </div>
        <button className="btn btn-primary" onClick={save} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Guardar</button>
      </Modal>
    </div>
  )
}
