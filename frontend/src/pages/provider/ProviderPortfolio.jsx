import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Edit2,
  Loader2,
  Upload,
  Play,
  Film,
  Calendar,
  User,
  CheckCircle2,
  X
} from 'lucide-react';

const ProviderPortfolio = () => {
  const { token } = useAuth();
  const [portfolio, setPortfolio] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mediaType, setMediaType] = useState('image'); // 'image' | 'video'
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaUrl, setMediaUrl] = useState('');
  const [projectDate, setProjectDate] = useState('');
  const [clientName, setClientName] = useState('');
  const [uploading, setUploading] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editProjectDate, setEditProjectDate] = useState('');
  const [editClientName, setEditClientName] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchPortfolio = () => {
    setLoading(true);
    fetch('/api/provider/profile', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.profile) {
          setPortfolio(data.profile.portfolio || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPortfolio();
  }, []);

  const handleAddPortfolio = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('type', mediaType);
      formData.append('projectDate', projectDate);
      formData.append('clientName', clientName);

      if (mediaFile) {
        formData.append('image', mediaFile);
      } else if (mediaUrl) {
        formData.append('imageUrl', mediaUrl);
      } else {
        throw new Error('Please provide a media file or URL.');
      }

      const res = await fetch('/api/provider/portfolio', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add portfolio item');

      setIsAddModalOpen(false);
      setTitle('');
      setDescription('');
      setMediaFile(null);
      setMediaUrl('');
      setProjectDate('');
      setClientName('');
      fetchPortfolio();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditTitle(item.title || '');
    setEditDescription(item.description || '');
    setEditProjectDate(item.projectDate || '');
    setEditClientName(item.clientName || '');
    setIsEditModalOpen(true);
  };

  const handleUpdatePortfolio = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setUpdating(true);

    try {
      const res = await fetch(`/api/provider/portfolio/${editingItem._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          projectDate: editProjectDate,
          clientName: editClientName
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update portfolio item');

      setIsEditModalOpen(false);
      fetchPortfolio();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this portfolio item?')) return;
    try {
      const res = await fetch(`/api/provider/portfolio/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchPortfolio();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>Profile Management</span>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">Portfolio & Work Showcase</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Work Photos & Videos Gallery
              </h1>
            </div>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-500/20 transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Add Portfolio Work
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-6 space-y-6">
          {/* Summary Strip */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1F2E45] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">Customer Profile Showcase</h3>
                <p className="text-slate-400 text-[11px]">
                  Uploaded items appear immediately in your public verified profile for local customers.
                </p>
              </div>
            </div>
            <span className="font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300">
              {portfolio.length} Showcase Items
            </span>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
          ) : portfolio.length === 0 ? (
            <div className="text-center py-20 bg-white dark:bg-[#111C2E] rounded-3xl border border-slate-200/80 dark:border-[#1F2E45] p-8 shadow-sm max-w-lg mx-auto">
              <Film className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">No Portfolio Items Yet</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Upload real photos and video demonstrations of your trade work to build trust with local clients.
              </p>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="inline-block mt-4 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs shadow-md transition"
              >
                Upload First Sample
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {portfolio.map((item) => {
                const isVideo = item.type === 'video';
                const mediaSource = item.url || item.imageUrl;

                return (
                  <div
                    key={item._id}
                    className="bg-white dark:bg-[#111C2E] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-[#1F2E45] shadow-sm flex flex-col justify-between group hover:border-indigo-400/50 transition"
                  >
                    <div className="h-48 w-full bg-slate-900 relative overflow-hidden flex items-center justify-center">
                      {isVideo ? (
                        <div className="relative w-full h-full flex items-center justify-center bg-black">
                          <video
                            src={mediaSource}
                            className="w-full h-full object-cover opacity-80"
                            controls
                          />
                        </div>
                      ) : (
                        <img
                          src={mediaSource}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      )}
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/60 text-white font-semibold text-[10px] uppercase backdrop-blur-sm">
                        {isVideo ? 'Video' : 'Photo'}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between text-xs">
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-1">
                          {item.title}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] line-clamp-2 leading-relaxed">
                          {item.description || 'Verified job sample completed by provider.'}
                        </p>

                        {(item.clientName || item.projectDate) && (
                          <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-400">
                            {item.clientName && <span>Client: {item.clientName}</span>}
                            {item.projectDate && <span>• Date: {item.projectDate}</span>}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 mt-3 border-t border-slate-100 dark:border-[#1F2E45] flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-[#0B1120] rounded-lg transition"
                            title="Edit Sample"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item._id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                            title="Delete Sample"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Add Portfolio Item Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Work Photo or Video to Portfolio"
      >
        <form onSubmit={handleAddPortfolio} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Project / Job Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Master Bedroom High-Voltage Rewiring & LED Fixtures"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Media Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMediaType('image')}
                className={`py-2 px-3 rounded-xl border font-semibold transition ${
                  mediaType === 'image'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600'
                    : 'border-slate-200 dark:border-[#1F2E45] text-slate-600'
                }`}
              >
                Photo / Image
              </button>
              <button
                type="button"
                onClick={() => setMediaType('video')}
                className={`py-2 px-3 rounded-xl border font-semibold transition ${
                  mediaType === 'video'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600'
                    : 'border-slate-200 dark:border-[#1F2E45] text-slate-600'
                }`}
              >
                Video Clip
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Upload {mediaType === 'video' ? 'Video File (MP4, WebM)' : 'Photo (JPG, PNG)'} *
            </label>
            <input
              type="file"
              accept={mediaType === 'video' ? 'video/*' : 'image/*'}
              onChange={(e) => setMediaFile(e.target.files[0])}
              className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
            />
            <p className="text-[10px] text-slate-400 mt-1">Or provide direct URL below:</p>
            <input
              type="url"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://..."
              className="w-full mt-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Completion Date
              </label>
              <input
                type="date"
                value={projectDate}
                onChange={(e) => setProjectDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Client / Location Reference
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Kannur Residential"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description of Work & Craftsmanship
            </label>
            <textarea
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe materials used, tools applied, warranties provided..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 border border-slate-200 dark:border-[#1F2E45] rounded-xl text-slate-600 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow transition flex items-center gap-1.5"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save Showcase Sample'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Portfolio Item Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Work Sample"
      >
        <form onSubmit={handleUpdatePortfolio} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Completion Date
              </label>
              <input
                type="date"
                value={editProjectDate}
                onChange={(e) => setEditProjectDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Client / Location Reference
              </label>
              <input
                type="text"
                value={editClientName}
                onChange={(e) => setEditClientName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows="3"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 border border-slate-200 dark:border-[#1F2E45] rounded-xl text-slate-600 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updating}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow transition flex items-center gap-1.5"
            >
              {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Update Showcase Sample'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProviderPortfolio;
