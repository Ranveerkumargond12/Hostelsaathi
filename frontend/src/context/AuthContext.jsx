import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api, { setCsrfToken } from '../services/api';

const AuthContext = createContext(null);

const POLL_INTERVAL_MS = 30_000; // 30s polling for unread count

export function AuthProvider({ children }) {
  const [user, setUser]               = useState(null);
  const [loading, setLoading]         = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const pollTimerRef = useRef(null);
  const authRevisionRef = useRef(0);

  // Lightweight unread-count poll — does NOT re-fetch full list
  const pollUnreadCount = useCallback(async () => {
    try {
      const res = await api.get('/notifications/unread-count.php');
      if (res.data.success) {
        const newCount = res.data.unread_count || 0;
        // Only refetch full list when count changes
        setUnreadCount((prev) => {
          if (prev !== newCount) {
            fetchNotifications();
          }
          return newCount;
        });
      }
    } catch {
      // Ignore — user may have logged out
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications/list.php', { params: { page: 1, limit: 20 } });
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unread_count || 0);
      }
    } catch {
      // Ignore unauthenticated polling
    }
  }, []);

  const startPolling = useCallback(() => {
    if (pollTimerRef.current) return;
    pollTimerRef.current = setInterval(pollUnreadCount, POLL_INTERVAL_MS);
  }, [pollUnreadCount]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const revision = authRevisionRef.current;
    try {
      const res = await api.get('/auth/profile.php');
      if (revision !== authRevisionRef.current) return;
      if (res.data.csrf_token) setCsrfToken(res.data.csrf_token);
      if (res.data.authenticated && res.data.user) {
        setUser(res.data.user);
        fetchNotifications();
        startPolling();
      } else {
        setUser(null);
        setNotifications([]);
        setUnreadCount(0);
        stopPolling();
      }
    } catch {
      if (revision !== authRevisionRef.current) return;
      setUser(null);
      setNotifications([]);
      setUnreadCount(0);
      stopPolling();
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications, startPolling, stopPolling]);

  useEffect(() => {
    refreshProfile();
    const handleUnauthorized = () => {
      setUser(null);
      setNotifications([]);
      setUnreadCount(0);
      setCsrfToken('');
      stopPolling();
    };
    window.addEventListener('hs:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('hs:unauthorized', handleUnauthorized);
      stopPolling();
    };
  }, [refreshProfile, stopPolling]);

  const login = async (identifier, password) => {
    const res = await api.post('/auth/login.php', { identifier, password });
    if (res.data.success) {
      authRevisionRef.current += 1;
      setUser(res.data.user);
      fetchNotifications();
      startPolling();
    }
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register.php', payload);
    if (res.data.success) {
      authRevisionRef.current += 1;
      setUser(res.data.user);
      fetchNotifications();
      startPolling();
    }
    return res.data;
  };

  const verifyOtpLogin = async ({ phone, otp, preferred_language = 'en' }) => {
    const res = await api.post('/auth/otp-verify.php', { phone, otp, preferred_language });
    if (res.data.success) {
      authRevisionRef.current += 1;
      setUser(res.data.user);
      fetchNotifications();
      startPolling();
    }
    return res.data;
  };

  const logout = async () => {
    authRevisionRef.current += 1;
    try {
      await api.post('/auth/logout.php');
    } finally {
      setUser(null);
      setNotifications([]);
      setUnreadCount(0);
      setCsrfToken('');
      stopPolling();
    }
  };

  // Mark a single notification as read (by id)
  const markOneNotificationRead = useCallback(async (id) => {
    try {
      await api.post('/notifications/mark-read.php', { id });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore
    }
  }, []);

  // Mark all as read (legacy + new)
  const markAllNotificationsRead = useCallback(async () => {
    try {
      await api.post('/notifications/mark-all-read.php');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  }, []);

  // Legacy alias used in existing components
  const markNotificationsRead = useCallback(async (id = 0) => {
    if (id > 0) {
      await markOneNotificationRead(id);
    } else {
      await markAllNotificationsRead();
    }
  }, [markOneNotificationRead, markAllNotificationsRead]);

  const deleteNotification = useCallback(async (id) => {
    await api.post('/notifications/delete.php', { id });
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        verifyOtpLogin,
        logout,
        refreshProfile,
        notifications,
        unreadCount,
        fetchNotifications,
        markNotificationsRead,
        markOneNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
