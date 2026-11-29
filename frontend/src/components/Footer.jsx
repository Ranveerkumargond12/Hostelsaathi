import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import Logo from './Logo';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();
  const cities = ['Delhi', 'Mumbai', 'Bengaluru', 'Pune', 'Hyderabad', 'Chennai', 'Jaipur', 'Kolkata'];

  return (
    <footer className="bg-[#20002E] text-purple-100 pt-14 pb-24 md:pb-10 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <Logo to="/home" light />
          <p className="mt-4 text-sm text-purple-200/80 leading-relaxed">
            India&apos;s Voice-First, Multilingual Hostel Discovery &amp; Booking Platform for students and working professionals.
          </p>
          <p className="mt-3 text-xs text-amber-300/90 bg-white/5 px-3 py-2 rounded-xl">
            {t('common.demoNotice')}
          </p>
        </div>

        <div>
          <h4 className="text-white font-bold mb-4">Quick Links</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/home" className="hover:text-[#FF4B2B] transition">Home</Link></li>
            <li><Link to="/explore" className="hover:text-[#FF4B2B] transition">Explore Hostels</Link></li>
            <li><Link to="/about" className="hover:text-[#FF4B2B] transition">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-[#FF4B2B] transition">Contact Us</Link></li>
            <li><Link to="/register" className="hover:text-[#FF4B2B] transition">List Your Hostel</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold mb-4">Popular Cities</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {cities.map((c) => (
              <Link
                key={c}
                to={`/explore?city=${encodeURIComponent(c)}`}
                className="hover:text-[#FF4B2B] transition"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-white font-bold mb-4">Contact Details</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FF4B2B] shrink-0" />
              India
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#FF4B2B] shrink-0" />
              +91 98000 00001
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#FF4B2B] shrink-0" />
              support@hostelsaathi.in
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-purple-300">
        <p>&copy; {new Date().getFullYear()} HostelSaathi. All rights reserved.</p>
        <div className="flex items-center gap-5">
          <Link to="/about" className="hover:text-white">Privacy Policy</Link>
          <Link to="/about" className="hover:text-white">Terms &amp; Conditions</Link>
        </div>
      </div>
    </footer>
  );
}
