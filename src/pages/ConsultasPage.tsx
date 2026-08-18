import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '../components/Modal'
import { FilterBar } from '../components/FilterBar'
import { useData } from '../context/DataContext'
import { generateId } from '../services/storage'
import type { Consulta } from '../types'

export function ConsultasPage() {
  const { db, updateDb } = useData()
  const [medFilter, setMedFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<Consulta>>({})

  const filtered = useMemo(() => db.consultas.filter((c) => !medFilter || c.medicoId === medFilter), [db.consultas, medFilter])
  const getPac = (id: string) => { const p = db.pacientes.find((x) => x.id === id); return p ? `${p.nombre} ${p.apellido}` : id }

  const openNew = () => {
    setEditId(null)
    setForm({ pacienteId: db.pacientes[0]?.id, medicoId: db.medicos[0]?.id, citaId: db.citas[0]?.id ?? '', fecha: new Date().toISOString().slice(0, 10), sintomas: '', notas: '', presion: '120/80', temperatura: 36.5, peso: 70 })
    setModal(true)
  }

  const save = () => {
    updateDb((d) => {
      if (editId) return { ...d, consultas: d.consultas.map((c) => c.id === editId ? { ...form, id: editId } as Consulta : c) }
      return { ...d, consultas: [...d.consultas, { ...form, id: generateId('con', d, 'consultas') } as Consulta] }
    })
    setModal(false)
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Consultas Médicas</h1><p className="page-subtitle">{filtered.length} consultas registradas</p></div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Nueva consulta</button>
      </div>
      <FilterBar onClear={() => setMedFilter('')}>
        <select className="select" value={medFilter} onChange={(e) => setMedFilter(e.target.value)}>
          <option value="">Todos los médicos</option>
          {db.medicos.map((m) => <option key={m.id} value={m.id}>Dr. {m.apellido}</option>)}
        </select>
      </FilterBar>
      <div className="glass-card" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Paciente</th><th>Fecha</th><th>Síntomas</th><th>Presión</th><th>Temp</th><th>Peso</th><th>Acciones</th></tr></thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td><span className="badge badge-info">{c.id}</span></td>
                <td>{getPac(c.pacienteId)}</td><td>{c.fecha}</td><td>{c.sintomas}</td>
                <td>{c.presion}</td><td>{c.temperatura}°C</td><td>{c.peso} kg</td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => { setEditId(c.id); setForm(c); setModal(true) }}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: 4, marginLeft: 4 }} onClick={() => confirm('¿Eliminar?') && updateDb((d) => ({ ...d, consultas: d.consultas.filter((x) => x.id !== c.id) }))}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar consulta' : 'Nueva consulta'}>
        <div className="form-group"><label>Paciente</label><select className="select" value={form.pacienteId ?? ''} onChange={(e) => setForm({ ...form, pacienteId: e.target.value })}>{db.pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}</select></div>
        <div className="form-group"><label>Síntomas</label><input className="input" value={form.sintomas ?? ''} onChange={(e) => setForm({ ...form, sintomas: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label>Presión</label><input className="input" value={form.presion ?? ''} onChange={(e) => setForm({ ...form, presion: e.target.value })} /></div>
          <div className="form-group"><label>Temperatura</label><input className="input" type="number" step="0.1" value={form.temperatura ?? 0} onChange={(e) => setForm({ ...form, temperatura: +e.target.value })} /></div>
          <div className="form-group"><label>Peso (kg)</label><input className="input" type="number" value={form.peso ?? 0} onChange={(e) => setForm({ ...form, peso: +e.target.value })} /></div>
        </div>
        <div className="form-group"><label>Notas</label><input className="input" value={form.notas ?? ''} onChange={(e) => setForm({ ...form, notas: e.target.value })} /></div>
        <button className="btn btn-primary" onClick={save} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>Guardar</button>
      </Modal>
    </div>
  )
}
