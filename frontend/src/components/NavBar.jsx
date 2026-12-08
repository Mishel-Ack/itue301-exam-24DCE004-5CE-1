import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="nav">
      <Link className="brand" to={token ? '/my-parcels' : '/'}>
        <span className="brand-mark">SP</span>
        SwiftParcel
      </Link>
      <nav>
        {!token && <Link to="/">Login</Link>}
        {token && <Link to="/book">Book</Link>}
        {token && <Link to="/my-parcels">My Parcels</Link>}
        {token && role === 'agent' && <Link to="/agent">Agent Panel</Link>}
      </nav>
      {token && (
        <div className="nav-user">
          <span>{customer?.name || 'Signed in'} · {role}</span>
          <button type="button" onClick={handleLogout}>Logout</button>
        </div>
      )}
    </header>
  );
}
