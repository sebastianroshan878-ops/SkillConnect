import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import {
  Grid,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Zap,
  Droplet,
  Sparkles,
  Paintbrush,
  Hammer
} from 'lucide-react';

const AdminCategories = () => {
  const { token } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Wrench');
  const [industryGroup, setIndustryGroup] = useState('home_maintenance');
  const [subcategoriesInput, setSubcategoriesInput] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [requiresResume, setRequiresResume] = useState(false);
  const [pricingModel, setPricingModel] = useState('fixed');
  const [minFare, setMinFare] = useState(30);
  const [perKmRate, setPerKmRate] = useState(15);
  const [defaultHourlyRate, setDefaultHourlyRate] = useState(150);
  const [defaultFixedPrice, setDefaultFixedPrice] = useState(500);
  const [requiresVehicleDetails, setRequiresVehicleDetails] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = () => {
    setLoading(true);
    fetch('/api/admin/categories', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCategories(data.categories || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setEditingCatId(null);
    setName('');
    setDescription('');
    setIcon('Wrench');
    setIndustryGroup('home_maintenance');
    setSubcategoriesInput('');
    setIsActive(true);
    setRequiresResume(false);
    setPricingModel('fixed');
    setMinFare(30);
    setPerKmRate(15);
    setDefaultHourlyRate(150);
    setDefaultFixedPrice(500);
    setRequiresVehicleDetails(false);
    setIsModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCatId(cat._id);
    setName(cat.name);
    setDescription(cat.description || '');
    setIcon(cat.icon || 'Wrench');
    setIndustryGroup(cat.industryGroup || 'home_maintenance');
    setSubcategoriesInput(
      cat.subcategories ? cat.subcategories.map((s) => s.name).join(', ') : ''
    );
    setIsActive(cat.isActive ?? true);
    setRequiresResume(Boolean(cat.requiresResume));
    setPricingModel(cat.pricingModel || 'fixed');
    setMinFare(cat.pricingConfig?.minFare || 30);
    setPerKmRate(cat.pricingConfig?.perKmRate || 15);
    setDefaultHourlyRate(cat.pricingConfig?.defaultHourlyRate || 150);
    setDefaultFixedPrice(cat.pricingConfig?.defaultFixedPrice || 500);
    setRequiresVehicleDetails(Boolean(cat.requiresVehicleDetails));
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const parsedSubs = subcategoriesInput
        .split(',')
        .map((s) => ({ name: s.trim() }))
        .filter((s) => s.name.length > 0);

      const payload = {
        name,
        description,
        icon,
        industryGroup,
        isActive,
        subcategories: parsedSubs,
        requiresResume,
        pricingModel,
        pricingConfig: {
          minFare: Number(minFare) || 30,
          includedKm: 1,
          perKmRate: Number(perKmRate) || 15,
          defaultHourlyRate: Number(defaultHourlyRate) || 150,
          defaultFixedPrice: Number(defaultFixedPrice) || 500
        },
        requiresVehicleDetails
      };

      const method = editingCatId ? 'PUT' : 'POST';
      const url = editingCatId
        ? `/api/admin/categories/${editingCatId}`
        : '/api/admin/categories';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Operation failed');

      setIsModalOpen(false);
      fetchCategories();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (catId) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      const res = await fetch(`/api/admin/categories/${catId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchCategories();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">Service Category Management</h1>
              <p className="text-xs text-slate-400 mt-1">
                Configure trade classifications, subcategories, and platform service tags
              </p>
            </div>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow transition"
            >
              <Plus className="w-4 h-4" />
              Add Category
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center py-16 bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <Grid className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300">No Categories Found</h3>
              <p className="text-xs text-slate-500 mt-1">Create your first service trade category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((c) => (
                <div
                  key={c._id}
                  className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 text-indigo-400 flex items-center justify-center font-bold">
                        <Grid className="w-5 h-5" />
                      </div>
                      <StatusBadge status={c.isActive ? 'active' : 'deactivated'} />
                    </div>

                    <h3 className="text-base font-bold text-white mb-1">{c.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      {c.description || 'No description provided.'}
                    </p>

                    {c.subcategories && c.subcategories.length > 0 && (
                      <div className="pt-3 border-t border-slate-800">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                          Subcategories:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {c.subcategories.map((sub, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-300"
                            >
                              {sub.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2 mt-4">
                    <button
                      onClick={() => openEditModal(c)}
                      className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
                      title="Edit Category"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(c._id)}
                      className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition"
                      title="Delete Category"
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

      {/* Create / Edit Category Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCatId ? 'Edit Category' : 'Create New Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Electrical Services"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Universal Industry Group *</label>
            <select
              value={industryGroup}
              onChange={(e) => setIndustryGroup(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            >
              <option value="transportation">Transportation & Logistics (Drivers, Delivery)</option>
              <option value="home_maintenance">Home Services & Trades (Plumbing, Electrical, Carpentry)</option>
              <option value="it_tech">IT & Tech (Web/App Dev, Cloud, Cybersecurity)</option>
              <option value="design_media">Creative, Design & Media (UI/UX, Video, Photography)</option>
              <option value="education">Education & Tutoring (Academics, Languages, Coding)</option>
              <option value="healthcare">Healthcare & Nursing (Home Care, Physio, Elder Support)</option>
              <option value="business_finance">Business & Finance (Accounting, Legal, GST)</option>
              <option value="other">Hospitality, Events & Other Services</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of services included in this trade category..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            ></textarea>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Subcategories (comma separated)
            </label>
            <input
              type="text"
              value={subcategoriesInput}
              onChange={(e) => setSubcategoriesInput(e.target.value)}
              placeholder="e.g. Wiring, Switchboard, Lighting, Rewiring"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Pricing & Job Requirements Configuration</h4>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Pricing Model *</label>
              <select
                value={pricingModel}
                onChange={(e) => setPricingModel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800"
              >
                <option value="fixed">Fixed Service Package (e.g. Home Cleaning, Fan Repair)</option>
                <option value="per_km">Kilometer-Based (Transportation, Drivers, Shifting)</option>
                <option value="per_hour">Hourly Rate (Electrician, Plumber, Technician)</option>
                <option value="per_day">Daily Rate (Skilled Labour, Construction)</option>
                <option value="starting_price">Starting Baseline Price (Graphic Design, Web)</option>
                <option value="custom_quote">Custom Quotation & Inspection</option>
              </select>
            </div>

            {pricingModel === 'per_km' && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Base Fare (1st KM) (₹)</label>
                  <input
                    type="number"
                    value={minFare}
                    onChange={(e) => setMinFare(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Additional Per KM (₹)</label>
                  <input
                    type="number"
                    value={perKmRate}
                    onChange={(e) => setPerKmRate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              </div>
            )}

            {pricingModel === 'per_hour' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Default Hourly Rate (₹)</label>
                <input
                  type="number"
                  value={defaultHourlyRate}
                  onChange={(e) => setDefaultHourlyRate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            )}

            {pricingModel === 'fixed' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Default Fixed Package Price (₹)</label>
                <input
                  type="number"
                  value={defaultFixedPrice}
                  onChange={(e) => setDefaultFixedPrice(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="reqResume"
                  checked={requiresResume}
                  onChange={(e) => setRequiresResume(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600"
                />
                <label htmlFor="reqResume" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Require Resume / CV for Providers (Uncheck for manual/driver trades)
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="reqVehicle"
                  checked={requiresVehicleDetails}
                  onChange={(e) => setRequiresVehicleDetails(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600"
                />
                <label htmlFor="reqVehicle" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Require Driving License & Vehicle Details (For Driver / Transport)
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="catActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
            />
            <label htmlFor="catActive" className="text-xs font-semibold text-slate-700 cursor-pointer">
              Active on Public Marketplace
            </label>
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
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminCategories;

