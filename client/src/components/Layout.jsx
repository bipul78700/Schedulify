import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div style={{ padding: '0 1.25rem 1rem', borderBottom: '1px solid var(--border)', marginBottom: '0.5rem' }}>
          <strong style={{ color: 'var(--primary)' }}>Schedulify</strong>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {user?.name} ({user?.role})
          </div>
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li><NavLink to="/dashboard">Dashboard</NavLink></li>
            {isAdmin && (
              <>
                <li><NavLink to="/teachers">Teachers</NavLink></li>
                <li><NavLink to="/classrooms">Classrooms</NavLink></li>
                <li><NavLink to="/subjects">Subjects</NavLink></li>
                <li><NavLink to="/time-slots">Time Slots</NavLink></li>
                <li><NavLink to="/timetable">Timetable Generator</NavLink></li>
                <li><NavLink to="/schedule">Schedule View</NavLink></li>
                <li><NavLink to="/users">Users</NavLink></li>
              </>
            )}
            {user?.role === 'teacher' && (
              <>
                <li><NavLink to="/schedule">My Schedule</NavLink></li>
              </>
            )}
            {user?.role === 'student' && (
              <>
                <li><NavLink to="/schedule">Class Timetable</NavLink></li>
              </>
            )}
            <li><NavLink to="/profile">Profile</NavLink></li>
          </ul>
        </nav>
        <div style={{ padding: '1rem 1.25rem', marginTop: 'auto' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout} style={{ width: '100%' }}>
            Logout
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
