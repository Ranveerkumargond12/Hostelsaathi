import React from 'react';
import { Home } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/home', light = false, size = 'md' }) {
  const iconSize = size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-9 h-9 rounded-xl';
  const textSize = size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <div
        className={`${iconSize} bg-[#FF4B2B] flex items-center justify-center shadow-orange-glow transition-transform group-hover:scale-105`}
      >
        <Home className="w-5 h-5 text-white" />
      </div>
      <div className="leading-tight">
        <span className={`${textSize} font-extrabold tracking-tight ${light ? 'text-white' : 'text-[#20002E]'}`}>
          Hostel<span className="text-[#FF4B2B]">Saathi</span>
        </span>
      </div>
    </Link>
  );
}
