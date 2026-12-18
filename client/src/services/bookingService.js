import { apiRequest } from './api';

export function createBooking(payload) {
  return apiRequest('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getMyBookings() {
  return apiRequest('/bookings/my-bookings');
}

export function getOwnerBookingRequests() {
  return apiRequest('/bookings/owner-requests');
}

export function updateBookingStatus(bookingId, status) {
  return apiRequest(`/bookings/${bookingId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
