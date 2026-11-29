import React, { useState, useEffect, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import api, { getAssetUrl } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function AdminHostelsPage() {
  const { showToast } = useToast();
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHostels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/hostels.php');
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

  const updateApproval = async (hostelId, status) => {
    try {
      const res = await api.post('/admin/approve-hostel.php', { hostel_id: hostelId, status });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        loadHostels();
      }
    } catch {
      showToast('Failed to update status.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">Manage Hostel Listings</h1>
        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA] text-[#888888] animate-pulse">
            Loading hostels...
          </div>
        ) : hostels.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA] text-[#888888]">
            No hostel listings found.
          </div>
        ) : (
        <div className="space-y-4">
          {hostels.map((h) => (
            <div key={h.id} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img src={getAssetUrl(h.primary_image)} alt="" className="w-20 h-20 rounded-2xl object-cover" />
                <div>
                  <h3 className="font-bold text-lg text-[#20002E]">{h.hostel_name}</h3>
                  <p className="text-xs text-[#888888]">{h.locality}, {h.city} &bull; Owner: {h.owner_name}</p>
                  <p className="text-xs font-bold text-[#FF4B2B] mt-1">₹{Number(h.monthly_rent).toLocaleString('en-IN')}/mo</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                  h.approval_status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                  h.approval_status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                }`}>
                  {h.approval_status}
                </span>
                {h.approval_status !== 'approved' && (
                  <button
                    onClick={() => updateApproval(h.id, 'approved')}
                    className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                )}
                {h.approval_status !== 'rejected' && (
                  <button
                    onClick={() => updateApproval(h.id, 'rejected')}
                    className="px-4 py-2 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                  >
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </MainLayout>
  );
}
