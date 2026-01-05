const API_BASE = '/api';

// Check if online
export function isOnline() {
  return navigator.onLine;
}

// Generic fetch with offline handling and error handling
async function apiFetch(endpoint, options = {}) {
  if (!isOnline()) {
    throw new Error('You are offline. Data will be synced when connection is restored.');
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      let errorMessage = 'Request failed';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } catch (e) {
        // If response is not JSON, use status text
        errorMessage = response.statusText || errorMessage;
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    // Re-throw with more context if it's not already an Error
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Network error. Please check your connection and try again.');
  }
}

// Attendance API
export const attendanceAPI = {
  get: (projectId) => apiFetch(`/attendance/project/${projectId}`),
  getByDate: (projectId, date) => apiFetch(`/attendance/project/${projectId}/date/${date}`),
  submit: (data) => apiFetch('/attendance', { method: 'POST', body: JSON.stringify(data) }),
};

// DPR API
export const dprAPI = {
  get: (projectId) => apiFetch(`/dpr/project/${projectId}`),
  getByDate: (projectId, date) => apiFetch(`/dpr/project/${projectId}/date/${date}`),
  getWorkTypes: () => apiFetch('/dpr/work-types'),
  submit: (data) => {
    // Handle FormData for file uploads
    if (data instanceof FormData) {
      return fetch(`${API_BASE}/dpr`, {
        method: 'POST',
        body: data,
      }).then(async (response) => {
        if (!response.ok) {
          let errorMessage = 'Request failed';
          try {
            const errorData = await response.json();
            errorMessage = errorData.error || errorMessage;
          } catch (e) {
            errorMessage = response.statusText || errorMessage;
          }
          throw new Error(errorMessage);
        }
        return response.json();
      });
    }
    // Regular JSON submission
    return apiFetch('/dpr', { method: 'POST', body: JSON.stringify(data) });
  },
};

// Material API
export const materialAPI = {
  get: (projectId) => apiFetch(`/material/project/${projectId}`),
  getAll: () => apiFetch('/material'),
  submit: (data) => apiFetch('/material', { method: 'POST', body: JSON.stringify(data) }),
  approve: (id, data) => apiFetch(`/material/${id}/approve`, { method: 'PATCH', body: JSON.stringify(data) }),
};

// Project API
export const projectAPI = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/projects?${query}`);
  },
  get: (id) => apiFetch(`/projects/${id}`),
  create: (data) => apiFetch('/projects', { method: 'POST', body: JSON.stringify(data) }),
};

// AQI API
export const aqiAPI = {
  get: (latitude, longitude) => apiFetch(`/aqi?latitude=${latitude}&longitude=${longitude}`),
  getByProject: (projectId) => apiFetch(`/aqi/project/${projectId}`),
  refresh: (projectId) => apiFetch(`/aqi/project/${projectId}/refresh`, { method: 'POST' }),
};

// User API
export const userAPI = {
  login: (role) => apiFetch('/users/login', { method: 'POST', body: JSON.stringify({ role }) }),
};

