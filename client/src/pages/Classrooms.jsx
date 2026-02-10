import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Classrooms() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ roomNumber: '', capacity: 30, type: 'lecture' });

  const load = () => api.get('/classrooms').then((res) => setList(res.data)).catch((e) => setError(e.response?.data?.message || 'Failed to load'));

  useEffect(() => {
    load();
    setLoading(false);
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ roomNumber: '', capacity: 30, type: 'lecture' });
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({ roomNumber: r.roomNumber, capacity: r.capacity, type: r.type || 'lecture' });
    setModalOpen(true);
  };

  const save = async () => {
    try {
      if (editing) await api.put(`/classrooms/${editing._id}`, form);
      else await api.post('/classrooms', form);
      setModalOpen(false);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Save failed');
    }
  };

  const remove = async (id) => {
    if (!confirm('Deactivate this classroom?')) return;
    try {
      await api.delete(`/classrooms/${id}`);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Delete failed');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Classrooms</h1>
          <p>Manage rooms and capacity.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>Add Classroom</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Room Number</th>
              <th>Capacity</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r._id}>
                <td>{r.roomNumber}</td>
                <td>{r.capacity}</td>
                <td>{r.type || 'lecture'}</td>
                <td>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(r)}>Edit</button>
                  <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: '0.5rem' }} onClick={() => remove(r._id)}>Deactivate</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Edit Classroom' : 'Add Classroom'}</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Room Number</label>
                <input value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Capacity</label>
                <input type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="lecture">Lecture</option>
                  <option value="lab">Lab</option>
                  <option value="seminar">Seminar</option>
                  <option value="general">General</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
