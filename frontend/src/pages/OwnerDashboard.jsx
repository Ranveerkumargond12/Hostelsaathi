import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Clock, CheckCircle2, PlusCircle, IndianRupee, Wallet, Trash2 } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function OwnerDashboard() {
  const { showToast } = useToast();
  const [stats, setStats] = useState({});
  const [hostels, setHostels] = useState([]);
  const [earnings, setEarnings] = useState({});
  const addRoomPath = hostels.length ? '/owner/manage-rooms' : '/owner/create-hostel';
  const [payouts, setPayouts] = useState([]);

  const loadDashboard = useCallback(() => {
    api.get('/owner/dashboard.php').then((res) => {
      if (res.data.success) {
        setStats(res.data.stats || {});
        setHostels(res.data.hostels || []);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    loadDashboard();
    api.get('/owner/earnings.php').then((res) => {
      if (res.data.success) setEarnings(res.data.summary || {});
    }).catch(() => {});
    api.get('/owner/payout-history.php').then((res) => {
      if (res.data.success) setPayouts(res.data.payouts || []);
    }).catch(() => {});
  }, [loadDashboard]);

  const handleDeleteHostel = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      const res = await api.post('/hostels/delete.php', { id });
      if (res.data.success) {
        showToast('Hostel deleted successfully.', 'info');
        loadDashboard();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete hostel.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-gradient-to-r from-[#20002E] to-[#3c0057] text-white rounded-3xl p-6 sm:p-8 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase font-bold text-purple-200">Hostel Owner Panel</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Manage Your Properties</h1>
          </div>
          <Link
            to="/owner/create-hostel"
            className="px-6 py-3 rounded-full bg-[#FF4B2B] text-white font-bold text-sm shadow-orange-glow flex items-center gap-2 w-fit"
          >
            <PlusCircle className="w-4 h-4" /> Add Hostel
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Rooms', value: stats.total_rooms ?? 0, icon: BedDouble },
            { label: 'Available Rooms', value: stats.available_beds ?? 0, icon: BedDouble },
            { label: 'Pending Bookings', value: stats.pending_bookings ?? 0, icon: Clock },
            { label: 'Approved Bookings', value: stats.approved_bookings ?? 0, icon: CheckCircle2 },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card">
                <Icon className="w-6 h-6 text-[#FF4B2B] mb-2" />
                <p className="text-2xl font-extrabold text-[#20002E]">{s.value}</p>
                <p className="text-xs font-semibold text-[#888888]">{s.label}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link to={addRoomPath} className="p-5 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-sm text-[#20002E]">
            + Add Room
          </Link>
          <Link to="/owner/manage-hostels" className="p-5 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-sm text-[#20002E]">
            Manage Hostels ({hostels.length})
          </Link>
          <Link to="/owner/manage-rooms" className="p-5 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-sm text-[#20002E]">
            Manage Rooms &amp; Beds
          </Link>
          <Link to="/owner/booking-requests" className="p-5 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-sm text-[#20002E]">
            Booking Requests ({stats.pending_bookings ?? 0} pending)
          </Link>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card mb-8">
          <h2 className="text-lg font-extrabold text-[#20002E] mb-4 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#FF4B2B]" /> Earnings &amp; Payouts
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {[
              { label: 'Paid Bookings', val: earnings.total_bookings ?? 0, money: false },
              { label: 'Total Revenue', val: earnings.total_revenue ?? 0, money: true },
              { label: 'Platform Commission', val: earnings.platform_commission ?? 0, money: true },
              { label: 'Net Earnings', val: earnings.net_earnings ?? 0, money: true },
              { label: 'Pending Payouts', val: earnings.pending_payouts ?? 0, money: true },
              { label: 'Completed Payouts', val: earnings.completed_payouts ?? 0, money: true },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-2xl bg-[#F8F7FC]">
                <p className="text-[11px] font-semibold text-[#888888]">{item.label}</p>
                <p className="text-lg font-extrabold text-[#20002E] mt-1 flex items-center gap-0.5">
                  {item.money && <IndianRupee className="w-4 h-4 text-[#FF4B2B]" />}
                  {item.money ? Number(item.val).toLocaleString('en-IN') : item.val}
                </p>
              </div>
            ))}
          </div>

          <h3 className="text-sm font-bold text-[#20002E] mb-3">Payout History</h3>
          {payouts.length === 0 ? (
            <p className="text-xs text-[#888888]">No payouts transferred yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F7FC] text-[#888888] uppercase">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Paid At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F8F7FC]">
                  {payouts.map((po) => (
                    <tr key={po.id}>
                      <td className="p-3 font-mono font-bold text-[#20002E]">{po.payout_reference}</td>
                      <td className="p-3 font-bold">₹{Number(po.amount).toLocaleString('en-IN')}</td>
                      <td className="p-3 capitalize">{po.payout_status}</td>
                      <td className="p-3 text-[#888888]">{po.paid_at || po.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
          <h2 className="text-lg font-extrabold text-[#20002E] mb-4">Your Hostel Listings</h2>
          {hostels.length === 0 ? (
            <p className="text-sm text-[#888888]">You have not added any hostels yet.</p>
          ) : (
            <div className="space-y-3">
              {hostels.map((h) => (
                <div key={h.id} className="p-4 rounded-2xl bg-[#F8F7FC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#20002E]">{h.hostel_name}</p>
                    <p className="text-xs text-[#888888]">{h.locality}, {h.city} &bull; ₹{Number(h.monthly_rent).toLocaleString('en-IN')}/mo</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                      h.approval_status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                      h.approval_status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {h.approval_status}
                    </span>
                    <Link to={`/owner/manage-rooms?hostel_id=${h.id}`} className="text-xs font-bold text-[#FF4B2B] hover:underline">
                      Add / Manage Rooms ({h.room_count})
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteHostel(h.id, h.hostel_name)}
                      className="px-3 py-1.5 rounded-full bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold flex items-center gap-1 transition"
                      title="Delete Hostel"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
