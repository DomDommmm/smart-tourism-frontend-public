import { apiRequest } from '../utils/api';

export const getPublicUserProfile = (userId, options = {}) => (
  apiRequest(`/users/${encodeURIComponent(userId)}/profile`, {
    auth: false,
    signal: options.signal
  })
);

export const getPublicUserStats = (userId, options = {}) => (
  apiRequest(`/users/${encodeURIComponent(userId)}/stats`, {
    auth: false,
    signal: options.signal
  })
);

export const updateCurrentUserProfile = (payload) => (
  apiRequest('/users/profile', {
    method: 'PUT',
    body: payload
  })
);
