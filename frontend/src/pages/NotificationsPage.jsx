import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  BellRing,
  BellOff,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';
import {
  isPushSupported,
  subscribeBrowserPush,
  unsubscribeBrowserPush,
} from '../utils/pushNotifications';

const CATEGORY_TABS = [
  { key: 'all', label: 'All' },
  { key: 'booking_submitted', label: 'Booking Submitted' },
  { key: 'booking_approved', label: 'Approved' },
  { key: 'payment_success', label: 'Payments' },
  { key: 'refund_completed', label: 'Refunds' },
  { key: 'announcement', label: 'Announcements' },
];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { fetchNotifications, markOneNotificationRead, markAllNotificationsRead, deleteNotification } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [typeFilter, setTypeFilter] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const [pushConfig, setPushConfig] = useState({ push_enabled: false, subscribed_count: 0 });
  const [pushBusy, setPushBusy] = useState(false);

  const loadPage = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications/list.php', {
        params: {
          page,
          limit: 12,
          type: typeFilter,
          unread_only: unreadOnly ? 1 : 0,
        },
      });
      if (res.data.success) {
        setItems(res.data.notifications || []);
        setTotalPages(res.data.total_pages || 1);
        setTotal(res.data.total || 0);
        setUnreadCount(res.data.unread_count || 0);
      }
    } catch {
      showToast('Failed to load notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, unreadOnly, showToast]);

  const loadPushConfig = useCallback(async () => {
    try {
      const res = await api.get('/notifications/push-config.php');
      if (res.data.success) {
        setPushConfig(res.data);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  useEffect(() => {
    loadPushConfig();
  }, [loadPushConfig]);

  const handleOpenNotification = async (n) => {
    if (!Number(n.is_read)) {
      await markOneNotificationRead(n.id);
      setItems((prev) => prev.map((row) => (row.id === n.id ? { ...row, is_read: 1 } : row)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    if (n.action_url && n.action_url !== '/notifications') {
      navigate(n.action_url);
    }
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead();
    loadPage();
    showToast('All notifications marked as read.', 'success');
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id);
      loadPage();
      showToast('Notification deleted.', 'info');
    } catch {
      showToast('Failed to delete notification.', 'error');
    }
  };

  useVoiceCommands([
    {
      patterns: ['mark all', 'read all', 'sab padh', 'सभी पढ़ें'],
      handler: () => handleMarkAll(),
      description: 'Mark All Read',
    },
    {
      patterns: ['unread', 'unread only', 'na padha', 'अपठित'],
      handler: () => { setUnreadOnly((u) => !u); setPage(1); },
      description: 'Toggle Unread Only',
    },
    ...CATEGORY_TABS.map((tab) => ({
      patterns: [tab.label.toLowerCase()],
      handler: () => { setTypeFilter(tab.key); setPage(1); },
      description: tab.label,
      hiddenFromPanel: tab.key === 'booking_submitted' || tab.key === 'announcement',
    })),
    {
      patterns: ['next page', 'agla page', 'अगला पेज'],
      handler: () => setPage((p) => Math.min(totalPages, p + 1)),
      description: 'Next Page',
      hiddenFromPanel: true,
    },
    {
      patterns: ['previous page', 'pichla page', 'पिछला पेज'],
      handler: () => setPage((p) => Math.max(1, p - 1)),
      description: 'Previous Page',
      hiddenFromPanel: true,
    },
  ]);

  const handleEnablePush = async () => {
    setPushBusy(true);
    try {
      await subscribeBrowserPush();
      showToast('Browser push notifications enabled!', 'success');
      loadPushConfig();
    } catch (err) {
      showToast(err.message || 'Could not enable push notifications.', 'error');
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    setPushBusy(true);
    try {
      await unsubscribeBrowserPush();
      showToast('Browser push notifications disabled.', 'info');
      loadPushConfig();
    } catch {
      showToast('Failed to disable push notifications.', 'error');
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] flex items-center gap-2.5">
              <Bell className="w-7 h-7 text-[#FF4B2B]" /> Notification Center
            </h1>
            <p className="text-sm text-[#666666] mt-1">
              {total} total &middot; {unreadCount} unread
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPushSupported() && (
              pushConfig.subscribed_count > 0 ? (
                <button
                  onClick={handleDisablePush}
                  disabled={pushBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E6E6FA] bg-white text-xs font-bold text-[#20002E] hover:bg-[#F8F7FC] transition disabled:opacity-50"
                >
                  <BellOff className="w-4 h-4 text-[#888888]" /> Disable Push
                </button>
              ) : (
                <button
                  onClick={handleEnablePush}
                  disabled={pushBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#20002E] text-white text-xs font-bold hover:bg-[#35004d] transition disabled:opacity-50"
                >
                  <BellRing className="w-4 h-4 text-[#FF4B2B]" /> Enable Browser Push
                </button>
              )
            )}

            <button
              onClick={handleMarkAll}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF4B2B] text-white text-xs font-bold hover:bg-[#e53e20] transition disabled:opacity-40"
            >
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setTypeFilter(tab.key);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  typeFilter === tab.key
                    ? 'bg-[#20002E] text-white'
                    : 'bg-white border border-[#E6E6FA] text-[#555555] hover:border-[#FF4B2B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-[#20002E] cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => {
                setUnreadOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#FF4B2B]"
            />
            Unread only
          </label>
        </div>

        {/* Notification List */}
        <div className="bg-white rounded-3xl border border-[#E6E6FA] shadow-card overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#888888]">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <Bell className="w-10 h-10 text-[#CCCCCC] mx-auto mb-3" />
              <p className="text-sm font-bold text-[#20002E]">No notifications found</p>
              <p className="text-xs text-[#888888] mt-1">Updates about your bookings, payments, and announcements appear here.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#F0EEF8]">
              {items.map((n) => {
                const unread = !Number(n.is_read);
                return (
                  <div
                    key={n.id}
                    className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition ${
                      unread ? 'bg-[#FFF7F5]' : 'bg-white hover:bg-[#F8F7FC]'
                    }`}
                  >
                    <div
                      onClick={() => handleOpenNotification(n)}
                      className="flex-1 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        {unread && <span className="w-2 h-2 rounded-full bg-[#FF4B2B]" />}
                        <span className="px-2 py-0.5 rounded-full bg-[#E6E6FA] text-[#20002E] text-[10px] font-bold uppercase tracking-wide">
                          {(n.notification_type || 'general').replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-[#888888]">
                          {new Date(n.created_at).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-[#20002E] flex items-center gap-1.5">
                        {n.title}
                        {n.action_url && n.action_url !== '/notifications' && (
                          <ExternalLink className="w-3.5 h-3.5 text-[#FF4B2B]" />
                        )}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#444444] mt-1">{n.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {unread && (
                        <button
                          onClick={async () => {
                            await markOneNotificationRead(n.id);
                            loadPage();
                            fetchNotifications();
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#E6E6FA] text-[#20002E] text-[11px] font-bold hover:bg-[#d8d8f5]"
                        >
                          Read
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(n.id)}
                        title="Delete notification"
                        className="p-2 rounded-full text-[#888888] hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <p className="text-xs text-[#666666]">
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-2 rounded-full bg-white border border-[#E6E6FA] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-2 rounded-full bg-white border border-[#E6E6FA] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
