import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ImagePlus } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api, { getAssetUrl } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ManageHostelsPage() {
  const { showToast } = useToast();
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHostels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/owner/dashboard.php');
      if (res.data.success) setHostels(res.data.hostels || []);
    } catch {
      showToast('Failed to load hostels.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadHostels();
  }, [loadHostels]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this hostel listing?')) return;
    try {
      await api.post('/hostels/delete.php', { id });
      showToast('Hostel deleted.', 'info');
      loadHostels();
    } catch {
      showToast('Failed to delete hostel.', 'error');
    }
  };

  const handleImageUpload = async (hostelId, file) => {
    if (!file) return;
    const data = new FormData();
    data.append('hostel_id', hostelId);
    data.append('images[]', file);
    try {
      const response = await api.post('/hostels/upload-images.php', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (!response.data?.success) throw new Error(response.data?.message || 'Photo upload failed.');
      showToast('Hostel photo uploaded.', 'success');
      await loadHostels();
    } catch (error) {
      showToast(error.response?.data?.message || error.message || 'Could not upload photo.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E]">Manage Hostels</h1>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA] text-[#888888] animate-pulse">
            Loading your hostels...
          </div>
        ) : hostels.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA]">
            <p className="font-bold text-[#20002E] mb-2">No hostels listed yet</p>
            <Link
              to="/owner/create-hostel"
              className="inline-block mt-2 px-5 py-2.5 rounded-full bg-[#FF4B2B] text-white text-xs font-bold"
            >
              Add Your First Hostel
            </Link>
          </div>
        ) : (
        <div className="space-y-4">
          {hostels.map((h) => (
              <div key={h.id} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img src={getAssetUrl(h.primary_image)} alt={`${h.hostel_name} photo`} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80'; }} className="w-20 h-20 rounded-2xl object-cover" />
                <div>
                  <h3 className="font-bold text-lg text-[#20002E]">{h.hostel_name}</h3>
                  <p className="text-xs text-[#888888]">{h.locality}, {h.city} &bull; ₹{Number(h.monthly_rent).toLocaleString('en-IN')}/mo</p>
                  <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize bg-[#F8F7FC] text-[#20002E]">
                    Status: {h.approval_status}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/owner/manage-rooms?hostel_id=${h.id}`} className="px-4 py-2 rounded-full bg-[#20002E] text-white text-xs font-bold">
                  Add / Manage Rooms
                </Link>
                <label className="cursor-pointer px-3 py-2 rounded-full bg-orange-50 text-[#FF4B2B] text-xs font-bold flex items-center gap-1">
                  <ImagePlus className="w-4 h-4" /> Change Photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { handleImageUpload(h.id, event.target.files?.[0]); event.target.value = ''; }} />
                </label>
                <button
                  onClick={() => handleDelete(h.id)}
                  className="px-3.5 py-2 rounded-full bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold flex items-center gap-1 transition"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </MainLayout>
  );
}
