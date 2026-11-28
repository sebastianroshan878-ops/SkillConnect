import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import {
  Lock,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Shield,
  Download,
  Trash2,
  MapPin,
  EyeOff
} from 'lucide-react';

const CustomerSettings = () => {
  const { token, logout } = useAuth();

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ success: '', error: '' });

  // Privacy Settings state
  const [privacySettings, setPrivacySettings] = useState({
    hideExactAddress: true,
    showPhoneToClients: false,
    showEmailToClients: false,
    allowLocationDiscovery: true
  });
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState({ success: '', error: '' });

  // Account Deletion state
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    fetch('/api/auth/privacy-settings', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.privacySettings) {
          setPrivacySettings(data.privacySettings);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setFeedback({ success: '', error: '' });

    if (newPassword !== confirmPassword) {
      setFeedback({ error: 'New passwords do not match.', success: '' });
      return;
    }

    if (newPassword.length < 6) {
      setFeedback({ error: 'New password must be at least 6 characters.', success: '' });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update password');

      setFeedback({ success: 'Password changed successfully!', error: '' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    } finally {
      setLoading(false);
    }
  };

  const handlePrivacySave = async (e) => {
    e.preventDefault();
    setSavingPrivacy(true);
    setPrivacyFeedback({ success: '', error: '' });

    try {
      const res = await fetch('/api/auth/privacy-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(privacySettings)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update privacy settings');
      setPrivacyFeedback({ success: 'Privacy controls updated successfully.', error: '' });
    } catch (err) {
      setPrivacyFeedback({ error: err.message, success: '' });
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleExportData = async () => {
    try {
      const res = await fetch('/api/auth/export-data', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SkillConnect_Data_Export.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Error exporting data: ' + err.message);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      setDeleteError('Please enter your password to confirm account deactivation.');
      return;
    }
    if (!window.confirm('Are you sure you want to deactivate your account? All active sessions will be terminated.')) {
      return;
    }

    setDeletingAccount(true);
    setDeleteError('');

    try {
      const res = await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ password: deletePassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to deactivate account');

      alert(data.message);
      logout();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#0B0B0C] flex transition-colors duration-200">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-neutral-800 px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Security & Privacy Settings</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            Customize display mode, data privacy permissions, and authentication credentials
          </p>
        </div>

        <div className="max-w-3xl px-6 sm:px-8 pt-8 space-y-6">
          {/* Data Privacy Controls */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-neutral-800 shadow-apple-sm">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-emerald-600" />
              Data Privacy & Address Masking Controls
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-6">
              Configure how your location and contact information are shared across the marketplace.
            </p>

            {privacyFeedback.success && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{privacyFeedback.success}</span>
              </div>
            )}

            <form onSubmit={handlePrivacySave} className="space-y-4">
              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-800/60 border border-slate-200/60 dark:border-neutral-800 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">
                    Mask Exact Residential Street Address
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Only display your locality/city (e.g. Ulikkal, Kannur) and distance publicly. Full address is shared only on confirmed booking.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={privacySettings.hideExactAddress}
                  onChange={(e) =>
                    setPrivacySettings({ ...privacySettings, hideExactAddress: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-[#0071E3] focus:ring-0"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-800/60 border border-slate-200/60 dark:border-neutral-800 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">
                    Show Direct Phone Only for Confirmed Bookings
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Never reveal phone number on public marketplace listings.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={!privacySettings.showPhoneToClients}
                  onChange={(e) =>
                    setPrivacySettings({ ...privacySettings, showPhoneToClients: !e.target.checked })
                  }
                  className="w-4 h-4 rounded text-[#0071E3] focus:ring-0"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-800/60 border border-slate-200/60 dark:border-neutral-800 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">
                    Enable Location-Based Discovery (Near Me)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Allow calculating proximity to nearby verified trade specialists.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={privacySettings.allowLocationDiscovery}
                  onChange={(e) =>
                    setPrivacySettings({ ...privacySettings, allowLocationDiscovery: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-[#0071E3] focus:ring-0"
                />
              </label>

              <div className="pt-2 flex justify-between items-center">
                <button
                  type="button"
                  onClick={handleExportData}
                  className="px-4 py-2 rounded-2xl border border-slate-200 dark:border-neutral-700 text-xs font-bold text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Export My Data (JSON)
                </button>

                <button
                  type="submit"
                  disabled={savingPrivacy}
                  className="px-5 py-2 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5"
                >
                  {savingPrivacy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save Privacy Preferences'}
                </button>
              </div>
            </form>
          </div>

          {/* Change Password Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-neutral-800 shadow-apple-sm">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
              <Lock className="w-5 h-5 text-[#0071E3]" />
              Password & Authentication
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-6">
              Ensure your account is using a strong password hashed with bcrypt encryption.
            </p>

            {feedback.error && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{feedback.error}</span>
              </div>
            )}

            {feedback.success && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{feedback.success}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3]/20 focus:border-[#0071E3]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3]/20 focus:border-[#0071E3]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type new password"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3]/20 focus:border-[#0071E3]"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-2xl text-xs font-semibold shadow-apple-sm transition flex items-center gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Password'}
                </button>
              </div>
            </form>
          </div>

          {/* Account Deletion / Deactivation Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 border border-rose-200 dark:border-rose-950 shadow-apple-sm">
            <h3 className="text-base font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2 mb-2">
              <Trash2 className="w-5 h-5" />
              Account Deactivation & Erasure Request
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-4">
              Deactivating your account will invalidate all active sessions immediately and schedule your personal records for permanent removal in compliance with data retention laws.
            </p>

            {deleteError && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{deleteError}</span>
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-3">
              <input
                type="password"
                required
                placeholder="Confirm your password to deactivate"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full px-4 py-2 rounded-2xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-slate-900 dark:text-white"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={deletingAccount}
                  className="px-5 py-2 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow transition"
                >
                  {deletingAccount ? 'Processing...' : 'Deactivate My Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomerSettings;
