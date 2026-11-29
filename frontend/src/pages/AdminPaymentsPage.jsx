import React, { useState, useEffect, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState({});
  const [payments, setPayments] = useState([]);
  const [ownerBalances, setOwnerBalances] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [commissionInput, setCommissionInput] = useState('10');
  const [payoutRefMap, setPayoutRefMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/payments.php');
      if (res.data.success) {
        setStats(res.data.stats || {});
        setPayments(res.data.payments || []);
        setOwnerBalances(res.data.owner_balances || []);
        setPayouts(res.data.payouts || []);
        setCommissionInput(String(res.data.stats?.commission_percentage ?? 10));
      }
    } catch {
      showToast('Failed to load payment records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCommissionSave = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/payments.php', {
        action: 'update_commission',
        commission_percentage: Number(commissionInput),
      });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        loadData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update commission.', 'error');
    }
  };

  const handleProcessPayout = async (ownerId) => {
    const ref = (payoutRefMap[ownerId] || '').trim();
    if (ref.length < 3) {
      showToast('Enter a valid payout transaction reference (min 3 chars).', 'error');
      return;
    }
    try {
      const res = await api.post('/admin/process-payout.php', {
        owner_id: ownerId,
        payout_reference: ref,
      });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        setPayoutRefMap((prev) => ({ ...prev, [ownerId]: '' }));
        loadData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Payout failed.', 'error');
    }
  };

  const handleRefund = async (paymentId) => {
    if (!window.confirm('Record full refund for this payment?')) return;
    try {
      const res = await api.post('/admin/payments.php', {
        action: 'refund',
        payment_id: paymentId,
      });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        loadData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Refund failed.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E]">
            Payment &amp; Commission Management
          </h1>
          <form onSubmit={handleCommissionSave} className="flex items-center gap-2 bg-white p-2 rounded-full border border-[#E6E6FA]">
            <span className="text-xs font-bold text-[#20002E] pl-3">Commission %:</span>
            <input
              type="number"
              step="0.5"
              min="0"
              max="50"
              value={commissionInput}
              onChange={(e) => setCommissionInput(e.target.value)}
              className="w-20 rounded-full bg-[#F8F7FC] px-3 py-1 text-xs font-bold text-center"
            />
            <button type="submit" className="px-4 py-1.5 rounded-full bg-[#FF4B2B] text-white text-xs font-bold">
              Update
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Payments', value: stats.total_payments ?? 0 },
            { label: 'Successful Payments', value: stats.successful_payments ?? 0 },
            { label: 'Failed Payments', value: stats.failed_payments ?? 0 },
            { label: 'Refunds Count', value: stats.refunds_count ?? 0 },
            { label: 'Platform Commission', value: `₹${Number(stats.total_platform_commission ?? 0).toLocaleString('en-IN')}` },
            { label: 'Owner Payable Balance', value: `₹${Number(stats.owner_payable_balance ?? 0).toLocaleString('en-IN')}` },
            { label: 'Pending Payouts', value: `₹${Number(stats.pending_payouts ?? 0).toLocaleString('en-IN')}` },
            { label: 'Completed Payouts', value: `₹${Number(stats.completed_payouts ?? 0).toLocaleString('en-IN')}` },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card">
              <p className="text-xs font-semibold text-[#888888]">{c.label}</p>
              <p className="text-2xl font-extrabold text-[#20002E] mt-1">{c.value}</p>
            </div>
          ))}
        </div>

        {/* Owner Payable Balances */}
        <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
          <h2 className="text-lg font-extrabold text-[#20002E] mb-4">Owner Payable Balances &amp; Manual Payouts</h2>
          {loading ? (
            <p className="text-sm text-[#888888]">Loading...</p>
          ) : ownerBalances.length === 0 ? (
            <p className="text-sm text-[#888888]">No owner commission balances recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {ownerBalances.map((ob) => (
                <div key={ob.owner_id} className="p-4 rounded-2xl bg-[#F8F7FC] flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#20002E]">{ob.owner_name} ({ob.owner_email})</p>
                    <p className="text-xs text-[#888888]">
                      Eligible: <strong className="text-emerald-700">₹{Number(ob.eligible_balance).toLocaleString('en-IN')}</strong> &bull;
                      Pending Approval: ₹{Number(ob.pending_approval_balance).toLocaleString('en-IN')} &bull;
                      Paid: ₹{Number(ob.paid_total).toLocaleString('en-IN')}
                    </p>
                  </div>
                  {Number(ob.eligible_balance) > 0 && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Payout Ref (e.g. UTR12345)"
                        value={payoutRefMap[ob.owner_id] || ''}
                        onChange={(e) => setPayoutRefMap((prev) => ({ ...prev, [ob.owner_id]: e.target.value }))}
                        className="rounded-full bg-white border border-[#E6E6FA] px-3 py-1.5 text-xs"
                      />
                      <button
                        onClick={() => handleProcessPayout(ob.owner_id)}
                        className="px-4 py-1.5 rounded-full bg-[#20002E] text-white text-xs font-bold hover:bg-[#35004d]"
                      >
                        Process Payout
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All Payment Records */}
        <div className="bg-white rounded-3xl border border-[#E6E6FA] shadow-card overflow-x-auto">
          <h2 className="text-lg font-extrabold text-[#20002E] p-6 pb-2">Payment Records</h2>
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FC] text-xs uppercase text-[#888888]">
              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Hostel</th>
                <th className="p-4">Order / Payment</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F7FC]">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-bold text-[#20002E]">{p.student_name}</td>
                  <td className="p-4">{p.hostel_name}</td>
                  <td className="p-4 text-xs font-mono text-[#888888]">
                    <div>{p.razorpay_order_id}</div>
                    {p.razorpay_payment_id && <div className="text-[#20002E]">{p.razorpay_payment_id}</div>}
                  </td>
                  <td className="p-4 font-bold">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                  <td className="p-4 capitalize font-semibold">{p.payment_status}</td>
                  <td className="p-4">
                    {p.payment_status === 'paid' && (
                      <button
                        onClick={() => handleRefund(p.id)}
                        className="px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-bold hover:bg-purple-200"
                      >
                        Record Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Payout History */}
        <div className="bg-white rounded-3xl border border-[#E6E6FA] shadow-card overflow-x-auto">
          <h2 className="text-lg font-extrabold text-[#20002E] p-6 pb-2">Payout History</h2>
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FC] text-xs uppercase text-[#888888]">
              <tr>
                <th className="p-4">Owner</th>
                <th className="p-4">Reference</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Processed By</th>
                <th className="p-4">Paid At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F7FC]">
              {payouts.map((po) => (
                <tr key={po.id}>
                  <td className="p-4 font-bold text-[#20002E]">{po.owner_name}</td>
                  <td className="p-4 font-mono text-xs">{po.payout_reference}</td>
                  <td className="p-4 font-bold">₹{Number(po.amount).toLocaleString('en-IN')}</td>
                  <td className="p-4 text-xs text-[#888888]">{po.processed_by_name || 'Admin'}</td>
                  <td className="p-4 text-xs text-[#888888]">{po.paid_at || po.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </MainLayout>
  );
}
