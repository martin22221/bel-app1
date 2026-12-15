import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import Button from './ui/Button.jsx';

const linkClass = ({ isActive }) =>
  `font-semibold hover:text-primary ${isActive ? 'text-primary underline underline-offset-4' : ''}`;

function Layout() {
  const { user, loading, logout } = useAuth();

  return (
    <>
      <header className="border-b border-line bg-panel">
        <nav className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2">
          <span className="text-base font-extrabold text-primary">BEL-APP</span>
          <NavLink to="/" className={linkClass}>
            Табло
          </NavLink>
          <NavLink to="/topics" className={linkClass}>
            Теми
          </NavLink>
          <NavLink to="/stats" className={linkClass}>
            Статистика
          </NavLink>

          <div className="ml-auto flex min-w-0 items-center gap-3">
            {user && (
              <>
                <span className="truncate font-semibold">{user.name}</span>
                <Button variant="secondary" onClick={logout}>
                  Изход
                </Button>
              </>
            )}
            {!user && !loading && (
              <NavLink to="/login" className={linkClass}>
                Вход
              </NavLink>
            )}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </>
  );
}

export default Layout;
