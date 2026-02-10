import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role !== 'admin') return;
    api.get('/stats').then((res) => setStats(res.data)).catch((err) => setError(err.response?.data?.message || 'Failed to load stats'));
  }, [user?.role]);

  if (user?.role !== 'admin') {
    return (
      <div className="page-header">
        <h1>Welcome, {user?.name}</h1>
        <p>Use the sidebar to view your schedule or profile.</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>Overview of your institution's scheduling data.</p>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="value">{stats.teachers}</div>
            <div className="label">Teachers</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.classrooms}</div>
            <div className="label">Classrooms</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.subjects}</div>
            <div className="label">Subjects</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.scheduleEntries}</div>
            <div className="label">Schedule Entries</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.users}</div>
            <div className="label">Users</div>
          </div>
        </div>
      )}
    </>
  );
}
