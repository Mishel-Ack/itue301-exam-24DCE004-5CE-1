import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate('/');
  }

  function initials(name) {
    if (!name) return 'U';
    return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  }

  function isActive(path) {
    return location.pathname === path ? 'active' : '';
  }

  return (
    <header className="nav">
      <Link className="brand" to={token ? '/my-parcels' : '/'}>
        <span className="brand-mark">SP</span>
        SwiftParcel
      </Link>

      <nav>
        {!token && <Link to="/" className={isActive('/')}>Login</Link>}
        {token && <Link to="/book" className={isActive('/book')}>📦 Book</Link>}
        {token && <Link to="/my-parcels" className={isActive('/my-parcels')}>📋 My Parcels</Link>}
        {token && role === 'agent' && <Link to="/agent" className={isActive('/agent')}>🛠 Agent Panel</Link>}
      </nav>

      {token && (
        <div className="nav-user">
          <div className="user-pill">
            <span className="avatar">{initials(customer?.name)}</span>
            <span>{customer?.name?.split(' ')[0] || 'User'}</span>
            <span className="role-badge">{role}</span>
          </div>
          <button type="button" onClick={handleLogout}>Logout</button>
        </div>
      )}
    </header>
  );
}
