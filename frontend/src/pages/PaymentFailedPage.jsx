import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';

export default function PaymentFailedPage() {
  const [params] = useSearchParams();
  const bookingId = params.get('booking_id');
  const reason = params.get('reason') || 'The payment could not be completed.';

  return (
    <MainLayout>
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 border border-[#E6E6FA] shadow-card text-center space-y-4">
          <XCircle className="w-16 h-16 text-red-500 mx-auto" />
          <h1 className="text-2xl font-extrabold text-[#20002E]">Payment Not Completed</h1>
          <p className="text-sm text-[#888888]">{reason}</p>
          <div className="pt-3 flex justify-center gap-3">
            {bookingId && (
              <Link
                to={`/checkout/${bookingId}`}
                className="px-6 py-3 rounded-full bg-[#FF4B2B] text-white font-bold text-sm shadow-orange-glow"
              >
                Retry Payment
              </Link>
            )}
            <Link to="/my-bookings" className="px-6 py-3 rounded-full bg-[#F8F7FC] text-[#20002E] font-bold text-sm">
              My Bookings
            </Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
