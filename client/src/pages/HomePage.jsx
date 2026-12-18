import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function HomePage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="container">
      <section className="hero-card">
        <span className="badge">Farm Equipment Rental Platform</span>
        <h1>FarmEase</h1>
        <p className="intro-text">
          FarmEase connects farmers who need reliable agricultural machinery with
          equipment owners who want to rent out their tools and vehicles. Browse
          available equipment, check daily rental rates, and manage bookings in
          one simple place.
        </p>
        <div className="hero-actions">
          <Link to="/equipment" className="btn btn-primary">
            Browse Equipment
          </Link>
          {isAuthenticated ? (
            <Link to="/my-bookings" className="btn btn-outline">
              {user.role === 'owner' ? 'Manage Bookings & Listings' : 'View My Bookings'}
            </Link>
          ) : (
            <Link to="/register" className="btn btn-outline">
              Create Free Account
            </Link>
          )}
        </div>
      </section>

      <section className="overview-grid" aria-label="Platform Overview">
        <article className="info-card">
          <h2>For Farmers</h2>
          <p>
            Search tractors, harvesters, ploughs, and sprayers by category,
            location, and daily price without buying expensive machinery outright.
          </p>
        </article>
        <article className="info-card">
          <h2>For Equipment Owners</h2>
          <p>
            List idle farm equipment, set daily rental prices, and approve or
            decline incoming rental requests from local farmers.
          </p>
        </article>
        <article className="info-card">
          <h2>Simple Bookings</h2>
          <p>
            Pick rental dates, see the estimated total cost automatically, and
            track booking status from request to completion.
          </p>
        </article>
      </section>
    </div>
  );
}

export default HomePage;
