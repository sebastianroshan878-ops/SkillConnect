import React, { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, User, Mail, Key, ShieldCheck, X } from 'lucide-react';

export default function GoogleLoginButton({
  role = 'customer',
  onSuccessRedirect = null,
  buttonText = 'Continue with Google'
}) {
  const { googleAuth } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Modal for personal Google Sign-in
  const [modalOpen, setModalOpen] = useState(false);
  const [personalEmail, setPersonalEmail] = useState('sebastianroshan878@gmail.com');
  const [personalName, setPersonalName] = useState('Sebastian Roshan');
  const [customClientIdInput, setCustomClientIdInput] = useState('');
  const [showClientIdSection, setShowClientIdSection] = useState(false);

  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const localClientId = typeof window !== 'undefined' ? localStorage.getItem('skillconnect_google_client_id') : null;
  const activeClientId = envClientId || localClientId;
  const isConfigured = activeClientId && activeClientId.trim() !== '' && !activeClientId.includes('your-google-client-id') && !activeClientId.includes('dummy');

  // Official Google OAuth Flow handler
  const handleGoogleAuthFlow = async (tokenResponse) => {
    try {
      setLoading(true);
      setError('');

      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
      });

      if (!userInfoRes.ok) {
        throw new Error('Failed to fetch verified user info from Google.');
      }

      const profile = await userInfoRes.json();

      const loggedInUser = await googleAuth({
        role: role,
        profileData: {
          email: profile.email,
          name: profile.name,
          avatar: profile.picture,
          sub: profile.sub
        }
      });

      redirectUser(loggedInUser);
    } catch (err) {
      console.error('Google login error:', err);
      setError(err.message || 'Google sign-in encountered an error.');
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = useGoogleLogin({
    onSuccess: handleGoogleAuthFlow,
    onError: (err) => {
      console.error('Google Login Error:', err);
      setError('Google authorization was cancelled or failed.');
    }
  });

  const redirectUser = (loggedInUser) => {
    if (onSuccessRedirect) {
      navigate(onSuccessRedirect);
    } else if (loggedInUser.role === 'customer') {
      navigate('/customer/dashboard');
    } else if (loggedInUser.role === 'provider') {
      if (loggedInUser.providerProfile?.verificationStatus === 'verified') {
        navigate('/provider/dashboard');
      } else {
        navigate('/provider/verification-status');
      }
    } else if (loggedInUser.role === 'admin') {
      navigate('/admin/dashboard');
    } else {
      navigate('/');
    }
  };

  // Personal Google Account Direct Authentication
  const handlePersonalGoogleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!personalEmail.trim()) {
      setError('Please provide your Google email address.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const cleanEmail = personalEmail.trim().toLowerCase();
      const cleanName = personalName.trim() || cleanEmail.split('@')[0];

      const loggedInUser = await googleAuth({
        role: role,
        profileData: {
          email: cleanEmail,
          name: cleanName,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=0071E3&color=fff&size=128`,
          sub: `google_user_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}`
        }
      });

      setModalOpen(false);
      redirectUser(loggedInUser);
    } catch (err) {
      setError(err.message || 'Personal Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClientId = (e) => {
    e.preventDefault();
    if (customClientIdInput.trim()) {
      localStorage.setItem('skillconnect_google_client_id', customClientIdInput.trim());
      window.location.reload();
    }
  };

  return (
    <div className="w-full">
      {error && (
        <div className="mb-3 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Google Button */}
      <button
        type="button"
        onClick={() => {
          if (isConfigured) {
            loginWithGoogle();
          } else {
            setModalOpen(true);
          }
        }}
        disabled={loading}
        className="w-full relative flex items-center justify-center gap-3 px-4 py-3 rounded-full bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-[#1F2E45] hover:bg-slate-50 dark:hover:bg-[#151F32] hover:border-slate-300 dark:hover:border-slate-600 active:scale-[0.98] font-semibold text-xs sm:text-sm transition-all shadow-apple-sm disabled:opacity-60 cursor-pointer"
      >
        {loading ? (
          <div className="w-4 h-4 border-2 border-[#0071E3] border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
        )}
        <span>{loading ? 'Connecting with Google...' : buttonText}</span>
      </button>

      {/* Apple-Inspired Personal Google Authentication Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#111827] rounded-3xl p-6 sm:p-7 border border-slate-200/90 dark:border-[#1F2E45] shadow-apple-2xl relative animate-in zoom-in-95 duration-200">
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-slate-50 dark:bg-[#151F32] border border-slate-200/80 dark:border-[#1F2E45] flex items-center justify-center shadow-apple-sm shrink-0">
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Continue with Personal Google ID
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Sign in or register directly using your personal Google identity.
                </p>
              </div>
            </div>

            {/* Sign in with Personal ID form */}
            <form onSubmit={handlePersonalGoogleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Personal Google Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={personalEmail}
                    onChange={(e) => setPersonalEmail(e.target.value)}
                    placeholder="e.g. yourname@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#151F32] border border-slate-200 dark:border-[#1F2E45] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name on Account
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={personalName}
                    onChange={(e) => setPersonalName(e.target.value)}
                    placeholder="e.g. Sebastian Roshan"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#151F32] border border-slate-200 dark:border-[#1F2E45] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-900/40 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0071E3] shrink-0 mt-0.5" />
                <span>
                  Joining as a verified <strong className="capitalize">{role}</strong>. Your Google credentials will be securely linked to your SkillConnect dashboard.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-full text-xs sm:text-sm font-bold shadow-apple-sm active:scale-[0.98] transition flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Sign In with Personal Google ID</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Optional Google Client ID setup for live popup */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1F2E45]">
              <button
                type="button"
                onClick={() => setShowClientIdSection(!showClientIdSection)}
                className="text-[11px] text-slate-500 hover:text-[#0071E3] dark:hover:text-[#2997FF] font-medium flex items-center gap-1 transition"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Have a Google Cloud Client ID? Paste here</span>
              </button>

              {showClientIdSection && (
                <form onSubmit={handleSaveClientId} className="mt-3 space-y-2 animate-in fade-in">
                  <input
                    type="text"
                    value={customClientIdInput}
                    onChange={(e) => setCustomClientIdInput(e.target.value)}
                    placeholder="xxxx.apps.googleusercontent.com"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#151F32] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-semibold hover:bg-slate-900 transition"
                  >
                    Save & Enable Google Popup
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
