/**
 * Recursively flatten DRF error objects (including nested serializer errors
 * like { user: { username: ["..."] } }) into a flat dot-keyed map.
 */
function flattenErrors(obj, prefix = '', out = {}) {
  if (!obj || typeof obj !== 'object') return out;

  for (const [key, value] of Object.entries(obj)) {
    const fieldKey = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(value)) {
      const messages = value
        .map((item) => (typeof item === 'string' ? item : JSON.stringify(item)))
        .filter(Boolean);
      if (messages.length > 0) {
        out[fieldKey] = messages.join(' ');
      }
    } else if (typeof value === 'string') {
      out[fieldKey] = value;
    } else if (value && typeof value === 'object') {
      flattenErrors(value, fieldKey, out);
    }
  }

  return out;
}

export function parseApiError(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  if (!error) {
    return { message: fallback, fieldErrors: {}, status: null, code: null };
  }

  // Timeout error
  if (error.code === 'ECONNABORTED') {
    return {
      message: 'The request timed out. Please check your connection and try again.',
      fieldErrors: {},
      status: null,
      code: 'TIMEOUT',
    };
  }

  // Network / CORS / server unreachable
  if (!error.response) {
    return {
      message:
        'Network error: unable to reach the backend server. Ensure the Django server is running and CORS is configured.',
      fieldErrors: {},
      status: null,
      code: 'NETWORK_ERROR',
    };
  }

  const { status, data } = error.response;

  if (!data || typeof data !== 'object') {
    return {
      message:
        status === 403
          ? 'You do not have permission to access this resource.'
          : status === 401
            ? 'Your session has expired. Please sign in again.'
            : fallback,
      fieldErrors: {},
      status,
      code: `HTTP_${status}`,
    };
  }

  const fieldErrors = data.errors ? flattenErrors(data.errors) : {};

  let message = data.message || data.detail || '';
  if (!message && Object.keys(fieldErrors).length > 0) {
    if (fieldErrors.non_field_errors) {
      message = fieldErrors.non_field_errors;
    } else {
      message = 'Please review the highlighted fields and try again.';
    }
  }

  if (!message) {
    if (status === 400) message = 'Invalid request. Please check your input.';
    else if (status === 401) message = 'Your session has expired. Please sign in again.';
    else if (status === 403) message = 'You do not have permission to perform this action.';
    else if (status === 404) message = 'The requested resource was not found.';
    else if (status === 409) message = 'This action conflicts with existing data.';
    else if (status >= 500) message = 'A server error occurred. Please try again later.';
    else message = fallback;
  }

  return { message, fieldErrors, status, code: `HTTP_${status}` };
}
