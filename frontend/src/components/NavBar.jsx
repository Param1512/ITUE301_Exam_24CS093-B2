import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  const home = token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/';

  return (
    <header className="site-header">
      <nav className="nav container" aria-label="Main navigation">
        <Link className="brand" to={home}><span className="brand-mark">SP</span>SwiftParcel</Link>
        {token && (
          <>
            <div className="nav-links">
              {role === 'customer' && (
                <>
                  <Link to="/book" aria-current={pathname === '/book' ? 'page' : undefined}>Book parcel</Link>
                  <Link to="/my-parcels" aria-current={pathname === '/my-parcels' ? 'page' : undefined}>My parcels</Link>
                </>
              )}
              {role === 'agent' && (
                <Link to="/agent" aria-current={pathname === '/agent' ? 'page' : undefined}>Agent panel</Link>
              )}
            </div>
            <div className="nav-account">
              <span>{customer?.name}</span>
              <button className="secondary" type="button" onClick={handleLogout}>Log out</button>
            </div>
          </>
        )}
      </nav>
    </header>
  );
}
