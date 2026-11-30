import React, { useState, useEffect, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function BookingRequestsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/list.php?scope=owner');
      if (res.data.success) setBookings(res.data.bookings || []);
    } catch {
      showToast('Failed to load booking requests.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">Incoming Booking Requests</h1>
        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA] text-[#888888] animate-pulse">
            Loading booking requests...
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA] text-[#888888]">
            No booking requests yet.
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => (
              <div key={b.id} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-[#20002E]">{b.student_name} &rarr; {b.hostel_name}</h3>
                  <p className="text-xs text-[#888888] mt-0.5">
                    {b.room_type} ({b.number_of_rooms ?? b.number_of_beds} rooms) &bull; Check-in: {b.check_in} &bull; Phone: {b.contact_phone || b.student_phone}
                  </p>
                  {b.special_requirements && (
                    <p className="text-xs text-[#333333] mt-1 italic">&ldquo;{b.special_requirements}&rdquo;</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold capitalize bg-[#F8F7FC] text-[#20002E]">
                    {b.booking_status}
                  </span>
                  {b.booking_status === 'pending' && (
                    <>
                      <button
                        onClick={() => updateStatus(b.id, 'approved')}
                        className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => updateStatus(b.id, 'rejected')}
                        className="px-4 py-2 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                      >
                        Reject
                      </button>
                    </>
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
