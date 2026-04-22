import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function LoadingShell() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-go-radial px-6">
      <div className="panel w-full max-w-sm p-8 text-center">
        <p className="text-lg font-semibold text-slate-800">Loading GO.help...</p>
        <p className="mt-2 text-sm text-slate-500">Checking your session.</p>
      </div>
    </div>
  );
}

export default function ProtectedRoute({ allowedRoles = [] }) {
  const { user, booting } = useAuth();

  if (booting) {
    return <LoadingShell />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'ngo' ? '/ngo' : '/volunteer'} replace />;
  }

  return <Outlet />;
}

