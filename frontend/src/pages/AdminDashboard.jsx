import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, Building2, Clock, CalendarCheck, ShieldCheck } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [cityStats, setCityStats] = useState([]);

  const dashboardVoiceCommands = useMemo(() => [
    { patterns: ['manage users', 'users and roles', 'user roles', 'all users'], route: '/admin/users' },
    { patterns: ['hostel pending', 'pending hostel', 'pending approvals', 'approve hostels', 'hostel approvals', 'manage hostels', 'admin hostels'], route: '/admin/hostels' },
    { patterns: ['manage bookings', 'all bookings', 'booking list', 'admin bookings'], route: '/admin/bookings' },
    { patterns: ['payments and payouts', 'payments payouts', 'payments', 'payouts', 'admin payments'], route: '/admin/payments' },
    { patterns: ['notifications and broadcast', 'notifications broadcast', 'broadcast', 'announcements', 'admin notifications'], route: '/admin/notifications' },
  ].map((command) => ({
    patterns: command.patterns,
    description: `Open ${command.patterns[0]}`,
    handler: () => navigate(command.route),
  })), [navigate]);
  useVoiceCommands(dashboardVoiceCommands);

  useEffect(() => {
    api.get('/admin/dashboard.php').then((res) => {
      if (res.data.success) {
        setStats(res.data.stats || {});
        setCityStats(res.data.city_stats || []);
      }
    }).catch(() => {});
  }, []);

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-gradient-to-r from-[#20002E] to-[#3c0057] text-white rounded-3xl p-6 sm:p-8 mb-8 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase font-bold text-purple-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#FF4B2B]" /> Admin Control Center
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">HostelSaathi Platform Overview</h1>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
          {[
            { label: 'Total Users', value: stats.total_users ?? 0, icon: Users },
            { label: 'Students / Pros', value: stats.total_students ?? 0, icon: Users },
            { label: 'Hostel Owners', value: stats.total_owners ?? 0, icon: Users },
            { label: 'Total Hostels', value: stats.total_hostels ?? 0, icon: Building2 },
            { label: 'Pending Approvals', value: stats.pending_approvals ?? 0, icon: Clock },
            { label: 'Total Bookings', value: stats.total_bookings ?? 0, icon: CalendarCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card">
                <Icon className="w-5 h-5 text-[#FF4B2B] mb-2" />
                <p className="text-2xl font-extrabold text-[#20002E]">{item.value}</p>
                <p className="text-[11px] font-semibold text-[#888888]">{item.label}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Link to="/admin/users" className="p-6 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-[#20002E] shadow-card">
            Manage Users &amp; Roles &rarr;
          </Link>
          <Link to="/admin/hostels" className="p-6 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-[#20002E] shadow-card">
            Approve &amp; Manage Hostels ({stats.pending_approvals ?? 0} pending) &rarr;
          </Link>
          <Link to="/admin/bookings" className="p-6 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-[#20002E] shadow-card">
            Manage All Bookings &rarr;
          </Link>
          <Link to="/admin/payments" className="p-6 rounded-3xl bg-[#20002E] text-white hover:bg-[#35004d] font-bold shadow-card">
            Payments &amp; Payouts &rarr;
          </Link>
          <Link to="/admin/notifications" className="p-6 rounded-3xl bg-white border border-[#E6E6FA] hover:border-[#FF4B2B] font-bold text-[#20002E] shadow-card">
            Notifications &amp; Broadcast &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
          <h2 className="text-lg font-extrabold text-[#20002E] mb-4">Listings by City</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {cityStats.map((c) => (
              <div key={c.city} className="p-4 rounded-2xl bg-[#F8F7FC] flex items-center justify-between">
                <span className="font-bold text-sm text-[#20002E]">{c.city}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF4B2B] text-white text-xs font-bold">{c.hostel_count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
