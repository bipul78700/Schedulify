import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function ScheduleView() {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState({});
  const [conflicts, setConflicts] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [form, setForm] = useState({ teacherId: '', classroomId: '', subjectId: '', timeSlotId: '', day: 0, classGroup: '' });
  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  const loadSchedule = () => {
    const params = { ...filter };
    if (isTeacher && user?.teacherId) params.teacherId = user.teacherId;
    if (user?.role === 'student' && user?.className) params.classGroup = user.className;
    api.get('/schedule', { params }).then((res) => setSchedule(res.data)).catch((e) => setError(e.response?.data?.message || 'Failed to load'));
  };

  useEffect(() => {
    loadSchedule();
    api.get('/time-slots').then((res) => setTimeSlots(res.data)).catch(() => {});
    if (isAdmin) {
      api.get('/teachers').then((res) => setTeachers(res.data)).catch(() => {});
    }
    if (isAdmin || isTeacher) {
      api.get('/classrooms').then((res) => setClassrooms(res.data)).catch(() => {});
      api.get('/subjects').then((res) => setSubjects(res.data)).catch(() => {});
      api.get('/schedule/conflicts').then((res) => setConflicts(res.data)).catch(() => setConflicts({ conflicts: [] }));
    }
    setLoading(false);
  }, [user?.role, user?.teacherId, user?.className, isAdmin, isTeacher]);

  useEffect(() => {
    loadSchedule();
  }, [filter.teacherId, filter.classroomId, filter.day]);

  const openAddEntry = () => {
    setEditingEntry(null);
    setForm({
      teacherId: teachers[0]?._id || '',
      classroomId: classrooms[0]?._id || '',
      subjectId: subjects[0]?._id || '',
      timeSlotId: timeSlots[0]?._id || '',
      day: 0,
      classGroup: '',
    });
    setModalOpen(true);
  };

  const openAddSelfEntry = () => {
    setEditingEntry(null);
    setForm({
      teacherId: user?.teacherId || '',
      classroomId: classrooms[0]?._id || '',
      subjectId: subjects[0]?._id || '',
      timeSlotId: timeSlots[0]?._id || '',
      day: 0,
      classGroup: user?.className || '',
    });
    setModalOpen(true);
  };

  const openEditEntry = (e) => {
    setEditingEntry(e);
    setForm({
      teacherId: e.teacherId?._id || e.teacherId,
      classroomId: e.classroomId?._id || e.classroomId,
      subjectId: e.subjectId?._id || e.subjectId,
      timeSlotId: e.timeSlotId?._id || e.timeSlotId,
      day: e.day,
      classGroup: e.classGroup || '',
    });
    setModalOpen(true);
  };

  const saveEntry = async () => {
    try {
      if (editingEntry) {
        await api.put(`/schedule/${editingEntry._id}`, form);
      } else {
        await api.post('/schedule', form);
      }
      setModalOpen(false);
      loadSchedule();
      if (isAdmin) api.get('/schedule/conflicts').then((r) => setConflicts(r.data)).catch(() => {});
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    }
  };

  const saveSelfEntry = async () => {
    try {
      await api.post('/schedule/self', {
        classroomId: form.classroomId,
        subjectId: form.subjectId,
        timeSlotId: form.timeSlotId,
        day: form.day,
        classGroup: form.classGroup,
      });
      setModalOpen(false);
      loadSchedule();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    }
  };

  const deleteEntry = async (id) => {
    if (!confirm('Delete this schedule entry?')) return;
    try {
      await api.delete(`/schedule/${id}`);
      loadSchedule();
      if (isAdmin) api.get('/schedule/conflicts').then((r) => setConflicts(r.data)).catch(() => {});
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const exportExcel = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/schedule/export/excel', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'timetable.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.message || 'Export failed');
    }
  };

  // Build grid: rows = time slots, cols = days; cell = list of entries for that day+slot
  const slotsOrdered = [...timeSlots].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const grid = {};
  schedule.forEach((s) => {
    const slotId = (s.timeSlotId?._id || s.timeSlotId)?.toString?.() || s.timeSlotId;
    const key = `${s.day}-${slotId}`;
    if (!grid[key]) grid[key] = [];
    grid[key].push(s);
  });

  if (loading) return <div>Loading...</div>;

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>{isAdmin ? 'Schedule View' : isTeacher ? 'My Schedule' : 'Class Timetable'}</h1>
          <p>
            View and manage timetable.
            {isAdmin && ' Export to Excel or check for conflicts.'}
          </p>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={exportExcel}>
              Export Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={openAddEntry}>
              Add Entry
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
              Print / Save as PDF
            </button>
            {conflicts?.hasConflicts && (
              <span className="alert alert-error" style={{ margin: 0, padding: '0.5rem 0.75rem' }}>
                {conflicts.conflicts.length} conflict(s) detected
              </span>
            )}
          </div>
        )}
        {isTeacher && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={openAddSelfEntry}>
              Add My Class
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
              Print / Save as PDF
            </button>
          </div>
        )}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {isAdmin && (
        <div className="form-row" style={{ marginBottom: '1rem' }}>
          <div className="form-group" style={{ maxWidth: '200px' }}>
            <label>Teacher</label>
            <select
              value={filter.teacherId || ''}
              onChange={(e) => setFilter({ ...filter, teacherId: e.target.value || undefined })}
            >
              <option value="">All</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ maxWidth: '200px' }}>
            <label>Classroom</label>
            <select
              value={filter.classroomId || ''}
              onChange={(e) => setFilter({ ...filter, classroomId: e.target.value || undefined })}
            >
              <option value="">All</option>
              {classrooms.map((c) => (
                <option key={c._id} value={c._id}>{c.roomNumber}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ maxWidth: '160px' }}>
            <label>Day</label>
            <select
              value={filter.day ?? ''}
              onChange={(e) => setFilter({ ...filter, day: e.target.value === '' ? undefined : Number(e.target.value) })}
            >
              <option value="">All</option>
              {DAYS.map((d, i) => (
                <option key={i} value={i}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {isAdmin && modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingEntry ? 'Edit Entry' : 'Add Schedule Entry'}</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Teacher</label>
                <select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} required>
                  {teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Classroom</label>
                <select value={form.classroomId} onChange={(e) => setForm({ ...form, classroomId: e.target.value })} required>
                  {classrooms.map((c) => <option key={c._id} value={c._id}>{c.roomNumber}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Subject</label>
                <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
                  {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Time Slot</label>
                <select value={form.timeSlotId} onChange={(e) => setForm({ ...form, timeSlotId: e.target.value })} required>
                  {timeSlots.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.startTime}-{s.endTime})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Day</label>
                <select value={form.day} onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}>
                  {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Class / Group (optional)</label>
                <input value={form.classGroup} onChange={(e) => setForm({ ...form, classGroup: e.target.value })} placeholder="e.g. 10-A" />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={saveEntry}>Save</button>
            </div>
          </div>
        </div>
      )}

      {isTeacher && modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add My Class</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Classroom</label>
                <select value={form.classroomId} onChange={(e) => setForm({ ...form, classroomId: e.target.value })} required>
                  {classrooms.map((c) => <option key={c._id} value={c._id}>{c.roomNumber}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Subject</label>
                <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
                  {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Time Slot</label>
                <select value={form.timeSlotId} onChange={(e) => setForm({ ...form, timeSlotId: e.target.value })} required>
                  {timeSlots.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.startTime}-{s.endTime})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Day</label>
                <select value={form.day} onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}>
                  {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Class / Group (optional)</label>
                <input value={form.classGroup} onChange={(e) => setForm({ ...form, classGroup: e.target.value })} placeholder="e.g. 10-A" />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={saveSelfEntry}>Save</button>
            </div>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="timetable-grid">
          <thead>
            <tr>
              <th className="timetable-cell head">Time</th>
              {DAYS.slice(0, 5).map((d, i) => (
                <th key={i} className="timetable-cell head">{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slotsOrdered.map((slot) => (
              <tr key={slot._id}>
                <td className="timetable-cell head">
                  {slot.name}<br />
                  <small style={{ color: 'var(--text-muted)' }}>{slot.startTime} - {slot.endTime}</small>
                </td>
                {[0, 1, 2, 3, 4].map((day) => {
                  const key = `${day}-${slot._id}`;
                  const entries = grid[key] || [];
                  return (
                    <td key={day} className={`timetable-cell ${entries.length ? 'filled' : ''}`}>
                      {entries.map((e) => (
                        <div key={e._id} style={{ marginBottom: '0.35rem', fontSize: '0.85rem' }}>
                          <strong>{e.subjectId?.name || '-'}</strong>
                          <br />
                          {e.teacherId?.name || '-'} · {e.classroomId?.roomNumber || '-'}
                          {e.classGroup && <><br /><small>{e.classGroup}</small></>}
                        </div>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isAdmin && schedule.length > 0 && (
        <>
          <h2 style={{ marginTop: '2rem', marginBottom: '0.75rem' }}>All entries (edit / delete)</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Time</th>
                  <th>Subject</th>
                  <th>Teacher</th>
                  <th>Room</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((e) => (
                  <tr key={e._id}>
                    <td>{DAYS[e.day]}</td>
                    <td>{e.timeSlotId?.name} {e.timeSlotId?.startTime}-{e.timeSlotId?.endTime}</td>
                    <td>{e.subjectId?.name}</td>
                    <td>{e.teacherId?.name}</td>
                    <td>{e.classroomId?.roomNumber}</td>
                    <td>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditEntry(e)}>Edit</button>
                      <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: '0.5rem' }} onClick={() => deleteEntry(e._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
