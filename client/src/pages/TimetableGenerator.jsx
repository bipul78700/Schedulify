import { useState } from 'react';
import api from '../services/api';

export default function TimetableGenerator() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [options, setOptions] = useState({ clearExisting: true, periodsPerSubject: 2 });

  const generate = async () => {
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const { data } = await api.post('/schedule/generate', options);
      setMessage(`Generated ${data.generated} schedule entries.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Timetable Generator</h1>
        <p>Auto-generate timetable from teachers, classrooms, subjects, and time slots. No double-booking.</p>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      <div className="table-wrap" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={options.clearExisting}
              onChange={(e) => setOptions({ ...options, clearExisting: e.target.checked })}
            />
            Clear existing schedule before generating
          </label>
        </div>
        <div className="form-group" style={{ maxWidth: '200px' }}>
          <label>Periods per subject per week</label>
          <input
            type="number"
            min={1}
            max={10}
            value={options.periodsPerSubject}
            onChange={(e) => setOptions({ ...options, periodsPerSubject: Number(e.target.value) })}
          />
        </div>
        <button type="button" className="btn btn-primary" onClick={generate} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Timetable'}
        </button>
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Ensure teachers have subjects and availability set, and time slots/classrooms exist. Then use &quot;Schedule View&quot; to edit entries or export.
      </p>
    </>
  );
}
