import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  Lock,
  User,
  ArrowLeft,
  Loader2,
  AlertCircle,
  ShieldAlert,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2
} from 'lucide-react';

const AdminLogin = () => {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Mandatory initial password change state
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [adminToken, setAdminToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [changeLoading, setChangeLoading] = useState(false);
  const [changeError, setChangeError] = useState('');
  const [changeSuccess, setChangeSuccess] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await adminLogin(identifier, password, rememberMe);
      const requiresChange = Boolean(result?.mustChangePassword || result?.user?.mustChangePassword);

      if (requiresChange) {
        setAdminToken(result.token);
        setMustChangePassword(true);
      } else {
        navigate('/admin/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Access denied: Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    setChangeError('');

    if (newPassword.length < 8) {
      setChangeError('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setChangeError('New passwords do not match. Please re-enter.');
      return;
    }

    if (newPassword === password) {
      setChangeError('New password must be distinct from the initial password.');
      return;
    }

    setChangeLoading(true);
    try {
      const res = await fetch('/api/auth/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || localStorage.getItem('skillconnect_token') || sessionStorage.getItem('skillconnect_token')}`
        },
        body: JSON.stringify({
          currentPassword: password,
          newPassword,
          confirmPassword
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update administrator password.');
      }

      setChangeSuccess('Password successfully updated! Redirecting to dashboard...');
      setTimeout(() => {
        navigate('/admin/dashboard');
      }, 1200);
    } catch (err) {
      setChangeError(err.message || 'Failed to update password.');
    } finally {
      setChangeLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#0B0F19] via-[#0F172A] to-[#0B0F19] text-white transition-colors duration-200">
      <div className="max-w-md w-full bg-[#111827] rounded-3xl shadow-apple-lg border border-[#1F2E45] p-8 sm:p-10 relative backdrop-blur-xl">
        {/* Navigation Header */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition px-3 py-1 rounded-full hover:bg-[#151F32]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Portal
          </Link>
          <span className="text-[11px] text-blue-400 font-medium">Platform Security</span>
        </div>

        {!mustChangePassword ? (
          <>
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white flex items-center justify-center mx-auto mb-4 shadow-apple-md">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div className="inline-block px-3 py-1 bg-blue-950/70 text-blue-300 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 border border-blue-900/60">
                Authorized Personnel Only
              </div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                Administrator Console
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                SkillConnect System Management & Platform Governance
              </p>
            </div>

            {/* Security Notice */}
            <div className="p-3.5 mb-6 rounded-2xl bg-[#151F32] border border-[#1F2E45] text-slate-300 text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#2997FF] mt-0.5 flex-shrink-0" />
              <p className="leading-relaxed text-[11px] text-slate-400">
                Administrative registration is disabled for security. All access attempts are verified and recorded in the audit log.
              </p>
            </div>

            {error && (
              <div className="p-3.5 mb-6 rounded-2xl bg-rose-950/40 border border-rose-900/50 text-rose-300 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="leading-snug">{error}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Email or Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="skillconnect or admin@skillconnect.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#151F32] border border-[#1F2E45] text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition placeholder-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Master Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#151F32] border border-[#1F2E45] text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition placeholder-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0071E3] border-[#1F2E45] bg-[#151F32] focus:ring-[#0071E3]"
                  />
                  <span>Keep administrator session active</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3 px-4 bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white rounded-full text-xs sm:text-sm font-bold shadow-apple-sm transition flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Authenticate & Access Console
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-[#1F2E45] text-center">
              <p className="text-[11px] text-slate-500">
                Initial Administrator credentials configured via secure environment variables & seed runner.
              </p>
            </div>
          </>
        ) : (
          /* Mandatory Password Change Step */
          <div>
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center mx-auto mb-3">
                <KeyRound className="w-7 h-7" />
              </div>
              <div className="inline-block px-3 py-0.5 bg-amber-500/10 text-amber-300 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 border border-amber-500/30">
                Security Requirement
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Update Master Password
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                You are authenticated with temporary setup credentials. For platform security, you must establish a new master password before continuing.
              </p>
            </div>

            {changeError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-950/40 border border-rose-900/50 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{changeError}</span>
              </div>
            )}

            {changeSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-950/40 border border-emerald-900/50 text-emerald-300 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{changeSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  New Master Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#151F32] border border-[#1F2E45] text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition placeholder-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new master password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#151F32] border border-[#1F2E45] text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition placeholder-slate-500"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#151F32] border border-[#1F2E45] text-[11px] text-slate-400 space-y-1">
                <p className="font-semibold text-slate-300">Password Requirements:</p>
                <ul className="list-disc list-inside space-y-0.5 text-slate-400">
                  <li>At least 8 characters in length</li>
                  <li>Different from initial setup password</li>
                  <li>Immediately invalidates temporary seed password</li>
                </ul>
              </div>

              <button
                type="submit"
                disabled={changeLoading || !!changeSuccess}
                className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-[#0071E3] to-[#2997FF] hover:opacity-95 disabled:opacity-50 text-white rounded-full text-xs sm:text-sm font-bold shadow-apple-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {changeLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    Save New Password & Enter Console
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminLogin;
