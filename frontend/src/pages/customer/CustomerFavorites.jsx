import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { Heart, Trash2, Loader2, Search, Star } from 'lucide-react';

const CustomerFavorites = () => {
  const { token } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = () => {
    fetch('/api/customer/favorites', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setFavorites(data.favorites || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const removeFavorite = async (providerId) => {
    try {
      await fetch('/api/customer/favorites/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ providerId })
      });
      fetchFavorites();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-white border-b border-slate-200 px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold text-slate-900">Saved Favorite Providers</h1>
          <p className="text-xs text-slate-500 mt-1">
            Quickly rebook your preferred service professionals
          </p>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
            </div>
          ) : favorites.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-slate-200/80 p-8">
              <Heart className="w-12 h-12 text-rose-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Favorites Saved Yet</h3>
              <p className="text-xs text-slate-500 mt-1">
                Save top-performing providers for convenient one-click scheduling.
              </p>
              <Link
                to="/customer/services"
                className="inline-block mt-4 px-5 py-2.5 bg-brand-600 text-white font-bold rounded-xl text-xs"
              >
                Find Providers
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favorites.map((fav) => (
                <div
                  key={fav._id}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm">
                        {fav.provider?.name?.charAt(0) || 'P'}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{fav.provider?.name}</h4>
                        <p className="text-xs text-slate-400">{fav.provider?.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFavorite(fav.provider?._id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                      title="Remove favorite"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <Link
                    to={`/customer/services?providerId=${fav.provider?._id}`}
                    className="w-full py-2 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-xl text-xs font-bold text-center transition"
                  >
                    View Services & Book
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CustomerFavorites;

