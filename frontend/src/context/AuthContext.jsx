import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    return localStorage.getItem('skillconnect_token') || sessionStorage.getItem('skillconnect_token') || null;
  });
  const [loading, setLoading] = useState(true);

  // Authenticate user with token
  const loadUser = async (authToken) => {
    if (!authToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });
      const data = await res.json();

      if (data.success && data.user) {
        setUser(data.user);
      } else {
        // Token invalid or expired
        localStorage.removeItem('skillconnect_token');
        sessionStorage.removeItem('skillconnect_token');
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to load user session:', err);
      localStorage.removeItem('skillconnect_token');
      sessionStorage.removeItem('skillconnect_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser(token);
  }, [token]);

  const parseJsonResponse = async (res, fallbackMessage) => {
    const rawText = await res.text();
    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch (_) {
      throw new Error(
        res.status >= 500
          ? `Server error (${res.status}). Check Vercel backend logs & MongoDB Atlas Network Access (0.0.0.0/0).`
          : fallbackMessage
      );
    }
    if (!res.ok || !data.success) {
      throw new Error(data.message || fallbackMessage);
    }
    return data;
  };

  // Unified login for Customer & Service Provider (Email OR Username)
  const login = async (identifier, password, expectedRole = null, rememberMe = true) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password, expectedRole })
    });
    const data = await parseJsonResponse(res, 'Login failed. Please check your credentials.');

    if (rememberMe) {
      localStorage.setItem('skillconnect_token', data.token);
      sessionStorage.removeItem('skillconnect_token');
    } else {
      sessionStorage.setItem('skillconnect_token', data.token);
      localStorage.removeItem('skillconnect_token');
    }

    setToken(data.token);
    setUser(data.user);
    return data;
  };

  // Dedicated Administrator Login (Email OR Username)
  const adminLogin = async (identifier, password, rememberMe = true) => {
    const res = await fetch('/api/auth/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password })
    });
    const data = await parseJsonResponse(res, 'Administrator authentication failed.');

    if (rememberMe) {
      localStorage.setItem('skillconnect_token', data.token);
      sessionStorage.removeItem('skillconnect_token');
    } else {
      sessionStorage.setItem('skillconnect_token', data.token);
      localStorage.removeItem('skillconnect_token');
    }

    setToken(data.token);
    setUser(data.user);
    return data;
  };

  // Google OAuth Login / Registration
  const googleAuth = async ({ credential, role = 'customer', profileData = null }) => {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential, role, profileData })
    });
    const data = await parseJsonResponse(res, 'Google authentication failed.');

    localStorage.setItem('skillconnect_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  // Customer Registration
  const registerCustomer = async (formData) => {
    const isFormData = formData instanceof FormData;
    const res = await fetch('/api/auth/register/customer', {
      method: 'POST',
      headers: isFormData ? {} : { 'Content-Type': 'application/json' },
      body: isFormData ? formData : JSON.stringify(formData)
    });
    const data = await parseJsonResponse(res, 'Customer registration failed.');

    localStorage.setItem('skillconnect_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  // Provider Registration
  const registerProvider = async (formData) => {
    const isFormData = formData instanceof FormData;
    const res = await fetch('/api/auth/register/provider', {
      method: 'POST',
      headers: isFormData ? {} : { 'Content-Type': 'application/json' },
      body: isFormData ? formData : JSON.stringify(formData)
    });
    const data = await parseJsonResponse(res, 'Service provider registration failed.');

    localStorage.setItem('skillconnect_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('skillconnect_token');
    sessionStorage.removeItem('skillconnect_token');
    setToken(null);
    setUser(null);
  };

  // Refresh user data (e.g. after profile update)
  const refreshUser = () => {
    return loadUser(token);
  };

  const value = {
    user,
    token,
    loading,
    login,
    adminLogin,
    googleAuth,
    registerCustomer,
    registerProvider,
    logout,
    refreshUser,
    isAuthenticated: !!user,
    isCustomer: user?.role === 'customer',
    isProvider: user?.role === 'provider',
    isAdmin: user?.role === 'admin',
    isVerifiedProvider: user?.role === 'provider' && user?.providerProfile?.verificationStatus === 'verified'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
