import { useState, useEffect } from 'react';
import api from '../services/api';

export default function TimeSlots() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', startTime: '09:00', endTime: '10:00', order: 0 });

  const load = () => api.get('/time-slots').then((res) => setList(res.data)).catch((e) => setError(e.response?.data?.message || 'Failed to load'));

  useEffect(() => {
    load();
    setLoading(false);
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: `Period ${list.length + 1}`, startTime: '09:00', endTime: '10:00', order: list.length });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      name: s.name,
      startTime: s.startTime || '09:00',
      endTime: s.endTime || '10:00',
      order: s.order ?? 0,
    });
    setModalOpen(true);
  };

  const save = async () => {
    try {
      if (editing) await api.put(`/time-slots/${editing._id}`, form);
      else await api.post('/time-slots', form);
      setModalOpen(false);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Save failed');
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this time slot?')) return;
    try {
      await api.delete(`/time-slots/${id}`);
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
          <h1>Time Slots</h1>
          <p>Define periods (e.g. 9:00–10:00) for the timetable.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>Add Time Slot</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Start</th>
              <th>End</th>
              <th>Order</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s._id}>
                <td>{s.name}</td>
                <td>{s.startTime}</td>
                <td>{s.endTime}</td>
                <td>{s.order ?? 0}</td>
                <td>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(s)}>Edit</button>
                  <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: '0.5rem' }} onClick={() => remove(s._id)}>Delete</button>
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
              <h2>{editing ? 'Edit Time Slot' : 'Add Time Slot'}</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Period 1" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Time</label>
                  <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Order</label>
                <input type="number" min={0} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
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
