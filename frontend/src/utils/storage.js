const TOKEN_KEY = 'medora_auth_token';
const THEME_KEY = 'medora_theme';

export function getStoredToken() {
  try {
    return (
      localStorage.getItem(TOKEN_KEY) ||
      sessionStorage.getItem(TOKEN_KEY) ||
      null
    );
  } catch {
    return null;
  }
}

export function setStoredToken(token, rememberMe = true) {
  try {
    clearStoredToken();
    if (!token) return;
    if (rememberMe) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function setStoredTheme(theme) {
  try {
    if (theme === 'dark' || theme === 'light') {
      localStorage.setItem(THEME_KEY, theme);
    }
  } catch {
    // Ignore storage access errors
  }
}
