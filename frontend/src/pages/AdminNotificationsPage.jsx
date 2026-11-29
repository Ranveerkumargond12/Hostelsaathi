import React, { useState, useEffect, useCallback } from 'react';
import { Megaphone, Bell, Mail, Smartphone, AlertTriangle, Send } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function AdminNotificationsPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({});
  const [failedLogs, setFailedLogs] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [users, setUsers] = useState([]);

  const [audience, setAudience] = useState('students');
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sendEmail, setSendEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/notifications.php');
      if (res.data.success) {
        setSummary(res.data.summary || {});
        setFailedLogs(res.data.failed_logs || []);
        setAnnouncements(res.data.announcements || []);
        setUsers(res.data.users || []);
      }
    } catch {
      showToast('Failed to load notification stats.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleUser = (id) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/admin/notifications.php', {
        audience,
        user_ids: audience === 'selected' ? selectedUserIds : [],
        title,
        message,
        send_email: sendEmail,
      });
      if (res.data.success) {
        showToast(res.data.message || 'Announcement sent!', 'success');
        setTitle('');
        setMessage('');
        setSelectedUserIds([]);
        loadData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send announcement.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] flex items-center gap-2.5">
            <Megaphone className="w-7 h-7 text-[#FF4B2B]" /> Notifications &amp; Announcements
          </h1>
          <p className="text-sm text-[#666666] mt-1">
            Broadcast platform announcements and monitor multi-channel delivery health.
          </p>
        </div>

        {/* Delivery Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card">
            <Bell className="w-5 h-5 text-[#FF4B2B] mb-2" />
            <p className="text-2xl font-extrabold text-[#20002E]">{summary.total_notifications ?? 0}</p>
            <p className="text-xs font-semibold text-[#888888]">Total In-App ({summary.unread_notifications ?? 0} unread)</p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card">
            <Mail className="w-5 h-5 text-blue-600 mb-2" />
            <p className="text-2xl font-extrabold text-[#20002E]">{summary.email_sent ?? 0}</p>
            <p className="text-xs font-semibold text-[#888888]">
              Emails Sent ({summary.email_failed ?? 0} failed, {summary.email_skipped ?? 0} skipped)
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card">
            <Smartphone className="w-5 h-5 text-green-600 mb-2" />
            <p className="text-2xl font-extrabold text-[#20002E]">{summary.active_push_subs ?? 0}</p>
            <p className="text-xs font-semibold text-[#888888]">
              Active Push Subs ({summary.push_sent ?? 0} sent, {summary.push_failed ?? 0} failed)
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card">
            <AlertTriangle className="w-5 h-5 text-amber-500 mb-2" />
            <p className="text-2xl font-extrabold text-[#20002E]">{failedLogs.length}</p>
            <p className="text-xs font-semibold text-[#888888]">Recent Failed Deliveries</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Send Announcement Form */}
          <form onSubmit={handleSend} className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card space-y-4">
            <h2 className="text-lg font-extrabold text-[#20002E]">Send Announcement</h2>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Target Audience</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#E6E6FA] text-sm focus:outline-none focus:border-[#FF4B2B]"
              >
                <option value="students">All Students &amp; Professionals</option>
                <option value="owners">All Hostel Owners</option>
                <option value="all">All Non-Admin Users</option>
                <option value="selected">Selected Users</option>
              </select>
            </div>

            {audience === 'selected' && (
              <div className="max-h-40 overflow-y-auto border border-[#E6E6FA] rounded-2xl p-3 space-y-1.5">
                {users.map((u) => (
                  <label key={u.id} className="flex items-center gap-2 text-xs text-[#20002E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedUserIds.includes(u.id)}
                      onChange={() => toggleUser(u.id)}
                      className="accent-[#FF4B2B]"
                    />
                    <span className="font-semibold">{u.full_name}</span>
                    <span className="text-[#888888]">({u.role} &middot; {u.email})</span>
                  </label>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Title</label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Monsoon Safety & Maintenance Notice"
                className="w-full px-4 py-2.5 rounded-2xl border border-[#E6E6FA] text-sm focus:outline-none focus:border-[#FF4B2B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Message</label>
              <textarea
                required
                minLength={5}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write the announcement details..."
                className="w-full px-4 py-2.5 rounded-2xl border border-[#E6E6FA] text-sm focus:outline-none focus:border-[#FF4B2B]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#20002E] cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="accent-[#FF4B2B]"
              />
              Also send via SMTP Email (if configured)
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF4B2B] text-white text-sm font-bold hover:bg-[#e53e20] transition disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Announcement'}
            </button>
          </form>

          {/* Recent Announcements */}
          <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
            <h2 className="text-lg font-extrabold text-[#20002E] mb-4">Recent Announcements</h2>
            {loading ? (
              <p className="text-sm text-[#888888]">Loading...</p>
            ) : announcements.length === 0 ? (
              <p className="text-sm text-[#888888]">No announcements sent yet.</p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {announcements.map((a) => (
                  <div key={a.id} className="p-3.5 rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA]">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="px-2 py-0.5 rounded-full bg-[#20002E] text-white font-bold uppercase text-[10px]">
                        {a.target_audience} ({a.recipient_count})
                      </span>
                      <span className="text-[#888888]">{new Date(a.created_at).toLocaleString('en-IN')}</span>
                    </div>
                    <p className="font-bold text-sm text-[#20002E]">{a.title}</p>
                    <p className="text-xs text-[#444444] mt-1">{a.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Failed Delivery Logs */}
        <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
          <h2 className="text-lg font-extrabold text-[#20002E] mb-4">Failed Email &amp; Push Delivery Attempts</h2>
          {failedLogs.length === 0 ? (
            <p className="text-sm text-[#888888]">No failed delivery attempts recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6E6FA] text-[#888888]">
                    <th className="py-2 pr-4">Channel</th>
                    <th className="py-2 pr-4">User / Recipient</th>
                    <th className="py-2 pr-4">Subject</th>
                    <th className="py-2 pr-4">Error</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEF8]">
                  {failedLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-4 font-bold uppercase text-[#20002E]">{l.channel}</td>
                      <td className="py-2.5 pr-4">{l.full_name || l.recipient}</td>
                      <td className="py-2.5 pr-4">{l.subject}</td>
                      <td className="py-2.5 pr-4 text-red-600">{l.error_message}</td>
                      <td className="py-2.5 text-[#888888]">{new Date(l.created_at).toLocaleString('en-IN')}</td>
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
