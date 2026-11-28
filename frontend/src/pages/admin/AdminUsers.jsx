import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import {
  Users,
  Search,
  Filter,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Edit2,
  Loader2,
  Lock,
  Unlock,
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  Plus,
  Eye,
  SlidersHorizontal,
  X
} from 'lucide-react';

const AdminUsers = () => {
  const { token, user: currentAdmin } = useAuth();
  const location = useLocation();

  const isCustomerPath = location.pathname.includes('/customers');
  const [roleFilter, setRoleFilter] = useState(isCustomerPath ? 'customer' : 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // View / Inspect User Drawer
  const [inspectUser, setInspectUser] = useState(null);

  // Edit User Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editStatus, setEditStatus] = useState('active');
  const [updating, setUpdating] = useState(false);

  // Quick Action Feedback
  const [actionFeedback, setActionFeedback] = useState('');

  const fetchUsers = () => {
    setLoading(true);
    let url = `/api/admin/users?`;
    if (roleFilter !== 'all') url += `role=${roleFilter}&`;
    if (statusFilter !== 'all') url += `status=${statusFilter}&`;
    if (search) url += `search=${encodeURIComponent(search)}&`;

    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setUsers(data.users || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
    setCurrentPage(1);
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleToggleStatus = async (userToUpdate, targetStatus) => {
    const actionLabel = targetStatus === 'suspended' ? 'suspend' : 'activate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${userToUpdate.name}'s account?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${userToUpdate._id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: targetStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update user status');

      setActionFeedback(`User ${userToUpdate.name} successfully set to ${targetStatus}`);
      setTimeout(() => setActionFeedback(''), 4000);
      fetchUsers();
      if (inspectUser && inspectUser._id === userToUpdate._id) {
        setInspectUser({ ...inspectUser, status: targetStatus });
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const openEditModal = (u) => {
    setSelectedUser(u);
    setEditName(u.name);
    setEditPhone(u.phone || '');
    setEditStatus(u.status);
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);

    try {
      const res = await fetch(`/api/admin/users/${selectedUser._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editName,
          phone: editPhone,
          status: editStatus
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update user profile');

      setEditModalOpen(false);
      setActionFeedback(`User ${editName} updated successfully`);
      setTimeout(() => setActionFeedback(''), 4000);
      fetchUsers();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  // KPI Calculations
  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'active').length;
    const banned = users.filter((u) => u.status === 'suspended').length;
    const verified = users.filter((u) => u.isVerified || u.verificationStatus === 'verified').length;
    const unverified = total - verified;
    const emailVerified = users.filter((u) => u.isEmailVerified).length;
    const emailUnverified = total - emailVerified;
    const totalBookings = users.reduce((acc, u) => acc + (u.totalBookings || 0), 0);
    const totalPayments = users.reduce((acc, u) => acc + (u.totalPayments || 0), 0);

    return { total, active, banned, verified, unverified, emailVerified, emailUnverified, totalBookings, totalPayments };
  }, [users]);

  // Paginated Rows
  const totalPages = Math.ceil(users.length / itemsPerPage) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return users.slice(start, start + itemsPerPage);
  }, [users, currentPage]);

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Devze Mart Top Bar & Breadcrumbs */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-400 mb-1">
                <span>Members</span>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {isCustomerPath ? 'Customers' : 'Users'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {isCustomerPath ? 'Customer Accounts' : 'User Management'}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {actionFeedback && (
                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold animate-pulse">
                  {actionFeedback}
                </div>
              )}
              <button
                type="button"
                onClick={() => alert('New customers register directly through /register/customer or via the provider portal.')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 flex items-center gap-1.5 transition active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Member</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-6 space-y-6">
          {/* Devze Mart 6 KPI Gradient Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {/* Card 1: Active Users */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-indigo-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-blue-400 to-indigo-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Active Users</span>
                <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <UserCheck className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.active}</p>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">● Ready to book</p>
            </div>

            {/* Card 2: Banned / Suspended */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-amber-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 to-rose-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Banned / Inactive</span>
                <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <UserX className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.banned}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Restricted access</p>
            </div>

            {/* Card 3: KYC Verified */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-emerald-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 to-teal-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">KYC Verified</span>
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.verified}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Identity confirmed</p>
            </div>

            {/* Card 4: KYC Unverified */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-pink-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-purple-400 to-pink-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Unverified</span>
                <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <AlertCircle className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.unverified}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Basic profiles</p>
            </div>

            {/* Card 5: Email Verified */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-emerald-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 to-teal-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Email Verified</span>
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.emailVerified}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Confirmed emails</p>
            </div>

            {/* Card 6: Email Unverified */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-rose-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-rose-400 to-amber-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Email Unverified</span>
                <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <Mail className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.emailUnverified}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Pending confirmation</p>
            </div>
          </div>

          {/* Devze Mart Search & Filter Bar */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="w-full sm:w-80 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />
            </form>

            <div className="w-full sm:w-auto flex items-center gap-2.5 justify-end">
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-[#1F2E45]">
                {users.length} {isCustomerPath ? 'Customers' : 'Members'}
              </span>

              {!isCustomerPath && (
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  <option value="all">All Roles</option>
                  <option value="customer">Customers</option>
                  <option value="provider">Service Providers</option>
                  <option value="admin">Administrators</option>
                </select>
              )}

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="suspended">Suspended Only</option>
              </select>
            </div>
          </div>

          {/* Devze Mart Modern Data Table */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1F2E45] shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
                <p className="text-xs text-slate-400">Loading user registry...</p>
              </div>
            ) : paginatedUsers.length === 0 ? (
              <div className="text-center py-20 px-6">
                <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Members Found</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  No records match your search or filter settings in the real database.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFBFD] dark:bg-[#0E1726] text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200/80 dark:border-[#1F2E45]">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">#</th>
                      <th className="py-3.5 px-4">User Details</th>
                      <th className="py-3.5 px-4">Username</th>
                      <th className="py-3.5 px-4">Role</th>
                      <th className="py-3.5 px-4">Account Status</th>
                      <th className="py-3.5 px-4">KYC Status</th>
                      <th className="py-3.5 px-4">Email Status</th>
                      <th className="py-3.5 px-4">Orders / Spent</th>
                      <th className="py-3.5 px-4">Registered Date</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1F2E45]/80 text-slate-700 dark:text-slate-300">
                    {paginatedUsers.map((u, idx) => {
                      const displayId = u.customerId || `#${u._id.toString().slice(-4).toUpperCase()}`;
                      const isSuspended = u.status === 'suspended';
                      const isVerified = u.isVerified || u.verificationStatus === 'verified';
                      const regDate = u.createdAt
                        ? new Date(u.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })
                        : 'Recent';

                      return (
                        <tr
                          key={u._id}
                          className="hover:bg-slate-50/80 dark:hover:bg-[#15233D]/60 transition cursor-pointer"
                          onClick={() => setInspectUser(u)}
                        >
                          {/* Column 1: ID */}
                          <td className="py-3 px-4 text-center text-slate-400 font-mono text-[11px]">
                            {displayId}
                          </td>

                          {/* Column 2: User Details */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 shadow-sm overflow-hidden">
                                {u.avatar ? (
                                  <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                                ) : (
                                  u.name?.charAt(0).toUpperCase() || 'U'
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white truncate">
                                  {u.name}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                              </div>
                            </div>
                          </td>

                          {/* Column 3: Username */}
                          <td className="py-3 px-4">
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#0B1120] px-2 py-0.5 rounded-md">
                              @{u.username || u.email.split('@')[0]}
                            </span>
                          </td>

                          {/* Column 4: Role */}
                          <td className="py-3 px-4">
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                u.role === 'customer'
                                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/40'
                                  : u.role === 'provider'
                                  ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-900/40'
                                  : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-900/40'
                              }`}
                            >
                              {u.role ? u.role.charAt(0).toUpperCase() + u.role.slice(1) : 'Customer'}
                            </span>
                          </td>

                          {/* Column 5: Account Status */}
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                isSuspended
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40'
                                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/40'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSuspended ? 'bg-rose-500' : 'bg-emerald-500'
                                }`}
                              />
                              {isSuspended ? 'Suspended' : 'Active'}
                            </span>
                          </td>

                          {/* Column 6: KYC Status */}
                          <td className="py-3 px-4">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                isVerified
                                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                                  : 'text-slate-400 bg-slate-100 dark:bg-[#0B1120]'
                              }`}
                            >
                              {isVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </td>

                          {/* Column 7: Email Status */}
                          <td className="py-3 px-4">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                u.isEmailVerified
                                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                                  : 'text-slate-400 bg-slate-100 dark:bg-[#0B1120]'
                              }`}
                            >
                              {u.isEmailVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </td>

                          {/* Column 8: Orders / Spent */}
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {u.totalBookings || 0} orders
                            </div>
                            <div className="text-[10px] text-slate-400">
                              ₹{u.totalPayments || 0} total
                            </div>
                          </td>

                          {/* Column 8: Registered Date */}
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                            {regDate}
                          </td>

                          {/* Column 9: Actions */}
                          <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectUser(u)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-[#0B1120] transition"
                                title="Inspect Account Drawer"
                              >
                                <ArrowRight className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-[#0B1120] transition"
                                title="Edit User"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {isSuspended ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(u, 'active')}
                                  className="p-1.5 rounded-lg text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition"
                                  title="Reactivate Account"
                                >
                                  <Unlock className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(u, 'suspended')}
                                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                                  title="Suspend Account"
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Devze Mart Bottom Pagination Bar */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-200/80 dark:border-[#1F2E45] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#1F2E45] hover:bg-slate-100 dark:hover:bg-[#0B1120] disabled:opacity-40 transition flex items-center gap-1 font-semibold"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>

                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCurrentPage(num)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                        currentPage === num
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                          : 'hover:bg-slate-100 dark:hover:bg-[#0B1120] text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#1F2E45] hover:bg-slate-100 dark:hover:bg-[#0B1120] disabled:opacity-40 transition flex items-center gap-1 font-semibold"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Devze Mart Inspection Slide-Over Drawer */}
        {inspectUser && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-black/40 backdrop-blur-sm transition-opacity">
            <div className="w-full max-w-md bg-white dark:bg-[#111C2E] shadow-2xl h-full flex flex-col p-6 overflow-y-auto border-l border-slate-200 dark:border-[#1F2E45]">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1F2E45]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Account Inspection
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {inspectUser.customerId || `#${inspectUser._id.slice(-4)}`}
                  </span>
                </div>
                <button
                  onClick={() => setInspectUser(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#0B1120] text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* User Avatar & Headline */}
              <div className="pt-6 pb-4 text-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 text-white font-bold text-xl flex items-center justify-center mx-auto mb-3 shadow-md">
                  {inspectUser.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{inspectUser.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">@{inspectUser.username || inspectUser.email.split('@')[0]}</p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                    {inspectUser.role?.toUpperCase()}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      inspectUser.status === 'suspended'
                        ? 'bg-rose-50 text-rose-600'
                        : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    {inspectUser.status?.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Account Details List */}
              <div className="mt-4 space-y-3 bg-slate-50 dark:bg-[#0B1120] p-4 rounded-2xl border border-slate-200/60 dark:border-[#1F2E45] text-xs">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Email Address</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{inspectUser.email}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Phone Number</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {inspectUser.phone || 'Not provided'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Service Address / Locality</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {inspectUser.address?.city || 'Kannur'}, {inspectUser.address?.state || 'Kerala'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Joined SkillConnect</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {new Date(inspectUser.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Marketplace Volume Stats */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/60 dark:border-[#1F2E45]">
                  <span className="text-[10px] text-slate-400 block">Total Orders</span>
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    {inspectUser.totalBookings || 0} Bookings
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/60 dark:border-[#1F2E45]">
                  <span className="text-[10px] text-slate-400 block">Total GMV</span>
                  <span className="text-base font-bold text-indigo-600 dark:text-indigo-400">
                    ₹{inspectUser.totalPayments || 0}
                  </span>
                </div>
              </div>

              {/* Administrative Actions */}
              <div className="mt-auto pt-6 border-t border-slate-100 dark:border-[#1F2E45] space-y-2">
                {inspectUser.status === 'suspended' ? (
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(inspectUser, 'active')}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center justify-center gap-2"
                  >
                    <Unlock className="w-4 h-4" /> Reactivate Account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(inspectUser, 'suspended')}
                    className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" /> Suspend User Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditModal(inspectUser)}
                  className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-[#1F2E45] hover:bg-slate-100 dark:hover:bg-[#0B1120] font-semibold text-xs transition"
                >
                  Edit Profile Information
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit User Modal */}
        <Modal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title="Edit Member Information"
        >
          <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Phone Number</label>
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Account Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
              >
                <option value="active">Active (Normal Permissions)</option>
                <option value="suspended">Suspended (Restricted Access)</option>
              </select>
            </div>

            <div className="pt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1.5"
              >
                {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      </main>
    </div>
  );
};

export default AdminUsers;
