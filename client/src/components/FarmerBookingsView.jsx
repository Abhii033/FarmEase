import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyBookings, updateBookingStatus } from '../services/bookingService';
import formatDate from '../utils/formatDate';

function FarmerBookingsView() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState('');

  async function loadBookings() {
    try {
      setLoading(true);
      setError('');
      const data = await getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleCancelBooking(bookingId) {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    try {
      setActionId(bookingId);
      setError('');
      await updateBookingStatus(bookingId, 'cancelled');
      setBookings((prev) =>
        prev.map((item) =>
          item._id === bookingId ? { ...item, status: 'cancelled' } : item
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId('');
    }
  }

  const filteredBookings =
    statusFilter === 'all'
      ? bookings
      : bookings.filter((item) => item.status === statusFilter);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>My Bookings</h1>
          <p className="page-subtitle">
            Track your equipment rental requests and upcoming bookings.
          </p>
        </div>
        <Link to="/equipment" className="btn btn-primary btn-sm">
          Rent More Equipment
        </Link>
      </div>

      <div className="filter-pills" role="group" aria-label="Booking status filter">
        {['all', 'pending', 'approved', 'completed', 'rejected', 'cancelled'].map(
          (status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`pill-btn ${statusFilter === status ? 'active' : ''}`}
            >
              {status === 'all' ? 'All' : status}
            </button>
          )
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="status-message">Loading your bookings...</p>
      ) : filteredBookings.length === 0 ? (
        <div className="empty-state">
          <h2>No bookings found</h2>
          <p>
            {bookings.length === 0
              ? 'You have not requested any farm equipment yet.'
              : 'No bookings match the selected status filter.'}
          </p>
        </div>
      ) : (
        <div className="booking-list">
          {filteredBookings.map((booking) => (
            <article key={booking._id} className="booking-card">
              <div className="booking-card-header">
                <div>
                  <h3>
                    {booking.equipment ? (
                      <Link
                        to={`/equipment/${booking.equipment._id}`}
                        className="booking-equip-link"
                      >
                        {booking.equipment.name}
                      </Link>
                    ) : (
                      'Equipment Listing'
                    )}
                  </h3>
                  <p className="booking-meta">
                    {booking.equipment?.category} &bull;{' '}
                    {booking.equipment?.location}
                  </p>
                </div>
                <span className={`status-badge status-${booking.status}`}>
                  {booking.status}
                </span>
              </div>

              <div className="booking-details-grid">
                <p>
                  <strong>Dates:</strong> {formatDate(booking.startDate)} &ndash;{' '}
                  {formatDate(booking.endDate)} ({booking.totalDays}{' '}
                  {booking.totalDays === 1 ? 'day' : 'days'})
                </p>
                <p>
                  <strong>Total Price:</strong> &#8377;{booking.totalPrice}
                </p>
                {booking.owner && (
                  <p>
                    <strong>Owner:</strong> {booking.owner.name}
                    {booking.owner.phone ? ` (${booking.owner.phone})` : ''}
                  </p>
                )}
                {booking.notes && (
                  <p>
                    <strong>Notes:</strong> {booking.notes}
                  </p>
                )}
              </div>

              {(booking.status === 'pending' || booking.status === 'approved') && (
                <div className="booking-actions">
                  <button
                    type="button"
                    onClick={() => handleCancelBooking(booking._id)}
                    disabled={actionId === booking._id}
                    className="btn btn-danger btn-sm"
                  >
                    {actionId === booking._id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default FarmerBookingsView;
