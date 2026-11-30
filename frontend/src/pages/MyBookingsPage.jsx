import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, XCircle, CreditCard, Receipt } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api, { getAssetUrl } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [bRes, pRes] = await Promise.all([
        api.get('/bookings/list.php'),
        api.get('/payments/payment-status.php').catch(() => ({ data: { success: false } })),
      ]);
      if (!bRes.data.success) throw new Error(bRes.data.message || 'Booking request failed.');
      setBookings(bRes.data.bookings || []);
      if (pRes.data?.success) setPayments(pRes.data.payments || []);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId) => {
    try {
      const res = await api.post('/bookings/update-status.php', {
        booking_id: bookingId,
        status: 'cancelled',
      });
      if (res.data.success) {
        showToast('Booking cancelled.', 'info');
        loadBookings();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not cancel booking.', 'error');
    }
  };

  const firstPayable = bookings.find(
    (b) => !['cancelled', 'rejected'].includes(b.booking_status) && !['paid', 'refunded', 'partial_refund'].includes(b.payment_status || 'unpaid')
  );
  const firstCancellable = bookings.find(
    (b) => b.booking_status === 'pending' || b.booking_status === 'approved'
  );

  useVoiceCommands([
    ...(firstPayable ? [{
      patterns: ['pay', 'pay now', 'payment karo', 'पेमेंट करो', 'भुगतान'],
      handler: () => navigate(`/checkout/${firstPayable.id}`),
      description: `Pay #${firstPayable.id}`,
    }] : []),
    ...(firstCancellable ? [{
      patterns: ['cancel', 'cancel booking', 'booking cancel', 'कैंसल'],
      handler: () => handleCancel(firstCancellable.id),
      description: 'Cancel Booking',
    }] : []),
    ...bookings.map((b, idx) => ({
      patterns: [b.hostel_name.toLowerCase(), `booking ${idx + 1}`],
      handler: () => navigate(`/hostels/${b.hostel_id}`),
      description: b.hostel_name,
      hiddenFromPanel: true,
    })),
    {
      patterns: ['explore', 'find hostel', 'hostel dhundo', 'खोजो'],
      handler: () => navigate('/explore'),
      description: 'Explore Hostels',
    },
  ]);

  const badgeClass = (status) => {
    if (status === 'approved' || status === 'paid') return 'bg-emerald-100 text-emerald-800';
    if (status === 'rejected' || status === 'cancelled' || status === 'failed') return 'bg-red-100 text-red-700';
    if (status === 'refunded' || status === 'partial_refund') return 'bg-purple-100 text-purple-800';
    return 'bg-amber-100 text-amber-800';
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">My Bookings</h1>

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((n) => <div key={n} className="h-32 rounded-3xl bg-white animate-pulse" />)}
            </div>
          ) : loadError ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-[#E6E6FA]">
              <p className="text-lg font-bold text-[#20002E] mb-2">Bookings could not be loaded</p>
              <p className="text-sm text-[#888888] mb-4">Please check your connection and try again.</p>
              <button onClick={loadBookings} className="px-6 py-2.5 rounded-full bg-[#FF4B2B] text-white font-bold text-sm">
                Try Again
              </button>
            </div>
          ) : bookings.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#E6E6FA]">
              <p className="text-lg font-bold text-[#20002E] mb-2">No booking requests yet</p>
              <Link to="/explore" className="inline-block mt-3 px-6 py-2.5 rounded-full bg-[#FF4B2B] text-white font-bold text-sm">
                Explore Hostels
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => {
                const payable = Number(b.total_amount || 0) > 0
                  ? Number(b.total_amount)
                  : Number(b.price) * Number(b.number_of_rooms ?? b.number_of_beds ?? 1);
                const payStatus = b.payment_status || 'unpaid';
                const canPay = !['cancelled', 'rejected'].includes(b.booking_status) && !['paid', 'refunded', 'partial_refund'].includes(payStatus);

                return (
                  <div
                    key={b.id}
                    className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={getAssetUrl(b.hostel_image)}
                        alt={b.hostel_name}
                        className="w-20 h-20 rounded-2xl object-cover shrink-0"
                      />
                      <div>
                        <Link to={`/hostels/${b.hostel_id}`} className="font-bold text-lg text-[#20002E] hover:text-[#FF4B2B]">
                          {b.hostel_name}
                        </Link>
                        <p className="text-xs text-[#888888] flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FF4B2B]" />
                          {b.locality}, {b.city}
                        </p>
                        <p className="text-xs font-semibold text-[#333333] mt-1.5 flex flex-wrap items-center gap-2">
                          <span>{b.room_type}</span> &bull;
                          <span>{b.number_of_rooms ?? b.number_of_beds} rooms</span> &bull;
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#FF4B2B]" /> {b.check_in}
                            {b.check_out ? ` to ${b.check_out}` : ''}
                          </span> &bull;
                          <span className="font-bold text-[#20002E]">₹{payable.toLocaleString('en-IN')}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${badgeClass(b.booking_status)}`}>
                        {b.booking_status}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${badgeClass(payStatus)}`}>
                        Pay: {payStatus.replace('_', ' ')}
                      </span>
                      {canPay && (
                        <Link
                          to={`/checkout/${b.id}`}
                          className="px-4 py-1.5 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white text-xs font-bold flex items-center gap-1 shadow-orange-glow"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Pay Now
                        </Link>
                      )}
                      {(b.booking_status === 'pending' || b.booking_status === 'approved') && (
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="px-3.5 py-1.5 rounded-full border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payment History */}
        <div>
          <h2 className="text-xl font-extrabold text-[#20002E] mb-4 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#FF4B2B]" /> Payment History
          </h2>
          {payments.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-[#E6E6FA] text-sm text-[#888888]">
              No payment transactions yet.
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#E6E6FA] shadow-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8F7FC] text-xs uppercase text-[#888888]">
                  <tr>
                    <th className="p-4">Hostel</th>
                    <th className="p-4">Order / Payment ID</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Refund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F8F7FC]">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-4 font-bold text-[#20002E]">{p.hostel_name}</td>
                      <td className="p-4 text-xs font-mono text-[#888888]">
                        <div>{p.razorpay_order_id}</div>
                        {p.razorpay_payment_id && <div className="text-[#20002E]">{p.razorpay_payment_id}</div>}
                      </td>
                      <td className="p-4 font-bold">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${badgeClass(p.payment_status)}`}>
                          {p.payment_status}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-[#888888]">
                        {p.refund_id ? `₹${Number(p.refund_amount).toLocaleString('en-IN')} (${p.refund_id})` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
