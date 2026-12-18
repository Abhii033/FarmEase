import FarmerBookingsView from '../components/FarmerBookingsView';
import OwnerDashboardView from '../components/OwnerDashboardView';
import { useAuth } from '../context/AuthContext';

function MyBookingsPage() {
  const { user } = useAuth();

  return (
    <div className="container">
      {user?.role === 'owner' ? <OwnerDashboardView /> : <FarmerBookingsView />}
    </div>
  );
}

export default MyBookingsPage;
