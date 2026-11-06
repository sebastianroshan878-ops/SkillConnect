import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Search,
  Grid,
  CalendarCheck,
  MessageSquare,
  Bell,
  Heart,
  Star,
  AlertCircle,
  User,
  Settings,
  LogOut,
  Briefcase,
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  DollarSign,
  ShieldCheck,
  Users,
  CreditCard,
  History,
  FileText,
  Sliders,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';
import StatusBadge from './StatusBadge';

const Sidebar = ({ role = 'customer' }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Nav configurations based on exact requirements
  const customerNav = [
    { label: 'Overview', to: '/customer/dashboard', icon: LayoutDashboard },
    { label: 'Find Services', to: '/customer/services', icon: Search },
    { label: 'Categories', to: '/customer/categories', icon: Grid },
    { label: 'My Bookings', to: '/customer/bookings', icon: CalendarCheck },
    { label: 'Messages', to: '/customer/messages', icon: MessageSquare },
    { label: 'Notifications', to: '/customer/notifications', icon: Bell },
    { label: 'Favorites', to: '/customer/favorites', icon: Heart },
    { label: 'Reviews', to: '/customer/reviews', icon: Star },
    { label: 'Complaints', to: '/customer/complaints', icon: AlertCircle },
    { label: 'My Profile', to: '/customer/profile', icon: User },
    { label: 'Settings', to: '/customer/settings', icon: Settings }
  ];

  const providerNav = [
    { label: 'Overview', to: '/provider/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', to: '/provider/profile', icon: User },
    { label: 'My Services', to: '/provider/services', icon: Briefcase },
    { label: 'Categories', to: '/provider/categories', icon: Grid },
    { label: 'Portfolio', to: '/provider/portfolio', icon: ImageIcon },
    { label: 'Booking Requests', to: '/provider/bookings', icon: CalendarCheck },
    { label: 'Active Jobs', to: '/provider/active-jobs', icon: Clock },
    { label: 'Completed Jobs', to: '/provider/completed-jobs', icon: CheckCircle2 },
    { label: 'Messages', to: '/provider/messages', icon: MessageSquare },
    { label: 'Notifications', to: '/provider/notifications', icon: Bell },
    { label: 'Availability', to: '/provider/availability', icon: Sliders },
    { label: 'Earnings', to: '/provider/earnings', icon: DollarSign },
    { label: 'Reviews', to: '/provider/reviews', icon: Star },
    { label: 'Verification Status', to: '/provider/verification-status', icon: ShieldCheck },
    { label: 'Settings', to: '/provider/settings', icon: Settings }
  ];

  const adminNav = [
    { label: 'Dashboard Overview', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'User Management', to: '/admin/users', icon: Users },
    { label: 'Customer Management', to: '/admin/customers', icon: User },
    { label: 'Service Provider Management', to: '/admin/providers', icon: Briefcase },
    { label: 'Provider Verification', to: '/admin/verifications', icon: ShieldCheck },
    { label: 'Service Category Management', to: '/admin/categories', icon: Grid },
    { label: 'Service Management', to: '/admin/services', icon: Briefcase },
    { label: 'Booking Management', to: '/admin/bookings', icon: CalendarCheck },
    { label: 'Payment Management', to: '/admin/payments', icon: CreditCard },
    { label: 'Transaction History', to: '/admin/transactions', icon: History },
    { label: 'Reviews and Ratings', to: '/admin/reviews', icon: Star },
    { label: 'Complaint Management', to: '/admin/complaints', icon: AlertCircle },
    { label: 'Reports and Analytics', to: '/admin/reports', icon: FileText },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell },
    { label: 'Message Monitoring', to: '/admin/messages', icon: MessageSquare },
    { label: 'Platform Settings', to: '/admin/settings', icon: Settings },
    { label: 'Admin Profile', to: '/admin/profile', icon: User },
    { label: 'Security & Activity Logs', to: '/admin/logs', icon: ShieldAlert }
  ];

  let currentNav = customerNav;
  let themeStyles = {
    bg: 'bg-white',
    border: 'border-slate-200',
    activeLink: 'bg-brand-50 text-brand-700 font-bold border-r-4 border-brand-600',
    inactiveLink: 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
    headerText: 'SkillConnect Customer'
  };

  if (role === 'provider') {
    currentNav = providerNav;
    themeStyles = {
      bg: 'bg-slate-900',
      border: 'border-slate-800',
      activeLink: 'bg-emerald-500/10 text-emerald-400 font-bold border-r-4 border-emerald-500',
      inactiveLink: 'text-slate-400 hover:bg-slate-800 hover:text-slate-100',
      headerText: 'Provider Portal'
    };
  } else if (role === 'admin') {
    currentNav = adminNav;
    themeStyles = {
      bg: 'bg-slate-950',
      border: 'border-slate-850',
      activeLink: 'bg-indigo-600/20 text-indigo-400 font-bold border-r-4 border-indigo-500',
      inactiveLink: 'text-slate-400 hover:bg-slate-900 hover:text-slate-100',
      headerText: 'Administrator Suite'
    };
  }

  const isDarkMode = role === 'provider' || role === 'admin';

  return (
    <>
      {/* Mobile Menu Toggle Button */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed bottom-6 right-6 z-50 p-3 bg-brand-600 text-white rounded-full shadow-lg"
      >
        {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 flex flex-col ${themeStyles.bg} border-r ${
          themeStyles.border
        } transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200/10">
          {!collapsed && (
            <div className="flex items-center gap-2 overflow-hidden">
              <span className={`text-sm font-extrabold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {themeStyles.headerText}
              </span>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`p-1.5 rounded-lg hidden lg:block ${
              isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* User Mini Profile */}
        <div className={`p-4 border-b border-slate-200/10 ${collapsed ? 'text-center' : ''}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt={user?.name} className="w-full h-full rounded-xl object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase() || 'U'
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className={`text-xs font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {user?.name}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <StatusBadge status={user?.role} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {currentNav.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + '/');

            return (
              <NavLink
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition duration-150 ${
                  isActive ? themeStyles.activeLink : themeStyles.inactiveLink
                } ${collapsed ? 'justify-center' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>

        {/* Logout Button */}
        <div className="p-3 border-t border-slate-200/10">
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
