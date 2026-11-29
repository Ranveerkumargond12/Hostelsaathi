import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';

export default function PaymentSuccessPage() {
  const [params] = useSearchParams();
  const bookingId = params.get('booking_id');
  const paymentId = params.get('payment_id');

  return (
    <MainLayout>
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 border border-[#E6E6FA] shadow-card text-center space-y-4">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
          <h1 className="text-2xl font-extrabold text-[#20002E]">Payment Verified &amp; Confirmed!</h1>
          <p className="text-sm text-[#888888]">
            Your payment for Booking #{bookingId || '—'} has been verified by our server.
          </p>
          {paymentId && (
            <div className="p-3 rounded-2xl bg-[#F8F7FC] text-xs font-mono text-[#20002E]">
              Payment ID: {paymentId}
            </div>
          )}
          <div className="pt-3 flex justify-center gap-3">
            <Link to="/my-bookings" className="px-6 py-3 rounded-full bg-[#FF4B2B] text-white font-bold text-sm shadow-orange-glow">
              View My Bookings
            </Link>
            <Link to="/explore" className="px-6 py-3 rounded-full bg-[#F8F7FC] text-[#20002E] font-bold text-sm">
              Explore More
            </Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
