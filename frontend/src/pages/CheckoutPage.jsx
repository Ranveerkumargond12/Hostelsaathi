import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, CreditCard, Calendar, BedDouble, ArrowLeft, Lock } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { loadRazorpayScript } from '../utils/razorpay';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function CheckoutPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useVoiceCommands([
    { patterns: ['pay', 'payment karo', 'pay now', 'pay kar', 'भुगतान', 'पेमेंट करो'], handler: () => { if (!processing) handlePayNow(); }, description: 'Pay Now' },
    { patterns: ['my bookings', 'booking dekho', 'back', 'wapas', 'bookings'], handler: () => navigate('/my-bookings'), description: 'My Bookings' },
  ]);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/payments/payment-status.php?booking_id=${bookingId}`);
      if (res.data.success) {
        setBooking(res.data.payment);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to load booking payment details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [bookingId, showToast]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handlePayNow = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const orderRes = await api.post('/payments/create-order.php', { booking_id: Number(bookingId) });
      if (!orderRes.data.success) {
        throw new Error(orderRes.data.message || 'Could not create order');
      }

      const order = orderRes.data;

      if (order.demo_mode || order.sandbox) {
        const verifyRes = await api.post('/payments/verify-payment.php', {
          razorpay_order_id: order.order_id,
          action: 'demo_pay',
          payment_method: 'demo',
        });
        if (verifyRes.data.success) {
          showToast('Demo payment successful!', 'success');
          navigate(`/payment-success?booking_id=${bookingId}&payment_id=${encodeURIComponent(verifyRes.data.payment_id)}`);
        } else {
          navigate(`/payment-failed?booking_id=${bookingId}&reason=${encodeURIComponent(verifyRes.data.message || 'Demo payment failed')}`);
        }
        return;
      }

      const loaded = await loadRazorpayScript();

      if (!loaded || !window.Razorpay) {
        showToast('Razorpay Checkout script failed to load.', 'error');
        await api.post('/payments/verify-payment.php', {
          razorpay_order_id: order.order_id,
          action: 'failed',
          reason: 'Razorpay Checkout script failed to load.',
        });
        navigate(`/payment-failed?booking_id=${bookingId}&reason=${encodeURIComponent('Razorpay Checkout script failed to load.')}`);
        return;
      }

      const options = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'HostelSaathi',
        description: `${order.hostel_name} - ${order.room_type}`,
        order_id: order.order_id,
        prefill: order.prefill,
        theme: { color: '#FF4B2B' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify-payment.php', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (verifyRes.data.success) {
              navigate(`/payment-success?booking_id=${bookingId}&payment_id=${encodeURIComponent(response.razorpay_payment_id)}`);
            } else {
              navigate(`/payment-failed?booking_id=${bookingId}&reason=${encodeURIComponent(verifyRes.data.message || 'Verification failed')}`);
            }
          } catch (err) {
            navigate(`/payment-failed?booking_id=${bookingId}&reason=${encodeURIComponent(err.response?.data?.message || 'Signature verification failed')}`);
          }
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/verify-payment.php', {
              razorpay_order_id: order.order_id,
              action: 'failed',
              reason: 'Payment cancelled by user in Razorpay Checkout.',
            }).catch(() => {});
            setProcessing(false);
            showToast('Payment cancelled.', 'info');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        const desc = resp?.error?.description || 'Payment failed';
        await api.post('/payments/verify-payment.php', {
          razorpay_order_id: order.order_id,
          action: 'failed',
          reason: desc,
        }).catch(() => {});
        navigate(`/payment-failed?booking_id=${bookingId}&reason=${encodeURIComponent(desc)}`);
      });
      rzp.open();
    } catch (err) {
      showToast(err.response?.data?.message || err.message || 'Payment initiation failed.', 'error');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto px-4 py-12">
          <div className="h-72 rounded-3xl bg-white animate-pulse border border-[#E6E6FA]" />
        </div>
      </MainLayout>
    );
  }

  if (!booking) {
    return (
      <MainLayout>
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <p className="text-xl font-bold text-[#20002E] mb-4">Booking not found</p>
          <Link to="/my-bookings" className="px-6 py-2.5 rounded-full bg-[#FF4B2B] text-white font-bold text-sm">
            My Bookings
          </Link>
        </div>
      </MainLayout>
    );
  }

  const isPaid = booking.booking_payment_status === 'paid' || booking.payment_status === 'paid';
  const isCancelled = ['cancelled', 'rejected'].includes(booking.booking_status);

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <button
          onClick={() => navigate('/my-bookings')}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#20002E] mb-5 hover:text-[#FF4B2B]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Bookings
        </button>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E6FA] shadow-card space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-[#F8F7FC] pb-4">
            <div>
              <p className="text-xs font-bold uppercase text-[#FF4B2B]">Booking Summary &amp; Checkout</p>
              <h1 className="text-2xl font-extrabold text-[#20002E] mt-1">{booking.hostel_name}</h1>
              <p className="text-xs text-[#888888]">{booking.locality}, {booking.city}</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold capitalize bg-[#F8F7FC] text-[#20002E]">
              Booking #{bookingId}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-4 rounded-2xl bg-[#F8F7FC]">
              <p className="text-xs text-[#888888] flex items-center gap-1"><BedDouble className="w-3.5 h-3.5 text-[#FF4B2B]" /> Room &amp; Occupants</p>
              <p className="font-bold text-[#20002E] mt-1">{booking.room_type} ({booking.number_of_rooms ?? booking.number_of_beds} rooms)</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F8F7FC]">
              <p className="text-xs text-[#888888] flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#FF4B2B]" /> Check-in</p>
              <p className="font-bold text-[#20002E] mt-1">{booking.check_in}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F8F7FC]">
              <p className="text-xs text-[#888888] flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#FF4B2B]" /> Check-out</p>
              <p className="font-bold text-[#20002E] mt-1">{booking.check_out || 'Flexible Monthly'}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#20002E] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-purple-200 uppercase font-bold">Total Payable Amount</p>
              <p className="text-3xl font-extrabold mt-0.5">₹{Number(booking.total_amount || 0).toLocaleString('en-IN')}</p>
              <p className="text-xs text-purple-200 mt-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF4B2B]" />
                Secured by Razorpay Standard Checkout (HMAC-SHA256 Verified)
              </p>
            </div>

            {isPaid ? (
              <span className="px-5 py-2.5 rounded-full bg-emerald-500 text-white text-sm font-bold">
                Payment Completed
              </span>
            ) : isCancelled ? (
              <span className="px-5 py-2.5 rounded-full bg-red-500/20 text-red-200 text-sm font-bold">
                Booking {booking.booking_status}
              </span>
            ) : (
              <button
                onClick={handlePayNow}
                disabled={processing}
                className="px-7 py-3.5 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-extrabold text-sm shadow-orange-glow flex items-center gap-2 disabled:opacity-60 transition"
              >
                <CreditCard className="w-4 h-4" />
                {processing ? 'Processing Payment...' : 'Pay Now'}
              </button>
            )}
          </div>

          <p className="text-xs text-[#888888] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#20002E]" />
            Platform collects payment securely on behalf of HostelSaathi. Owner payout is released after booking approval.
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
