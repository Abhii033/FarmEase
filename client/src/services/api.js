const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/**
 * Shared fetch helper that attaches the JWT token (when present) and throws readable errors.
 */
async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('farmease_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message || 'Something went wrong. Please try again.'
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export { API_BASE_URL, apiRequest };
