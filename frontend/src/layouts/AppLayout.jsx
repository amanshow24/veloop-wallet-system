import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isPrivileged = ['ADMIN', 'INTERNAL'].includes(user?.role);
  const homePath = isPrivileged ? '/admin' : '/wallet';

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to={homePath} aria-label="VELoop Rewards home">
          <span className="brand-mark brand-mark-small" aria-hidden="true">V</span>
          <span>VELoop <span className="brand-light">Rewards</span></span>
        </NavLink>
        <nav aria-label="Main navigation">
          {!isPrivileged ? (
            <>
              <NavLink to="/wallet" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                Wallet
              </NavLink>
              <NavLink to="/payout" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                Payout
              </NavLink>
            </>
          ) : (
            <NavLink to="/admin" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              Administration
            </NavLink>
          )}
        </nav>
        <div className="user-menu">
          <span className="user-name">{user?.name}</span>
          <button className="sign-out-button" type="button" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;
