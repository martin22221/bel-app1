import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

// <ProtectedRoute /> иска вход, <ProtectedRoute role="TEACHER" /> иска и роля
function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p>Зареждане…</p>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;

  return children ?? <Outlet />;
}

export default ProtectedRoute;
