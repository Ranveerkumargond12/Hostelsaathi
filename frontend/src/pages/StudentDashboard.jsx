import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, Heart, Bell, User, ArrowRight } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function StudentDashboard() {
  const { user, notifications, unreadCount } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    api.get('/bookings/list.php').then((res) => {
      if (res.data.success) setBookings(res.data.bookings || []);
    }).catch(() => {});
    api.get('/favorites/list.php').then((res) => {
      if (res.data.success) setFavorites(res.data.favorites || []);
    }).catch(() => {});
  }, []);

  useVoiceCommands([
    { patterns: ['find hostel', 'hostel dhundo', 'explore', 'khojo', 'खोजो'], handler: () => navigate('/explore'), description: 'Find Hostels' },
    { patterns: ['my booking', 'booking', 'meri booking', 'बुकिंग'], handler: () => navigate('/my-bookings'), description: 'My Bookings' },
    { patterns: ['saved', 'favourite', 'pasand', 'पसंद'], handler: () => navigate('/saved-hostels'), description: 'Saved Hostels' },
    { patterns: ['notification', 'suchna', 'सूचना'], handler: () => navigate('/notifications'), description: 'Notifications' },
    { patterns: ['profile', 'account', 'setting', 'अकाउंट'], handler: () => navigate('/profile'), description: 'Account Settings' },
  ]);

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-gradient-to-r from-[#20002E] to-[#3c0057] text-white rounded-3xl p-6 sm:p-8 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-purple-200 font-bold">Student Dashboard</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Welcome, {user?.full_name}!</h1>
            <p className="text-sm text-purple-200 mt-1">{user?.email} &bull; {user?.phone}</p>
          </div>
          <Link
            to="/explore"
            className="px-6 py-3 rounded-full bg-[#FF4B2B] text-white font-bold text-sm shadow-orange-glow w-fit flex items-center gap-2"
          >
            Find Hostels <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <Link to="/my-bookings" className="bg-white p-6 rounded-3xl border border-[#E6E6FA] shadow-card hover:border-[#FF4B2B] transition">
            <CalendarCheck className="w-7 h-7 text-[#FF4B2B] mb-3" />
            <p className="text-2xl font-extrabold text-[#20002E]">{bookings.length}</p>
            <p className="text-xs font-semibold text-[#888888]">My Bookings</p>
          </Link>
          <Link to="/saved-hostels" className="bg-white p-6 rounded-3xl border border-[#E6E6FA] shadow-card hover:border-[#FF4B2B] transition">
            <Heart className="w-7 h-7 text-[#FF4B2B] mb-3" />
            <p className="text-2xl font-extrabold text-[#20002E]">{favorites.length}</p>
            <p className="text-xs font-semibold text-[#888888]">Saved Hostels</p>
          </Link>
          <div className="bg-white p-6 rounded-3xl border border-[#E6E6FA] shadow-card">
            <Bell className="w-7 h-7 text-[#FF4B2B] mb-3" />
            <p className="text-2xl font-extrabold text-[#20002E]">{unreadCount}</p>
            <p className="text-xs font-semibold text-[#888888]">Unread Notifications</p>
          </div>
          <Link to="/profile" className="bg-white p-6 rounded-3xl border border-[#E6E6FA] shadow-card hover:border-[#FF4B2B] transition">
            <User className="w-7 h-7 text-[#FF4B2B] mb-3" />
            <p className="text-lg font-extrabold text-[#20002E] capitalize">{user?.role}</p>
            <p className="text-xs font-semibold text-[#888888]">Account Settings</p>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg text-[#20002E]">Recent Booking Requests</h2>
              <Link to="/my-bookings" className="text-xs font-bold text-[#FF4B2B]">View All</Link>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm text-[#888888]">No booking requests yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.slice(0, 4).map((b) => (
                  <div key={b.id} className="p-3.5 rounded-2xl bg-[#F8F7FC] flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-[#20002E]">{b.hostel_name}</p>
                      <p className="text-xs text-[#888888]">{b.room_type} &bull; Check-in: {b.check_in}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold capitalize bg-[#E6E6FA] text-[#20002E]">
                      {b.booking_status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
            <h2 className="font-bold text-lg text-[#20002E] mb-4">Recent Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#888888]">No notifications yet.</p>
            ) : (
              <div className="space-y-3">
                {notifications.slice(0, 4).map((n) => (
                  <div key={n.id} className="p-3.5 rounded-2xl bg-[#F8F7FC]">
                    <p className="font-bold text-xs text-[#20002E]">{n.title}</p>
                    <p className="text-xs text-[#888888] mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
