import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import { Briefcase, Plus, Edit2, Trash2, Loader2, DollarSign, Clock } from 'lucide-react';

const ProviderServices = () => {
  const { token } = useAuth();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Service Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    priceUnit: 'fixed',
    durationHours: '1',
    category: '',
    city: '',
    district: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchServicesAndCategories = async () => {
    setLoading(true);
    try {
      const [svcRes, catRes] = await Promise.all([
        fetch('/api/provider/services', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/categories')
      ]);
      const svcData = await svcRes.json();
      const catData = await catRes.json();

      if (svcData.success) setServices(svcData.services || []);
      if (catData.success) {
        setCategories(catData.categories || []);
        if (catData.categories.length > 0 && !formData.category) {
          setFormData((prev) => ({ ...prev, category: catData.categories[0]._id }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServicesAndCategories();
  }, []);

  const openCreateModal = () => {
    setEditingServiceId(null);
    setFormData({
      title: '',
      description: '',
      price: '',
      priceUnit: 'fixed',
      durationHours: '1',
      category: categories[0]?._id || '',
      city: '',
      district: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (svc) => {
    setEditingServiceId(svc._id);
    setFormData({
      title: svc.title,
      description: svc.description || '',
      price: svc.price,
      priceUnit: svc.priceUnit || 'fixed',
      durationHours: svc.durationHours || '1',
      category: svc.category?._id || categories[0]?._id || '',
      city: svc.city || '',
      district: svc.district || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const method = editingServiceId ? 'PUT' : 'POST';
      const url = editingServiceId
        ? `/api/provider/services/${editingServiceId}`
        : '/api/provider/services';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Operation failed');

      setIsModalOpen(false);
      fetchServicesAndCategories();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this service listing?')) return;
    try {
      const res = await fetch(`/api/provider/services/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchServicesAndCategories();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">My Service Offerings</h1>
              <p className="text-xs text-slate-400 mt-1">
                Create and manage the trade offerings that clients can view and book
              </p>
            </div>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow transition"
            >
              <Plus className="w-4 h-4" />
              Add New Service
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
          ) : services.length === 0 ? (
            <div className="text-center py-16 bg-slate-950 rounded-3xl border border-slate-800 p-8">
              <Briefcase className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300">No Services Listed Yet</h3>
              <p className="text-xs text-slate-500 mt-1">
                Add your trade specialties with transparent pricing for client booking.
              </p>
              <button
                onClick={openCreateModal}
                className="inline-block mt-4 px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs"
              >
                Create First Service
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((s) => (
                <div
                  key={s._id}
                  className="bg-slate-950 rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {s.category?.name || 'Trade Specialty'}
                      </span>
                      <div className="text-right">
                        <span className="text-lg font-bold text-white">${s.price}</span>
                        <span className="text-xs text-slate-500">/{s.priceUnit}</span>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-white mb-2">{s.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4 line-clamp-3">
                      {s.description || 'No description provided.'}
                    </p>

                    <div className="flex items-center gap-4 text-xs text-slate-400 pt-3 border-t border-slate-800">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {s.durationHours} hr est.
                      </span>
                      <span>Coverage: {s.city || 'District'}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2 mt-4">
                    <button
                      onClick={() => openEditModal(s)}
                      className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(s._id)}
                      className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Add / Edit Service Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingServiceId ? 'Edit Service Listing' : 'Create New Service Offering'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Service Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Emergency Circuit Breaker Repair"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Price ($) *</label>
              <input
                type="number"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="65"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pricing Unit</label>
              <select
                value={formData.priceUnit}
                onChange={(e) => setFormData({ ...formData, priceUnit: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white"
              >
                <option value="fixed">Fixed Rate</option>
                <option value="hourly">Hourly Rate</option>
                <option value="per_sqft">Per Sq. Ft.</option>
                <option value="custom">Custom Estimate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Est. Duration (hrs)</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={formData.durationHours}
                onChange={(e) => setFormData({ ...formData, durationHours: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows="3"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="What is included in this service, equipment used, warranty..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            ></textarea>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save Service'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProviderServices;

