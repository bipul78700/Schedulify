import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Subjects() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', duration: 1, type: 'theory' });

  const load = () => api.get('/subjects').then((res) => setList(res.data)).catch((e) => setError(e.response?.data?.message || 'Failed to load'));

  useEffect(() => {
    load();
    setLoading(false);
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', code: '', duration: 1, type: 'theory' });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({ name: s.name, code: s.code || '', duration: s.duration ?? 1, type: s.type || 'theory' });
    setModalOpen(true);
  };

  const save = async () => {
    try {
      if (editing) await api.put(`/subjects/${editing._id}`, form);
      else await api.post('/subjects', form);
      setModalOpen(false);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Save failed');
    }
  };

  const remove = async (id) => {
    if (!confirm('Deactivate this subject?')) return;
    try {
      await api.delete(`/subjects/${id}`);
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
          <h1>Subjects</h1>
          <p>Manage courses and duration.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>Add Subject</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Code</th>
              <th>Duration (slots)</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s._id}>
                <td>{s.name}</td>
                <td>{s.code || '-'}</td>
                <td>{s.duration ?? 1}</td>
                <td>{s.type || 'theory'}</td>
                <td>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(s)}>Edit</button>
                  <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: '0.5rem' }} onClick={() => remove(s._id)}>Deactivate</button>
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
              <h2>{editing ? 'Edit Subject' : 'Add Subject'}</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Code (optional)</label>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Duration (periods)</label>
                <input type="number" min={1} value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="theory">Theory</option>
                  <option value="lab">Lab</option>
                  <option value="both">Both</option>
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
