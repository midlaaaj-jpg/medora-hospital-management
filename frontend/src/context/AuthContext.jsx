import { useCallback, useEffect, useMemo, useState } from 'react';
import { setUnauthorizedHandler } from '../api/axios';
import {
  fetchMeRequest,
  loginRequest,
  logoutRequest,
  registerPatientRequest,
} from '../api/authApi';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../utils/storage';

import { AuthContext } from './authContextValue';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      clearSession();
      return null;
    }

    try {
      const response = await fetchMeRequest();
      const userData = response?.data || null;
      if (userData) {
        setUser(userData);
        setToken(currentToken);
        return userData;
      }
      clearSession();
      return null;
    } catch (error) {
      // Only clear session on authentication failure (401); preserve session on transient network/403 issues
      if (error?.response?.status === 401) {
        clearSession();
      }
      return null;
    }
  }, [clearSession]);

  // Verify the authenticated session using GET /api/accounts/me/ on reload
  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await fetchMeRequest();
        if (active && response?.data) {
          setUser(response.data);
          setToken(existingToken);
        } else if (active) {
          clearSession();
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };

    verifySession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async ({ username, password, rememberMe = true }) => {
    const response = await loginRequest({ username, password });
    const receivedToken = response?.token;
    const loginUser = response?.user;

    if (!receivedToken || !loginUser) {
      throw new Error('Unexpected response from login server.');
    }

    setStoredToken(receivedToken, rememberMe);
    setToken(receivedToken);
    setUser(loginUser);

    // Hydrate full user details (first_name, last_name, email) from /api/accounts/me/
    try {
      const meResponse = await fetchMeRequest();
      if (meResponse?.data) {
        setUser(meResponse.data);
        return meResponse.data;
      }
    } catch {
      // Retain basic user info returned by login endpoint
    }

    return loginUser;
  }, []);

  const registerPatient = useCallback(async (payload) => {
    return registerPatientRequest(payload);
  }, []);

  const logout = useCallback(async () => {
    const currentToken = getStoredToken();
    try {
      if (currentToken) {
        await logoutRequest();
      }
    } catch {
      // Always clear local session state even if server token was already removed
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      role: user?.role || null,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      registerPatient,
      refreshUser,
    }),
    [user, token, loading, login, logout, registerPatient, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
