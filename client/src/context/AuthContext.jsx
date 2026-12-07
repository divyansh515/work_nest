import { createContext, useCallback, useEffect, useState } from 'react';
import {
  getMeRequest,
  loginRequest,
  registerRequest,
  updateProfileRequest,
} from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('worknest_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('worknest_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('worknest_token')));

  const persistAuth = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    localStorage.setItem('worknest_user', JSON.stringify(nextUser));
    if (nextToken) {
      setToken(nextToken);
      localStorage.setItem('worknest_token', nextToken);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('worknest_token');
    localStorage.removeItem('worknest_user');
    localStorage.removeItem('worknest_workspace_id');
  }, []);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const freshUser = await getMeRequest();
        if (active) {
          persistAuth(freshUser, token);
        }
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    hydrate();
    return () => {
      active = false;
    };
  }, [token, persistAuth, logout]);

  const register = async (payload) => {
    const data = await registerRequest(payload);
    persistAuth(data.user, data.token);
    if (data.defaultWorkspace?._id) {
      localStorage.setItem('worknest_workspace_id', data.defaultWorkspace._id);
    }
    return data;
  };

  const login = async (payload) => {
    const data = await loginRequest(payload);
    persistAuth(data.user, data.token);
    return data;
  };

  const updateProfile = async (payload) => {
    const updated = await updateProfileRequest(payload);
    persistAuth(updated, token);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        register,
        login,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
