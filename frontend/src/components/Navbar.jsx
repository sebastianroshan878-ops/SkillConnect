import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  Search,
  Briefcase,
  Bell,
  ChevronDown,
  LogOut,
  User,
  Settings,
  ShieldCheck,
  LayoutDashboard,
  Menu,
  X,
  ArrowRight
} from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';

const Navbar = () => {
  const { user, token, logout, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  // Fetch real notifications for signed-in user
  useEffect(() => {
    if (!isAuthenticated || !token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    const loadNotifications = () => {
      if (document.visibilityState !== 'visible') return;
      fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setNotifications(data.notifications || []);
            setUnreadCount(data.unreadCount || 0);
          }
        })
        .catch(() => {});
    };
    loadNotifications();
    const timer = setInterval(loadNotifications, 15000);
    return () => clearInterval(timer);
  }, [isAuthenticated, token]);

  const handleMarkAllRead = async () => {
    if (!token) return;
    try {
      await fetch('/api/notifications/read', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, read: true })));
    } catch (_) {}
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDashboardLink = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin/dashboard';
    if (user.role === 'provider') return '/provider/dashboard';
    return '/customer/dashboard';
  };

  const getProfileLink = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin/profile';
    if (user.role === 'provider') return '/provider/profile';
    return '/customer/profile';
  };

  const getSettingsLink = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin/settings';
    if (user.role === 'provider') return '/provider/settings';
    return '/customer/settings';
  };

  const isHome = location.pathname === '/';
  const isFindServices = location.pathname.startsWith('/customer/services');
  const isJoinProvider = location.pathname === '/select-role' || location.pathname.startsWith('/register/provider');

  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full h-[72px] bg-[#0B0B0F]/95 backdrop-blur-md border-b border-purple-500/20 shadow-lg shadow-black/40 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex items-center justify-between h-full">
          {/* Logo Section */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-[0_0_20px_rgba(147,51,234,0.45)] group-hover:scale-105 transition-transform">
              <span className="font-extrabold text-xl tracking-tighter">S</span>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-white leading-tight">
                Skill<span className="text-purple-400">Connect</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium tracking-tight hidden sm:inline-block">
                Find Skills. Connect Locally.
              </span>
            </div>
          </Link>

          {/* Center Navigation Pill Container */}
          <nav className="hidden md:flex items-center bg-[#13121F]/90 border border-purple-500/20 rounded-full px-2 py-1 shadow-apple-sm">
            <Link
              to="/"
              className={`flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-full transition-all ${
                isHome
                  ? 'bg-purple-600/25 text-purple-300 border border-purple-500/35 shadow-[0_0_15px_rgba(147,51,234,0.3)]'
                  : 'text-slate-300 hover:text-white hover:bg-purple-950/30'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{t('navHome')}</span>
            </Link>

            <Link
              to="/customer/services"
              className={`flex items-center gap-2 px-4 py-1.5 text-xs font-medium rounded-full transition-all ${
                isFindServices
                  ? 'bg-purple-600/25 text-purple-300 border border-purple-500/35 shadow-[0_0_15px_rgba(147,51,234,0.3)] font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-purple-950/30'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>{t('navFindServices')}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </Link>

            <Link
              to="/select-role"
              className={`flex items-center gap-2 px-4 py-1.5 text-xs font-medium rounded-full transition-all ${
                isJoinProvider
                  ? 'bg-purple-600/25 text-purple-300 border border-purple-500/35 shadow-[0_0_15px_rgba(147,51,234,0.3)] font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-purple-950/30'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>{t('navJoinProvider')}</span>
            </Link>
          </nav>

          {/* Right Action Bar */}
          <div className="hidden md:flex items-center gap-3" ref={dropdownRef}>
            {/* Language Switcher (EN, ML, HI) */}
            <LanguageSwitcher />

            {/* Notification Bell */}
            {isAuthenticated && (
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="w-9 h-9 rounded-full bg-[#13121F] text-slate-200 hover:bg-[#1A1829] border border-purple-500/20 flex items-center justify-center relative shadow-apple-sm transition hover:border-purple-500/40"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4 text-slate-300" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-purple-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0B0B0F] shadow-[0_0_8px_rgba(168,85,247,0.7)]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#12111D] shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-purple-500/20 py-2.5 z-50 animate-in fade-in zoom-in-95">
                    <div className="px-4 py-2 border-b border-purple-500/10 flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[10px] text-purple-400 hover:text-purple-300 font-medium"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="p-3 text-xs space-y-2 max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="text-[11px] text-slate-400 text-center py-4">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <Link
                            key={n._id}
                            to={n.link || getDashboardLink()}
                            onClick={() => setNotificationsOpen(false)}
                            className={`block p-2.5 rounded-xl border transition ${
                              n.isRead || n.read
                                ? 'bg-[#161524]/60 border-purple-500/10 opacity-75'
                                : 'bg-[#161524] border-purple-500/30'
                            }`}
                          >
                            <p className="font-semibold text-slate-200">{n.title}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Avatar / Profile or Auth Buttons */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center gap-2 p-1 pl-2 rounded-full hover:bg-[#1A1829] transition border border-purple-500/20"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs overflow-hidden shadow-apple-sm ring-2 ring-purple-500/50">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      user.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 mr-1" />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#12111D] shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-purple-500/20 py-1.5 z-50 animate-in fade-in zoom-in-95">
                    <div className="px-4 py-2.5 border-b border-purple-500/10">
                      <p className="text-[11px] text-slate-400 font-medium">Signed in as</p>
                      <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                      <p className="text-[10px] text-purple-400 capitalize">{user.role}</p>
                    </div>

                    <Link
                      to={getDashboardLink()}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-300 hover:bg-[#1A1829] hover:text-white font-medium transition"
                    >
                      <LayoutDashboard className="w-4 h-4 text-purple-400" />
                      {t('navDashboard')}
                    </Link>

                    <Link
                      to={getProfileLink()}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-300 hover:bg-[#1A1829] hover:text-white font-medium transition"
                    >
                      <User className="w-4 h-4 text-slate-400" />
                      {t('navMyProfile')}
                    </Link>

                    <Link
                      to={getSettingsLink()}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-300 hover:bg-[#1A1829] hover:text-white font-medium transition"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      {t('navSettings')}
                    </Link>

                    {user.role === 'admin' && (
                      <Link
                        to="/admin/settings"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-300 hover:bg-[#1A1829] hover:text-white font-medium transition"
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        Admin Controls
                      </Link>
                    )}

                    <div className="border-t border-purple-500/10 my-1"></div>

                    <button
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-400 hover:bg-rose-950/30 font-medium text-left transition"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('navSignOut')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="w-8 h-8 rounded-full overflow-hidden shadow-apple-sm ring-1 ring-purple-500/30 hover:opacity-90 transition block"
                title="Account Login"
              >
                <img
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80"
                  alt="SkillConnect Member"
                  className="w-full h-full object-cover"
                />
              </Link>
            )}

            {/* Prominent Primary CTA: Dashboard / Get Started -> */}
            <Link
              to={isAuthenticated ? getDashboardLink() : '/select-role'}
              className="btn-purple-glow text-white text-xs font-semibold px-4.5 py-2 rounded-full active:scale-95 transition-all flex items-center gap-1.5"
            >
              <span>{isAuthenticated ? t('navDashboard') : t('navGetStarted')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile Menu */}
          <div className="flex md:hidden items-center gap-2">
            <LanguageSwitcher />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-full text-slate-300 hover:bg-[#161524] transition border border-purple-500/20"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-purple-500/20 bg-[#0B0B0F]/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 text-sm font-medium text-slate-200 py-2 hover:text-purple-300"
          >
            <Home className="w-4 h-4 text-purple-400" />
            Home
          </Link>
          <Link
            to="/customer/services"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 text-sm font-medium text-slate-200 py-2 hover:text-purple-300"
          >
            <Search className="w-4 h-4 text-purple-400" />
            Find Services
          </Link>
          <Link
            to="/select-role"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 text-sm font-medium text-slate-200 py-2 hover:text-purple-300"
          >
            <Briefcase className="w-4 h-4 text-purple-400" />
            Join as Provider
          </Link>

          <div className="pt-3 border-t border-purple-500/15">
            {isAuthenticated ? (
              <div className="space-y-2">
                <Link
                  to={getDashboardLink()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center py-2.5 btn-purple-glow text-white font-medium rounded-full text-sm"
                >
                  Go to Dashboard
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full text-center py-2 text-rose-400 font-medium text-sm"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center py-2 border border-purple-500/30 text-slate-200 font-medium rounded-full text-sm hover:bg-[#161524]"
                >
                  Log In
                </Link>
                <Link
                  to="/select-role"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center py-2.5 btn-purple-glow text-white font-medium rounded-full text-sm"
                >
                  Get Started
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center py-1.5 text-xs text-slate-400 hover:text-slate-300 font-medium"
                >
                  Administrator Portal
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
