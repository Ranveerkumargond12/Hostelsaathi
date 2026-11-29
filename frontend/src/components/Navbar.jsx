import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Bell,
  MessageSquare,
  Globe,
  LogOut,
  LayoutDashboard,
  Heart,
  User as UserIcon,
  CheckCheck,
  ExternalLink,
  Mic,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useVoiceCommandRegistry } from '../context/VoiceCommandContext';

export default function Navbar() {
  const {
    user,
    logout,
    notifications,
    unreadCount,
    markNotificationsRead,
    markOneNotificationRead,
  } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const voiceRegistry = useVoiceCommandRegistry();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showMenu, setShowMenu]     = useState(false);
  const navigate  = useNavigate();
  const location  = useLocation();
  const notifsRef = useRef(null);
  const menuRef   = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target)) setShowNotifs(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'owner' ? '/owner' : '/dashboard';

  const handleLogout = async () => {
    await logout();
    setShowMenu(false);
    navigate('/login');
  };

  const navLinkClass = (path) =>
    `text-sm font-semibold transition ${
      location.pathname === path ? 'text-[#FF4B2B]' : 'text-[#333333] hover:text-[#FF4B2B]'
    }`;

  const handleNotifClick = async (n) => {
    if (!Number(n.is_read)) {
      await markOneNotificationRead(n.id);
    }
    setShowNotifs(false);
    if (n.action_url && n.action_url !== '/notifications') {
      navigate(n.action_url);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E6E6FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Logo to="/home" />
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/home"    className={navLinkClass('/home')}>{t('nav.home')}</Link>
            <Link to="/explore" className={navLinkClass('/explore')}>{t('nav.explore')}</Link>
            <Link to="/about"   className={navLinkClass('/about')}>{t('nav.about')}</Link>
            <Link to="/contact" className={navLinkClass('/contact')}>{t('nav.contact')}</Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language selector */}
          <div className="relative flex items-center bg-[#F8F7FC] border border-[#E6E6FA] rounded-full px-2.5 py-1.5">
            <Globe className="w-4 h-4 text-[#20002E] mr-1.5 shrink-0" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Select Language"
              className="bg-transparent text-xs font-semibold text-[#20002E] focus:outline-none cursor-pointer"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>{lang.native}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => navigate('/explore')}
            className="w-9 h-9 rounded-full bg-[#F8F7FC] hover:bg-[#E6E6FA] flex items-center justify-center text-[#20002E] transition"
            title={t('nav.explore')}
          >
            <Search className="w-4 h-4" />
          </button>

          {voiceRegistry && (
            <button
              type="button"
              onClick={voiceRegistry.togglePanel}
              className={`h-9 px-2.5 sm:px-3 rounded-full flex items-center gap-1.5 text-xs font-bold transition ${
                voiceRegistry.panelOpen
                  ? 'bg-[#FF4B2B] text-white shadow-orange-glow'
                  : 'bg-[#F8F7FC] hover:bg-[#E6E6FA] text-[#20002E]'
              }`}
              title="Voice Commands Menu"
              aria-label="Voice Commands Menu"
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Voice</span>
            </button>
          )}

          <Link
            to="/contact"
            className="hidden sm:flex w-9 h-9 rounded-full bg-[#F8F7FC] hover:bg-[#E6E6FA] items-center justify-center text-[#20002E] transition"
            title={t('nav.contact')}
          >
            <MessageSquare className="w-4 h-4" />
          </Link>

          {user ? (
            <>
              {/* ── Notifications Bell ── */}
              <div className="relative" ref={notifsRef}>
                <button
                  onClick={() => { setShowNotifs((v) => !v); setShowMenu(false); }}
                  className="w-9 h-9 rounded-full bg-[#F8F7FC] hover:bg-[#E6E6FA] flex items-center justify-center text-[#20002E] relative transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full bg-[#FF4B2B] text-white text-[10px] font-bold flex items-center justify-center px-0.5">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifs && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#E6E6FA] z-50 overflow-hidden">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#F0EEF8]">
                      <h4 className="font-bold text-sm text-[#20002E]">
                        Notifications
                        {unreadCount > 0 && (
                          <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[#FF4B2B] text-white text-[10px] font-bold">
                            {unreadCount}
                          </span>
                        )}
                      </h4>
                      <div className="flex items-center gap-3">
                        {unreadCount > 0 && (
                          <button
                            onClick={() => markNotificationsRead(0)}
                            className="text-xs text-[#FF4B2B] font-semibold hover:underline flex items-center gap-1"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> All read
                          </button>
                        )}
                        <Link
                          to="/notifications"
                          onClick={() => setShowNotifs(false)}
                          className="text-xs text-[#20002E] font-semibold hover:underline"
                        >
                          View all
                        </Link>
                      </div>
                    </div>

                    {/* List */}
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#F0EEF8]">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#888888] py-6 text-center">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => {
                          const unread = !Number(n.is_read);
                          return (
                            <button
                              key={n.id}
                              onClick={() => handleNotifClick(n)}
                              className={`w-full text-left px-4 py-3 transition ${
                                unread
                                  ? 'bg-[#FFF7F5] hover:bg-[#FEF0EC]'
                                  : 'hover:bg-[#F8F7FC]'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                {unread && (
                                  <span className="mt-1.5 w-2 h-2 shrink-0 rounded-full bg-[#FF4B2B]" />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className={`text-xs font-bold text-[#20002E] flex items-center gap-1 ${!unread ? 'ml-4' : ''}`}>
                                    {n.title}
                                    {n.action_url && n.action_url !== '/notifications' && (
                                      <ExternalLink className="w-3 h-3 text-[#FF4B2B] shrink-0" />
                                    )}
                                  </p>
                                  <p className={`text-[11px] text-[#555555] mt-0.5 line-clamp-2 ${!unread ? 'ml-4' : ''}`}>
                                    {n.message}
                                  </p>
                                  <p className={`text-[10px] text-[#AAAAAA] mt-1 ${!unread ? 'ml-4' : ''}`}>
                                    {new Date(n.created_at).toLocaleString('en-IN', {
                                      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                                    })}
                                  </p>
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Footer */}
                    <div className="px-4 py-2 border-t border-[#F0EEF8] text-center">
                      <Link
                        to="/notifications"
                        onClick={() => setShowNotifs(false)}
                        className="text-xs text-[#FF4B2B] font-bold hover:underline"
                      >
                        Open Notification Center →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* ── User Avatar Menu ── */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => { setShowMenu((v) => !v); setShowNotifs(false); }}
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#20002E] text-white text-xs font-semibold hover:bg-[#35004d] transition"
                >
                  <div className="w-7 h-7 rounded-full bg-[#FF4B2B] flex items-center justify-center text-white font-bold">
                    {user.full_name?.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline max-w-[100px] truncate">{user.full_name}</span>
                </button>

                {showMenu && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-[#E6E6FA] py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#F8F7FC]">
                      <p className="text-xs font-bold text-[#20002E] truncate">{user.full_name}</p>
                      <p className="text-[11px] text-[#888888] capitalize">{user.role}</p>
                    </div>
                    <Link to={dashboardPath} onClick={() => setShowMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#333333] hover:bg-[#F8F7FC]">
                      <LayoutDashboard className="w-4 h-4 text-[#FF4B2B]" /> {t('nav.dashboard')}
                    </Link>
                    <Link to="/notifications" onClick={() => setShowMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#333333] hover:bg-[#F8F7FC]">
                      <Bell className="w-4 h-4 text-[#FF4B2B]" />
                      Notifications
                      {unreadCount > 0 && (
                        <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#FF4B2B] text-white text-[10px] font-bold">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                    <Link to="/saved-hostels" onClick={() => setShowMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#333333] hover:bg-[#F8F7FC]">
                      <Heart className="w-4 h-4 text-[#FF4B2B]" /> {t('nav.saved')}
                    </Link>
                    <Link to="/profile" onClick={() => setShowMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#333333] hover:bg-[#F8F7FC]">
                      <UserIcon className="w-4 h-4 text-[#FF4B2B]" /> {t('nav.profile')}
                    </Link>
                    <button onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">
                      <LogOut className="w-4 h-4" /> {t('nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link to="/login"
                className="px-4 py-2 rounded-full text-xs font-bold text-[#20002E] hover:bg-[#E6E6FA] transition">
                {t('nav.login')}
              </Link>
              <Link to="/register"
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#FF4B2B] text-white hover:bg-[#e63e20] shadow-orange-glow transition">
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
