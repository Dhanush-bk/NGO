import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import NgoDashboard from './pages/NgoDashboard.jsx';
import VolunteerDashboard from './pages/VolunteerDashboard.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

function HomeRoute() {
  const { user, booting } = useAuth();

  if (booting) {
    return <LoadingScreen />;
  }

  if (user) {
    return <Navigate to={user.role === 'ngo' ? '/ngo' : '/volunteer'} replace />;
  }

  return <AuthPage />;
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-go-radial px-6">
      <div className="panel w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-pulse rounded-2xl bg-go-primary/15" />
        <p className="text-lg font-semibold text-slate-800">Loading GO.help...</p>
        <p className="mt-2 text-sm text-slate-500">
          Preparing your role-based dashboard and notifications.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route element={<ProtectedRoute allowedRoles={['ngo']} />}>
        <Route path="/ngo" element={<NgoDashboard />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={['volunteer']} />}>
        <Route path="/volunteer" element={<VolunteerDashboard />} />
      </Route>
      <Route
        path="/dashboard"
        element={
          <RoleRedirect />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RoleRedirect() {
  const { user, booting } = useAuth();

  if (booting) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={user.role === 'ngo' ? '/ngo' : '/volunteer'} replace />;
}

