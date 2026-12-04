import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// `roles` (opsional): daftar peran yang boleh membuka halaman ini.
// Peran lain dialihkan ke halaman utamanya masing-masing.
export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to={user?.role === 'employee' ? '/my-salary' : '/'} replace />;
  }
  return children;
}