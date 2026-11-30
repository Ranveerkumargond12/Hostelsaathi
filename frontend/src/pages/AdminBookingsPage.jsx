import React, { useState, useEffect, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const STATUS_COLORS = {
  pending:   'bg-amber-100 text-amber-800',
  approved:  'bg-emerald-100 text-emerald-800',
  rejected:  'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-600',
};

export default function AdminBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/list.php?scope=admin');
      if (res.data.success) setBookings(res.data.bookings || []);
    } catch {
      showToast('Failed to load bookings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  const updateStatus = async (bookingId, status) => {
    try {
      const res = await api.post('/bookings/update-status.php', { booking_id: bookingId, status });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        loadBookings();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">
          All Platform Bookings
        </h1>

        {loading ? (
          <div className="bg-white rounded-3xl border border-[#E6E6FA] p-10 text-center text-[#888888] animate-pulse">
            Loading bookings...
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E6E6FA] p-10 text-center text-[#888888]">
            No bookings found on the platform yet.
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#E6E6FA] shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7FC] text-xs uppercase text-[#888888]">
                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Student</th>
                  <th className="p-4">Hostel</th>
                  <th className="p-4">Room</th>
                  <th className="p-4">Check-in</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F7FC]">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8F7FC] transition">
                    <td className="p-4 text-[#888888]">#{b.id}</td>
                    <td className="p-4">
                      <div className="font-bold text-[#20002E]">{b.student_name}</div>
                      <div className="text-xs text-[#888888]">{b.student_email}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold">{b.hostel_name}</div>
                      <div className="text-xs text-[#888888]">{b.city}</div>
                    </td>
                    <td className="p-4">{b.room_type} ({b.number_of_rooms ?? b.number_of_beds} rooms)</td>
                    <td className="p-4">{b.check_in}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${STATUS_COLORS[b.booking_status] || 'bg-[#E6E6FA] text-[#20002E]'}`}>
                        {b.booking_status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-1 flex-wrap">
                        {b.booking_status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateStatus(b.id, 'approved')}
                              className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updateStatus(b.id, 'rejected')}
                              className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {b.booking_status === 'approved' && (
                          <button
                            onClick={() => updateStatus(b.id, 'cancelled')}
                            className="px-3 py-1 rounded-full bg-gray-500 text-white text-xs font-bold hover:bg-gray-600"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
