import { useEffect, useState } from 'react';
import {
  getOwnerBookingRequests,
  updateBookingStatus,
} from '../services/bookingService';
import {
  createEquipment,
  deleteEquipment,
  getMyEquipmentListings,
  updateEquipment,
} from '../services/equipmentService';
import OwnerEquipmentForm from './OwnerEquipmentForm';
import formatDate from '../utils/formatDate';

const EMPTY_FORM = {
  name: '',
  category: 'Tractor',
  description: '',
  pricePerDay: '',
  location: '',
  imageUrl: '',
  available: true,
};

function OwnerDashboardView() {
  const [activeTab, setActiveTab] = useState('requests');

  // Booking requests state
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');
  const [updatingBookingId, setUpdatingBookingId] = useState('');

  // Equipment listings state
  const [listings, setListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState('');

  // Add / edit form state
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [savingEquipment, setSavingEquipment] = useState(false);

  async function loadOwnerData() {
    setRequestsLoading(true);
    setListingsLoading(true);
    setRequestsError('');
    setListingsError('');

    const [requestsResult, listingsResult] = await Promise.allSettled([
      getOwnerBookingRequests(),
      getMyEquipmentListings(),
    ]);

    if (requestsResult.status === 'fulfilled') {
      setRequests(requestsResult.value.bookings || []);
    } else {
      setRequestsError(
        requestsResult.reason?.message || 'Failed to load booking requests.'
      );
    }

    if (listingsResult.status === 'fulfilled') {
      setListings(listingsResult.value.equipment || []);
    } else {
      setListingsError(
        listingsResult.reason?.message || 'Failed to load equipment listings.'
      );
    }

    setRequestsLoading(false);
    setListingsLoading(false);
  }

  useEffect(() => {
    loadOwnerData();
  }, []);

  async function handleBookingDecision(bookingId, nextStatus) {
    try {
      setUpdatingBookingId(bookingId);
      setRequestsError('');
      await updateBookingStatus(bookingId, nextStatus);
      setRequests((prev) =>
        prev.map((item) =>
          item._id === bookingId ? { ...item, status: nextStatus } : item
        )
      );
    } catch (err) {
      setRequestsError(err.message);
    } finally {
      setUpdatingBookingId('');
    }
  }

  function handleFormChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function handleStartEdit(item) {
    setEditingId(item._id);
    setFormError('');
    setFormSuccess('');
    setFormData({
      name: item.name,
      category: item.category,
      description: item.description,
      pricePerDay: String(item.pricePerDay),
      location: item.location,
      imageUrl: item.imageUrl || '',
      available: Boolean(item.available),
    });
    setActiveTab('equipment');
  }

  function handleCancelEdit() {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setFormError('');
  }

  async function handleEquipmentSubmit(e) {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const payload = {
      name: formData.name.trim(),
      category: formData.category,
      description: formData.description.trim(),
      pricePerDay: Number(formData.pricePerDay),
      location: formData.location.trim(),
      imageUrl: formData.imageUrl.trim(),
      available: formData.available,
    };

    try {
      setSavingEquipment(true);
      if (editingId) {
        const res = await updateEquipment(editingId, payload);
        setListings((prev) =>
          prev.map((item) => (item._id === editingId ? res.equipment : item))
        );
        setFormSuccess('Equipment updated successfully.');
        setEditingId(null);
      } else {
        const res = await createEquipment(payload);
        setListings((prev) => [res.equipment, ...prev]);
        setFormSuccess('New equipment listing added.');
      }
      setFormData(EMPTY_FORM);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSavingEquipment(false);
    }
  }

  async function handleToggleAvailability(item) {
    try {
      setListingsError('');
      const res = await updateEquipment(item._id, {
        available: !item.available,
      });
      setListings((prev) =>
        prev.map((entry) => (entry._id === item._id ? res.equipment : entry))
      );
    } catch (err) {
      setListingsError(err.message);
    }
  }

  async function handleDeleteEquipment(id) {
    if (!window.confirm('Delete this equipment listing permanently?')) {
      return;
    }

    try {
      setListingsError('');
      await deleteEquipment(id);
      setListings((prev) => prev.filter((item) => item._id !== id));
      if (editingId === id) {
        handleCancelEdit();
      }
    } catch (err) {
      setListingsError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Owner Dashboard</h1>
        <p className="page-subtitle">
          Manage incoming farmer booking requests and your listed equipment.
        </p>
      </div>

      <div className="tab-bar" role="tablist" aria-label="Owner dashboard sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'requests'}
          onClick={() => setActiveTab('requests')}
          className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
        >
          Booking Requests ({requests.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'equipment'}
          onClick={() => setActiveTab('equipment')}
          className={`tab-btn ${activeTab === 'equipment' ? 'active' : ''}`}
        >
          My Equipment ({listings.length})
        </button>
      </div>

      {activeTab === 'requests' ? (
        <section>
          {requestsError && (
            <div className="alert alert-error">{requestsError}</div>
          )}

          {requestsLoading ? (
            <p className="status-message">Loading booking requests...</p>
          ) : requests.length === 0 ? (
            <div className="empty-state">
              <h2>No booking requests yet</h2>
              <p>
                Once farmers request your equipment, their bookings will appear
                here for approval.
              </p>
            </div>
          ) : (
            <div className="booking-list">
              {requests.map((booking) => (
                <article key={booking._id} className="booking-card">
                  <div className="booking-card-header">
                    <div>
                      <h3>{booking.equipment?.name || 'Equipment'}</h3>
                      <p className="booking-meta">
                        Requested by {booking.farmer?.name || 'Farmer'}
                        {booking.farmer?.location
                          ? ` • ${booking.farmer.location}`
                          : ''}
                      </p>
                    </div>
                    <span className={`status-badge status-${booking.status}`}>
                      {booking.status}
                    </span>
                  </div>

                  <div className="booking-details-grid">
                    <p>
                      <strong>Dates:</strong> {formatDate(booking.startDate)}{' '}
                      &ndash; {formatDate(booking.endDate)} ({booking.totalDays}{' '}
                      {booking.totalDays === 1 ? 'day' : 'days'})
                    </p>
                    <p>
                      <strong>Total Payout:</strong> &#8377;{booking.totalPrice}
                    </p>
                    {booking.farmer?.phone && (
                      <p>
                        <strong>Farmer Phone:</strong> {booking.farmer.phone}
                      </p>
                    )}
                    {booking.notes && (
                      <p>
                        <strong>Notes:</strong> {booking.notes}
                      </p>
                    )}
                  </div>

                  {booking.status === 'pending' && (
                    <div className="booking-actions">
                      <button
                        type="button"
                        onClick={() =>
                          handleBookingDecision(booking._id, 'approved')
                        }
                        disabled={updatingBookingId === booking._id}
                        className="btn btn-primary btn-sm"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleBookingDecision(booking._id, 'rejected')
                        }
                        disabled={updatingBookingId === booking._id}
                        className="btn btn-danger btn-sm"
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {booking.status === 'approved' && (
                    <div className="booking-actions">
                      <button
                        type="button"
                        onClick={() =>
                          handleBookingDecision(booking._id, 'completed')
                        }
                        disabled={updatingBookingId === booking._id}
                        className="btn btn-outline btn-sm"
                      >
                        Mark Completed
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="owner-equipment-layout">
          <OwnerEquipmentForm
            formData={formData}
            editingId={editingId}
            formError={formError}
            formSuccess={formSuccess}
            savingEquipment={savingEquipment}
            onChange={handleFormChange}
            onSubmit={handleEquipmentSubmit}
            onCancelEdit={handleCancelEdit}
          />

          <div>
            {listingsError && (
              <div className="alert alert-error">{listingsError}</div>
            )}

            {listingsLoading ? (
              <p className="status-message">Loading your listings...</p>
            ) : listings.length === 0 ? (
              <div className="empty-state">
                <h2>No equipment listed yet</h2>
                <p>Use the form to add your first piece of farm equipment.</p>
              </div>
            ) : (
              <div className="booking-list">
                {listings.map((item) => (
                  <article key={item._id} className="booking-card">
                    <div className="booking-card-header">
                      <div>
                        <h3>{item.name}</h3>
                        <p className="booking-meta">
                          {item.category} &bull; {item.location} &bull; &#8377;
                          {item.pricePerDay}/day
                        </p>
                      </div>
                      <span
                        className={`availability-badge inline ${
                          item.available ? 'available' : 'unavailable'
                        }`}
                      >
                        {item.available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    <p className="owner-item-desc">{item.description}</p>

                    <div className="booking-actions">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        className="btn btn-outline btn-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(item)}
                        className="btn btn-outline btn-sm"
                      >
                        {item.available ? 'Mark Unavailable' : 'Mark Available'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEquipment(item._id)}
                        className="btn btn-danger btn-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export default OwnerDashboardView;
