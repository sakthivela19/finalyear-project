import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('gov_auth_token') || null);
  const [loading, setLoading] = useState(true);

  // Load user profile if token exists on initial mount
  useEffect(() => {
    const fetchCurrentUser = async () => {
      if (token) {
        try {
          const res = await api.get('/auth/me');
          if (res.data.success) {
            setUser(res.data.user);
            localStorage.setItem('gov_user_data', JSON.stringify(res.data.user));
          }
        } catch (err) {
          console.error('Session verification error:', err);
          logout();
        }
      }
      setLoading(false);
    };

    fetchCurrentUser();
  }, [token]);

  const login = async (email, password, portal) => {
    const res = await api.post('/auth/login', {
      email,
      password,
      ...(portal ? { portal } : {}),
    });
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('gov_auth_token', res.data.token);
      localStorage.setItem('gov_user_data', JSON.stringify(res.data.user));
      return { success: true, user: res.data.user };
    }
    return { success: false, message: res.data.message };
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data.success && res.data.user) {
        setUser(res.data.user);
        localStorage.setItem('gov_user_data', JSON.stringify(res.data.user));
        return res.data.user;
      }
    } catch {
      // ignore silent refresh failure
    }
    return null;
  };

  const register = async (userData) => {
    const res = await api.post('/auth/register', userData);
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('gov_auth_token', res.data.token);
      localStorage.setItem('gov_user_data', JSON.stringify(res.data.user));
      return { success: true };
    }
    return { success: false, message: res.data.message };
  };

  const updateProfile = async (updates) => {
    const res = await api.put('/profile', updates);
    if (res.data.success) {
      setUser(res.data.profile);
      localStorage.setItem('gov_user_data', JSON.stringify(res.data.profile));
      return { success: true, profile: res.data.profile };
    }
    return { success: false, message: res.data.message };
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('gov_auth_token');
    localStorage.removeItem('gov_user_data');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        updateProfile,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
