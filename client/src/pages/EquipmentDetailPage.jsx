import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import placeholderImg from '../assets/equipment-placeholder.svg';
import { useAuth } from '../context/AuthContext';
import { createBooking } from '../services/bookingService';
import { getEquipmentById } from '../services/equipmentService';

function getTodayDateString() {
  return new Date().toISOString().split('T')[0];
}

function calculateDaysBetween(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  if (end < start) return 0;
  const diffDays = Math.round((end - start) / (24 * 60 * 60 * 1000));
  return diffDays + 1;
}

function EquipmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startDate, setStartDate] = useState(getTodayDateString());
  const [endDate, setEndDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadDetail() {
      try {
        setLoading(true);
        setError('');
        const data = await getEquipmentById(id);
        if (isMounted) {
          setEquipment(data.equipment);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDetail();

    return () => {
      isMounted = false;
    };
  }, [id]);

  async function handleBookingSubmit(e) {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');

    if (!startDate || !endDate) {
      setBookingError('Please select both start and end dates.');
      return;
    }

    if (endDate < startDate) {
      setBookingError('End date must be on or after the start date.');
      return;
    }

    try {
      setSubmitting(true);
      await createBooking({
        equipmentId: equipment._id,
        startDate,
        endDate,
        notes,
      });
      setBookingSuccess('Booking request submitted successfully!');
      setNotes('');
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <p className="status-message">Loading equipment details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">{error}</div>
        <Link to="/equipment" className="btn btn-outline btn-sm">
          Back to Equipment
        </Link>
      </div>
    );
  }

  if (!equipment) {
    return null;
  }

  const totalDays = calculateDaysBetween(startDate, endDate);
  const estimatedTotal = totalDays * equipment.pricePerDay;

  return (
    <div className="container">
      <div className="breadcrumb-row">
        <Link to="/equipment" className="back-link">
          &larr; Back to Equipment
        </Link>
      </div>

      <div className="detail-layout">
        <section className="detail-card">
          <img
            src={equipment.imageUrl || placeholderImg}
            alt={equipment.name}
            className="detail-image"
            onError={(e) => {
              e.currentTarget.src = placeholderImg;
            }}
          />

          <div className="detail-content">
            <div className="detail-meta-top">
              <span className="category-tag">{equipment.category}</span>
              <span
                className={`availability-badge inline ${
                  equipment.available ? 'available' : 'unavailable'
                }`}
              >
                {equipment.available ? 'Available' : 'Unavailable'}
              </span>
            </div>

            <h1>{equipment.name}</h1>
            <p className="detail-price">
              <strong>&#8377;{equipment.pricePerDay}</strong> / day
            </p>
            <p className="detail-description">{equipment.description}</p>

            <div className="detail-specs">
              <p>
                <strong>Location:</strong> {equipment.location}
              </p>
              {equipment.owner && (
                <>
                  <p>
                    <strong>Owner:</strong> {equipment.owner.name}
                  </p>
                  {equipment.owner.phone && (
                    <p>
                      <strong>Phone:</strong> {equipment.owner.phone}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        <aside className="booking-panel">
          <h2>Request Rental</h2>

          {!equipment.available ? (
            <div className="alert alert-info">
              This equipment is currently marked as unavailable for booking.
            </div>
          ) : !isAuthenticated ? (
            <div>
              <p className="booking-note">
                Please log in with a farmer account to book this equipment.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="btn btn-primary btn-full"
              >
                Login to Book
              </button>
            </div>
          ) : user.role !== 'farmer' ? (
            <div className="alert alert-info">
              You are signed in as an equipment owner. Only farmer accounts can
              submit rental bookings.
            </div>
          ) : (
            <form onSubmit={handleBookingSubmit} className="form-stack">
              {bookingError && (
                <div className="alert alert-error">{bookingError}</div>
              )}
              {bookingSuccess && (
                <div className="alert alert-success">
                  {bookingSuccess}{' '}
                  <Link to="/my-bookings" className="inline-link">
                    View My Bookings
                  </Link>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="book-start">Start Date</label>
                <input
                  id="book-start"
                  type="date"
                  min={getTodayDateString()}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="book-end">End Date</label>
                <input
                  id="book-end"
                  type="date"
                  min={startDate || getTodayDateString()}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="book-notes">Notes (Optional)</label>
                <textarea
                  id="book-notes"
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any delivery or timing notes for the owner..."
                />
              </div>

              {totalDays > 0 && (
                <div className="price-summary">
                  <div>
                    <span>Duration:</span>
                    <strong>
                      {totalDays} {totalDays === 1 ? 'day' : 'days'}
                    </strong>
                  </div>
                  <div>
                    <span>Estimated Total:</span>
                    <strong>&#8377;{estimatedTotal}</strong>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Confirm Booking Request'}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

export default EquipmentDetailPage;
