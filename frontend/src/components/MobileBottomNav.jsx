import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, Heart, CalendarCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MobileBottomNav() {
  const location = useLocation();
  const { user } = useAuth();

  const items = [
    { to: '/home', icon: Home, label: 'Home' },
    { to: '/explore', icon: Compass, label: 'Explore' },
    { to: '/saved-hostels', icon: Heart, label: 'Saved' },
    { to: '/my-bookings', icon: CalendarCheck, label: 'Bookings' },
    {
      to: user
        ? user.role === 'admin'
          ? '/admin'
          : user.role === 'owner'
          ? '/owner'
          : '/dashboard'
        : '/login',
      icon: User,
      label: user ? 'Account' : 'Login',
    },
  ];

  return (
    <nav className="md:hidden fixed bottom-3 left-4 right-4 z-40 bg-[#20002E] text-white rounded-full px-4 py-2.5 shadow-2xl border border-purple-900/50 flex items-center justify-around">
      {items.map((item) => {
        const active = location.pathname === item.to;
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-full transition ${
              active ? 'text-[#FF4B2B]' : 'text-purple-200 hover:text-white'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-semibold">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
