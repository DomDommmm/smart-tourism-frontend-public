const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
const TOKEN_KEY = 'smartplace_token';
const USER_KEY = 'smartplace_user';

let refreshRequest = null;

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY);

export const getStoredUser = () => {
  const rawUser = localStorage.getItem(USER_KEY);
  if (!rawUser) return null;

  try {
    return JSON.parse(rawUser);
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

const notifyUserUpdated = (user) => {
  window.dispatchEvent(new CustomEvent('smartplace:user-updated', { detail: user || null }));
};

const buildApiUrl = (path) => (
  path.startsWith('http')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
);

const parseResponsePayload = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return { success: false, message: text || 'Invalid server response' };
  }
};

export const setAuthSession = ({ token, accessToken, user } = {}) => {
  const nextToken = accessToken || token;
  if (nextToken) localStorage.setItem(TOKEN_KEY, nextToken);
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    notifyUserUpdated(user);
  }
};

export const clearAuthSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  notifyUserUpdated(null);
};

export const logoutSession = async () => {
  try {
    await fetch(buildApiUrl('/auth/logout'), {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'include'
    });
  } catch {
    // Local logout must complete even when the network is unavailable.
  } finally {
    clearAuthSession();
  }
};

export const buildQueryString = (params) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, value);
    }
  });

  return searchParams.toString();
};

const sendRequest = async (path, options = {}) => {
  const {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    signal
  } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers
  };

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const token = getAuthToken();
  if (auth && token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl(path), {
    method,
    headers: requestHeaders,
    body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
    signal,
    credentials: 'include'
  });

  const payload = await parseResponsePayload(response);
  return { response, payload };
};

const refreshAccessToken = async () => {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const { response, payload } = await sendRequest('/auth/refresh', {
        method: 'POST',
        auth: false
      });

      if (!response.ok || payload?.success === false) {
        throw new ApiError(payload?.message || 'Session refresh failed', response.status, payload);
      }

      setAuthSession(payload.data);
      return payload.data;
    })().finally(() => {
      refreshRequest = null;
    });
  }

  return refreshRequest;
};

const shouldAttemptRefresh = (path, auth, response) => {
  if (!auth || response.status !== 401) return false;

  const normalizedPath = path.startsWith('http') ? new URL(path).pathname : path;
  return !normalizedPath.includes('/auth/login')
    && !normalizedPath.includes('/auth/register')
    && !normalizedPath.includes('/auth/refresh')
    && !normalizedPath.includes('/auth/logout');
};

const redirectToLogin = () => {
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

export const apiRequest = async (path, options = {}) => {
  const { auth = true, retryOnUnauthorized = true } = options;
  let result = await sendRequest(path, options);

  if (
    retryOnUnauthorized
    && shouldAttemptRefresh(path, auth, result.response)
  ) {
    try {
      await refreshAccessToken();
      result = await sendRequest(path, {
        ...options,
        retryOnUnauthorized: false
      });
    } catch (refreshError) {
      clearAuthSession();
      redirectToLogin();
      throw refreshError;
    }
  }

  const { response, payload } = result;

  if (!response.ok || payload?.success === false) {
    const errorMessage = payload?.message || 'Request failed';

    if (response.status === 401) {
      clearAuthSession();
      redirectToLogin();
    }

    throw new ApiError(errorMessage, response.status, payload);
  }

  return payload;
};
