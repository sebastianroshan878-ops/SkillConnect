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
    { label: 'Documents & Resume', to: '/provider/documents', icon: FileText },
    { label: 'Settings', to: '/provider/settings', icon: Settings }
  ];

  const adminSections = [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard }
      ]
    },
    {
      title: 'Members & KYC',
      items: [
        { label: 'Users (All)', to: '/admin/users', icon: Users },
        { label: 'Customers', to: '/admin/customers', icon: User },
        { label: 'Service Providers', to: '/admin/providers', icon: Briefcase },
        { label: 'KYC Verifications', to: '/admin/verifications', icon: ShieldCheck }
      ]
    },
    {
      title: 'Marketplace Operations',
      items: [
        { label: 'Bookings & Orders', to: '/admin/bookings', icon: CalendarCheck },
        { label: 'Categories & Skills', to: '/admin/categories', icon: Grid },
        { label: 'Service Catalog', to: '/admin/services', icon: Briefcase },
        { label: 'Reviews & Ratings', to: '/admin/reviews', icon: Star },
        { label: 'Complaints & Tickets', to: '/admin/complaints', icon: AlertCircle }
      ]
    },
    {
      title: 'Finance & Commissions',
      items: [
        { label: 'Payments & Settlements', to: '/admin/payments', icon: CreditCard },
        { label: 'Transaction Ledger', to: '/admin/transactions', icon: History },
        { label: 'Reports & Analytics', to: '/admin/reports', icon: FileText }
      ]
    },
    {
      title: 'Governance',
      items: [
        { label: 'Platform Settings', to: '/admin/settings', icon: Settings },
        { label: 'Security & Logs', to: '/admin/logs', icon: ShieldAlert },
        { label: 'Admin Profile', to: '/admin/profile', icon: User }
      ]
    }
  ];

  let currentNav = customerNav;
  let portalTitle = 'Customer Portal';
  if (role === 'provider') {
    currentNav = providerNav;
    portalTitle = 'Provider Console';
  } else if (role === 'admin') {
    portalTitle = 'SkillConnect Admin';
  }

  return (
    <>
      {/* Mobile Floating Toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed bottom-6 right-6 z-50 p-3 bg-[#0071E3] text-white rounded-full shadow-apple-lg hover:scale-105 active:scale-95 transition-all"
        aria-label="Toggle Navigation Drawer"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Apple-styled Sidebar */}
      <aside
        className={`fixed lg:top-[72px] top-0 bottom-0 left-0 z-40 lg:z-30 flex flex-col bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur-2xl border-r border-slate-200/80 dark:border-[#1F2E45]/80 transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Header / Portal Badge */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-[#1F2E45]/80">
          {!collapsed && (
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {portalTitle}
              </span>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-full hidden lg:block text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151F32] transition"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* User Badge Section */}
        <div className={`p-4 border-b border-slate-100 dark:border-[#1F2E45]/80 ${collapsed ? 'text-center' : ''}`}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white flex items-center justify-center font-bold text-sm flex-shrink-0 overflow-hidden shadow-apple-sm">
              {user?.avatar ? (
                <img src={user.avatar} alt={user?.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase() || 'U'
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <StatusBadge status={user?.role} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {role === 'admin' ? (
            adminSections.map((sec) => (
              <div key={sec.title} className="mb-3">
                {!collapsed && (
                  <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {sec.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + '/');

                    return (
                      <NavLink
                        key={item.label}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white font-semibold shadow-md shadow-indigo-500/25'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#151F32] hover:text-slate-900 dark:hover:text-white'
                        } ${collapsed ? 'justify-center' : ''}`}
                        title={collapsed ? item.label : undefined}
                      >
                        <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-white' : ''}`} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            currentNav.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + '/');

              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-50/80 dark:bg-blue-950/60 text-[#0071E3] dark:text-[#2997FF] shadow-apple-sm font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#151F32] hover:text-slate-900 dark:hover:text-white'
                  } ${collapsed ? 'justify-center' : ''}`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-[#0071E3] dark:text-[#2997FF]' : ''}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })
          )}
        </div>

        {/* Bottom Logout Control */}
        <div className="p-3 border-t border-slate-100 dark:border-[#1F2E45]/80">
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Backdrop for Mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
