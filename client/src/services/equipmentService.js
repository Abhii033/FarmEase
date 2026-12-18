import { apiRequest } from './api';

export function getEquipmentList(filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.append(key, String(value).trim());
    }
  });

  const queryString = params.toString();
  return apiRequest(`/equipment${queryString ? `?${queryString}` : ''}`);
}

export function getEquipmentById(id) {
  return apiRequest(`/equipment/${id}`);
}

export function getMyEquipmentListings() {
  return apiRequest('/equipment/my-listings');
}

export function createEquipment(payload) {
  return apiRequest('/equipment', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEquipment(id, payload) {
  return apiRequest(`/equipment/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteEquipment(id) {
  return apiRequest(`/equipment/${id}`, {
    method: 'DELETE',
  });
}
