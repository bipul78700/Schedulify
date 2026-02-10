import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Users() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/users').then((res) => setList(res.data)).catch((e) => setError(e.response?.data?.message || 'Failed to load'));
    setLoading(false);
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <>
      <div className="page-header">
        <h1>Users</h1>
        <p>All registered users (admin only).</p>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Class / Teacher</th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.className || u.teacherId || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
