import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Star, BedDouble } from 'lucide-react';
import { getAssetUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

export default function HostelCard({ hostel, isFavorite = false, onToggleFavorite, indexNumber = null }) {
  const { t } = useLanguage();
  const facilities = Array.isArray(hostel.facilities) ? hostel.facilities.slice(0, 3) : [];

  const genderBadge =
    hostel.gender_type === 'girls'
      ? 'bg-pink-100 text-pink-700'
      : hostel.gender_type === 'boys'
      ? 'bg-blue-100 text-blue-700'
      : 'bg-[#E6E6FA] text-[#20002E]';

  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-card hover:shadow-xl transition-all duration-300 border border-[#E6E6FA]/60 flex flex-col group">
      <div className="relative h-52 overflow-hidden">
        <img
          src={getAssetUrl(hostel.primary_image)}
          alt={hostel.hostel_name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#20002E]/60 via-transparent to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-2">
          {indexNumber !== null && (
            <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#FF4B2B] text-white shadow">
              #{indexNumber}
            </span>
          )}
          <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${genderBadge}`}>
            {hostel.gender_type}
          </span>
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleFavorite(hostel.id, isFavorite);
            }}
            aria-label="Toggle favorite"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow hover:scale-110 transition"
          >
            <Heart
              className={`w-4 h-4 ${
                isFavorite ? 'fill-[#FF4B2B] text-[#FF4B2B]' : 'text-[#333333]'
              }`}
            />
          </button>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
          <div className="flex items-center gap-1 bg-[#20002E]/80 backdrop-blur px-2.5 py-1 rounded-full text-xs font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{Number(hostel.avg_rating || 4.5).toFixed(1)}</span>
          </div>
          <div className="flex items-center gap-1 bg-white/95 text-[#20002E] px-2.5 py-1 rounded-full text-xs font-bold">
            <BedDouble className="w-3.5 h-3.5 text-[#FF4B2B]" />
            <span>
              {hostel.total_available_beds ?? 0} {t('home.bedsLeft')}
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="text-lg font-bold text-[#20002E] line-clamp-1">{hostel.hostel_name}</h3>
        </div>

        <p className="text-xs text-[#888888] flex items-center gap-1 mb-3">
          <MapPin className="w-3.5 h-3.5 text-[#FF4B2B] shrink-0" />
          <span className="truncate">
            {hostel.locality}, {hostel.city}
          </span>
        </p>

        {facilities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {facilities.map((fac) => (
              <span
                key={fac}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F8F7FC] text-[#20002E] border border-[#E6E6FA]"
              >
                {fac}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-[#F8F7FC] flex items-center justify-between">
          <div>
            <span className="text-xl font-extrabold text-[#20002E]">
              ₹{Number(hostel.monthly_rent).toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-[#888888]">{t('home.perMonth')}</span>
          </div>
          <Link
            to={`/hostels/${hostel.id}`}
            className="px-4 py-2 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white text-xs font-bold shadow-orange-glow transition"
          >
            {t('home.viewDetails')}
          </Link>
        </div>
      </div>
    </div>
  );
}
