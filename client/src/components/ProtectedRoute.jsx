import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
  const {
    isAuthenticated,
    user,
    loading,
    token,
    authError,
    retrySession,
  } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container">
        <p className="status-message">Checking session...</p>
      </div>
    );
  }

  if (token && authError) {
    return (
      <div className="container">
        <div className="alert alert-error">
          Could not verify your session: {authError}
        </div>
        <button
          type="button"
          onClick={retrySession}
          className="btn btn-outline btn-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="container">
        <div className="alert alert-error">
          You do not have permission to view this page.
        </div>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
