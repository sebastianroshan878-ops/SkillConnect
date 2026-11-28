import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import {
  Lock,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Phone,
  Shield,
  Eye,
  EyeOff,
  Bell
} from 'lucide-react';

const ProviderSettings = () => {
  const { token } = useAuth();

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState({ success: '', error: '' });

  // Privacy & Phone Visibility State
  const [showPhoneToClients, setShowPhoneToClients] = useState(true);
  const [loadingPrivacy, setLoadingPrivacy] = useState(true);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState('');

  useEffect(() => {
    fetch('/api/provider/profile', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.profile) {
          const pref = data.profile.privacySettings?.showPhoneToClients ?? data.profile.showPhoneToClients ?? true;
          setShowPhoneToClients(pref);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoadingPrivacy(false));
  }, [token]);

  const handleTogglePrivacy = async (newValue) => {
    setShowPhoneToClients(newValue);
    setSavingPrivacy(true);
    setPrivacyFeedback('');

    try {
      const res = await fetch('/api/provider/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ showPhoneToClients: newValue })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update privacy settings');

      setPrivacyFeedback(
        newValue
          ? 'Phone number is now visible to verified clients with a direct Call button.'
          : 'Phone number is hidden. Clients can only contact you via direct in-app messaging.'
      );
      setTimeout(() => setPrivacyFeedback(''), 4000);
    } catch (err) {
      alert(err.message);
      setShowPhoneToClients(!newValue);
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordFeedback({ success: '', error: '' });

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ error: 'New passwords do not match.', success: '' });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordFeedback({ error: 'New password must be at least 6 characters.', success: '' });
      return;
    }

    setLoadingPassword(true);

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

      setPasswordFeedback({ success: 'Provider password updated successfully!', error: '' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordFeedback({ error: err.message, success: '' });
    } finally {
      setLoadingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Header */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <span>Workspace</span>
            <span>/</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">Security & Privacy</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Provider Privacy & Settings
          </h1>
        </div>

        <div className="max-w-2xl px-6 sm:px-8 pt-6 space-y-6">
          {/* Privacy & Phone Visibility Section */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-6 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Client Contact & Phone Privacy
                </h3>
                <p className="text-slate-400 text-xs">
                  Choose whether local customers can call you directly or communicate only via in-app chat
                </p>
              </div>
            </div>

            {privacyFeedback && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{privacyFeedback}</span>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/60 dark:border-[#1F2E45] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {showPhoneToClients ? (
                  <Eye className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <EyeOff className="w-5 h-5 text-slate-400 shrink-0" />
                )}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    Display Phone Number to Clients
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {showPhoneToClients
                      ? 'Customers see a "Call Provider" button on your profile and search cards.'
                      : 'Phone number is hidden. Customers must use in-app direct messaging.'}
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  disabled={loadingPrivacy || savingPrivacy}
                  checked={showPhoneToClients}
                  onChange={(e) => handleTogglePrivacy(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          </div>

          {/* Change Password */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-6 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Lock className="w-4 h-4 text-indigo-600" />
              Update Provider Account Password
            </h3>

            {passwordFeedback.success && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{passwordFeedback.success}</span>
              </div>
            )}
            {passwordFeedback.error && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{passwordFeedback.error}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type new password"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={loadingPassword}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow transition flex items-center gap-1.5 active:scale-95"
                >
                  {loadingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProviderSettings;
