import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();

  return (
    <>
      <div className="page-header">
        <h1>Profile</h1>
        <p>Your account information.</p>
      </div>
      <div className="table-wrap" style={{ maxWidth: '480px' }}>
        <table>
          <tbody>
            <tr><td><strong>Name</strong></td><td>{user?.name}</td></tr>
            <tr><td><strong>Email</strong></td><td>{user?.email}</td></tr>
            <tr><td><strong>Role</strong></td><td>{user?.role}</td></tr>
            {user?.className && <tr><td><strong>Class / Section</strong></td><td>{user.className}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
