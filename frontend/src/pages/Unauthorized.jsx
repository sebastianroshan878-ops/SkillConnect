import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Unauthorized = () => {
  const { user } = useAuth();

  const getRedirectPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin/dashboard';
    if (user.role === 'provider') return '/provider/dashboard';
    return '/customer/dashboard';
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-6">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Access Denied (403)
        </h2>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          You do not have administrative or appropriate role permissions to view this resource. SkillConnect enforces strict role segregation.
        </p>

        {user && (
          <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
            Current Authenticated Role: <strong className="text-slate-900 uppercase">{user.role}</strong>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3">
          <Link
            to={getRedirectPath()}
            className="w-full py-3 px-4 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            Go to Your Authorized Dashboard
          </Link>

          <Link
            to="/login"
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
          >
            Switch Account / Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;

