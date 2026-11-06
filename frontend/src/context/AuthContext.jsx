import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('skillconnect_token') || null);
  const [loading, setLoading] = useState(true);

  // Authenticate user with token from DB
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
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to load user session:', err);
      localStorage.removeItem('skillconnect_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser(token);
  }, [token]);

  // Unified login for Customer & Service Provider
  const login = async (email, password, expectedRole) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, expectedRole })
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Login failed');
    }

    localStorage.setItem('skillconnect_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  // Dedicated Administrator Login
  const adminLogin = async (email, password) => {
    const res = await fetch('/api/auth/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Administrator authentication failed');
    }

    localStorage.setItem('skillconnect_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  // Customer Registration
  const registerCustomer = async (formData) => {
    const res = await fetch('/api/auth/register/customer', {
      method: 'POST',
      body: formData // multipart or json
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Registration failed');
    }

    localStorage.setItem('skillconnect_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  // Provider Registration
  const registerProvider = async (formData) => {
    const res = await fetch('/api/auth/register/provider', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Registration failed');
    }

    localStorage.setItem('skillconnect_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('skillconnect_token');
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
