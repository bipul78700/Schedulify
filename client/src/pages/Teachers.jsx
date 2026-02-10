import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Teachers() {
  const [list, setList] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    subjects: [],
    maxHoursPerDay: 6,
    availability: [],
  });

  const load = () => {
    api.get('/teachers').then((res) => setList(res.data)).catch((e) => setError(e.response?.data?.message || 'Failed to load'));
  };

  useEffect(() => {
    load();
    api.get('/subjects').then((res) => setSubjects(res.data)).catch(() => {});
    api.get('/time-slots').then((res) => setTimeSlots(res.data)).catch(() => {});
    setLoading(false);
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      subjects: [],
      maxHoursPerDay: 6,
      availability: Array.from({ length: 5 }, (_, i) => ({ day: i, slots: [] })),
    });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      name: t.name || '',
      email: t.email || '',
      subjects: (t.subjects || []).map((s) => s._id || s),
      maxHoursPerDay: t.maxHoursPerDay ?? 6,
      availability: (t.availability && t.availability.length) ? t.availability : Array.from({ length: 5 }, (_, i) => ({ day: i, slots: [] })),
    });
    setModalOpen(true);
  };

  const toggleSubject = (id) => {
    setForm((f) => ({
      ...f,
      subjects: f.subjects.includes(id) ? f.subjects.filter((x) => x !== id) : [...f.subjects, id],
    }));
  };

  const toggleSlot = (dayIndex, slotId) => {
    setForm((f) => {
      const av = [...(f.availability || [])];
      while (av.length <= dayIndex) av.push({ day: av.length, slots: [] });
      const day = av[dayIndex];
      const slots = day.slots || [];
      const newSlots = slots.includes(slotId)
        ? slots.filter((x) => (x._id || x).toString() !== (slotId._id || slotId).toString())
        : [...slots, slotId];
      av[dayIndex] = { ...day, day: dayIndex, slots: newSlots };
      return { ...f, availability: av };
    });
  };

  const save = async () => {
    try {
      const availability = form.availability
        .map((a) => ({
          day: a.day,
          slots: (a.slots || []).map((s) => (s._id || s).toString?.() || s),
        }))
        .filter((a) => a.slots && a.slots.length > 0);
      const payload = {
        name: form.name,
        email: form.email || undefined,
        subjects: form.subjects,
        maxHoursPerDay: form.maxHoursPerDay,
        availability,
      };
      if (editing) await api.put(`/teachers/${editing._id}`, payload);
      else await api.post('/teachers', payload);
      setModalOpen(false);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Save failed');
    }
  };

  const remove = async (id) => {
    if (!confirm('Deactivate this teacher?')) return;
    try {
      await api.delete(`/teachers/${id}`);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Delete failed');
    }
  };

  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  if (loading) return <div>Loading...</div>;

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Teachers</h1>
          <p>Manage faculty and their subject assignments.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>Add Teacher</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Subjects</th>
              <th>Max hrs/day</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t._id}>
                <td>{t.name}</td>
                <td>{t.email || '-'}</td>
                <td>{(t.subjects || []).map((s) => s.name || s).join(', ') || '-'}</td>
                <td>{t.maxHoursPerDay ?? 6}</td>
                <td>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(t)}>Edit</button>
                  <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: '0.5rem' }} onClick={() => remove(t._id)}>Deactivate</button>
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
              <h2>{editing ? 'Edit Teacher' : 'Add Teacher'}</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email (optional)</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Subjects</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {subjects.map((s) => (
                    <label key={s._id} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <input type="checkbox" checked={form.subjects.includes(s._id)} onChange={() => toggleSubject(s._id)} />
                      {s.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Max hours per day</label>
                <input type="number" min={1} max={8} value={form.maxHoursPerDay} onChange={(e) => setForm({ ...form, maxHoursPerDay: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Availability (day → slots)</label>
                {dayNames.map((name, i) => (
                  <div key={i} style={{ marginBottom: '0.5rem' }}>
                    <strong>{name}:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.25rem' }}>
                      {timeSlots.map((slot) => {
                        const slotId = slot._id;
                        const av = form.availability[i];
                        const checked = av?.slots?.some((x) => (x._id || x).toString() === slotId.toString());
                        return (
                          <label key={slot._id} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem' }}>
                            <input type="checkbox" checked={!!checked} onChange={() => toggleSlot(i, slotId)} />
                            {slot.name}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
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
