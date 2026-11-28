import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Lock, ArrowLeft, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import GoogleLoginButton from '../components/GoogleLoginButton';

const CustomerLogin = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(identifier, password, 'customer', rememberMe);
      navigate('/customer/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid email/username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] transition-colors duration-200">
      <div className="max-w-md w-full bg-white dark:bg-[#111827] rounded-3xl shadow-apple-lg border border-slate-200/80 dark:border-[#1F2E45] p-8 sm:p-10 relative backdrop-blur-xl">
        {/* Navigation Header */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/select-role"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition px-3 py-1 rounded-full hover:bg-slate-100 dark:hover:bg-[#151F32]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Switch Role
          </Link>
        </div>

        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/40 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center mx-auto mb-4 shadow-apple-sm">
            <User className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">Customer Sign In</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Access your bookings, favorites, and real-time chat
          </p>
        </div>

        {error && (
          <div className="p-3.5 mb-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Google One-Click Auth */}
        <div className="mb-6">
          <GoogleLoginButton role="customer" onSuccessRedirect="/customer/dashboard" buttonText="Sign in with Google" />
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-[#1F2E45]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white dark:bg-[#111827] px-3 text-slate-400 dark:text-slate-500 font-medium">
                or sign in with email/username
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address or Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or username"
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200/90 dark:border-[#1F2E45] bg-white dark:bg-[#151F32] text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-full border border-slate-200/90 dark:border-[#1F2E45] bg-white dark:bg-[#151F32] text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-[#0071E3] border-slate-300 dark:border-[#1F2E45] dark:bg-[#151F32] focus:ring-[#0071E3]"
              />
              <span>Remember me</span>
            </label>

            <Link
              to="/forgot-password"
              className="font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline transition"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-3 px-4 bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white rounded-full text-xs sm:text-sm font-bold shadow-apple-sm transition flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign In as Customer'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-[#1F2E45] text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Don't have a Customer account yet?{' '}
            <Link
              to="/register/customer"
              className="font-bold text-[#0071E3] dark:text-[#2997FF] hover:underline transition ml-1"
            >
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default CustomerLogin;
