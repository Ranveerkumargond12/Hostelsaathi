import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mic,
  Search,
  MapPin,
  IndianRupee,
  ChevronLeft,
  ChevronRight,
  Globe,
  ShieldCheck,
  Sparkles,
  Scale,
  CalendarCheck,
  Star,
} from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import HostelCard from '../components/HostelCard';
import VoiceSearchModal from '../components/VoiceSearchModal';
import api, { getAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function HomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [hostels, setHostels] = useState([]);
  const [cities, setCities] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [cityInput, setCityInput] = useState('');
  const [localityInput, setLocalityInput] = useState('');
  const [budgetInput, setBudgetInput] = useState('');

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const res = await api.get('/hostels/list.php?limit=12');
        if (res.data.success) {
          setHostels(res.data.hostels || []);
          setCities(res.data.cities || []);
        }
        if (user) {
          const favRes = await api.get('/favorites/list.php');
          if (favRes.data.success) {
            setFavoriteIds(new Set((favRes.data.favorites || []).map((f) => Number(f.id))));
          }
        }
      } catch {
        showToast('Could not load hostels. Ensure PHP API is running.', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, [user, showToast]);

  const featured = hostels.filter((h) => Number(h.is_featured) === 1).slice(0, 5);
  const recommended = hostels.slice(0, 8);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (cityInput) params.set('city', cityInput);
    if (localityInput) params.set('locality', localityInput);
    if (budgetInput) params.set('max_price', budgetInput);
    navigate(`/explore?${params.toString()}`);
  };

  const handleVoiceResult = (parsed, rawText) => {
    const params = new URLSearchParams();
    if (parsed.city) params.set('city', parsed.city);
    if (parsed.gender) params.set('gender', parsed.gender);
    if (parsed.max_price) params.set('max_price', parsed.max_price);
    if (parsed.room_type) params.set('room_type', parsed.room_type);
    if (parsed.facilities?.length) params.set('facilities', parsed.facilities.join(','));
    if (parsed.q) params.set('q', parsed.q);
    showToast(`Voice query: "${rawText}"`, 'info');
    navigate(`/explore?${params.toString()}`);
  };

  useVoiceCommands([
    {
      patterns: ['voice search', 'awaz se khojo', 'आवाज से'],
      handler: () => setVoiceOpen(true),
      description: 'Voice Search',
    },
    {
      patterns: ['explore', 'find hostel', 'sabhi hostel', 'खोजो'],
      handler: () => navigate('/explore'),
      description: 'Explore Hostels',
    },
    ...(cities || []).map((c) => {
      const name = typeof c === 'string' ? c : (c?.city_name || '');
      return {
        patterns: name ? [name.toLowerCase()] : [],
        handler: () => { if (name) navigate(`/explore?city=${encodeURIComponent(name)}`); },
        description: `City: ${name}`,
        hiddenFromPanel: true,
      };
    }).filter((cmd) => cmd.patterns.length > 0),
    ...(hostels || []).map((h) => {
      const hName = h?.hostel_name || '';
      return {
        patterns: hName ? [hName.toLowerCase()] : [],
        handler: () => navigate(`/hostels/${h.id}`),
        description: hName,
        hiddenFromPanel: true,
      };
    }).filter((cmd) => cmd.patterns.length > 0),
  ]);

  const handleToggleFavorite = async (hostelId, currentlyFav) => {
    if (!user) {
      showToast('Please login to save hostels.', 'info');
      navigate('/login');
      return;
    }
    try {
      if (currentlyFav) {
        await api.post('/favorites/remove.php', { hostel_id: hostelId });
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          next.delete(Number(hostelId));
          return next;
        });
        showToast('Removed from saved hostels.', 'info');
      } else {
        await api.post('/favorites/add.php', { hostel_id: hostelId });
        setFavoriteIds((prev) => new Set(prev).add(Number(hostelId)));
        showToast('Saved to favourites!', 'success');
      }
    } catch {
      showToast('Failed to update favourite.', 'error');
    }
  };

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#20002E] via-[#2d0042] to-[#3c0057] text-white pt-10 pb-16 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 bg-[#FF4B2B]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-10">
            <div className="flex-1 text-center lg:text-left">
              <p className="text-xs sm:text-sm font-semibold text-[#E6E6FA] mb-2">
                {user ? `${t('home.welcome')}, ${user.full_name}!` : t('tagline')}
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-4">
                {t('home.heroTitle')}
              </h1>
              <p className="text-sm sm:text-base text-purple-200 max-w-xl mx-auto lg:mx-0 mb-8">
                {t('home.heroSubtitle')}
              </p>

              {/* Search Bar + Voice Button */}
              <form
                onSubmit={handleSearchSubmit}
                className="bg-white rounded-3xl p-3 shadow-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-[#333333]"
              >
                <div className="lg:col-span-3 flex items-center gap-2 bg-[#F8F7FC] rounded-2xl px-3.5 py-2.5">
                  <MapPin className="w-4 h-4 text-[#FF4B2B] shrink-0" />
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder={t('home.cityPlaceholder')}
                    className="bg-transparent w-full text-sm focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-3 flex items-center gap-2 bg-[#F8F7FC] rounded-2xl px-3.5 py-2.5">
                  <Search className="w-4 h-4 text-[#888888] shrink-0" />
                  <input
                    type="text"
                    value={localityInput}
                    onChange={(e) => setLocalityInput(e.target.value)}
                    placeholder={t('home.localityPlaceholder')}
                    className="bg-transparent w-full text-sm focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-3 flex items-center gap-2 bg-[#F8F7FC] rounded-2xl px-3.5 py-2.5">
                  <IndianRupee className="w-4 h-4 text-[#888888] shrink-0" />
                  <select
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="bg-transparent w-full text-sm focus:outline-none cursor-pointer"
                  >
                    <option value="">{t('home.budgetLabel')}</option>
                    <option value="5000">Under ₹5,000</option>
                    <option value="7000">Under ₹7,000</option>
                    <option value="10000">Under ₹10,000</option>
                    <option value="15000">Under ₹15,000</option>
                  </select>
                </div>
                <div className="lg:col-span-3 flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-bold text-sm py-3 px-4 rounded-2xl shadow-orange-glow transition"
                  >
                    {t('home.searchBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceOpen(true)}
                    title={t('home.voiceBtn')}
                    className="w-11 h-11 rounded-2xl bg-[#20002E] hover:bg-[#35004d] text-white flex items-center justify-center shrink-0 transition"
                  >
                    <Mic className="w-5 h-5 text-[#FF4B2B]" />
                  </button>
                </div>
              </form>
            </div>

            {/* Featured Hostel Carousel (Screen 1 inspired) */}
            {featured.length > 0 && (
              <div className="w-full lg:w-[420px] shrink-0">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-3 border border-white/15">
                  <div className="relative h-64 rounded-2xl overflow-hidden">
                    <img
                      src={getAssetUrl(featured[carouselIdx]?.primary_image)}
                      alt={featured[carouselIdx]?.hostel_name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#20002E]/90 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#FF4B2B] text-white text-xs font-bold">
                      {t('home.featuredTitle')}
                    </span>
                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                      <div>
                        <h3 className="font-bold text-lg leading-tight">
                          {featured[carouselIdx]?.hostel_name}
                        </h3>
                        <p className="text-xs text-purple-200">
                          {featured[carouselIdx]?.locality}, {featured[carouselIdx]?.city}
                        </p>
                      </div>
                      <Link
                        to={`/hostels/${featured[carouselIdx]?.id}`}
                        className="px-3.5 py-1.5 rounded-full bg-white text-[#20002E] text-xs font-bold hover:bg-[#FF4B2B] hover:text-white transition"
                      >
                        ₹{Number(featured[carouselIdx]?.monthly_rent).toLocaleString('en-IN')}
                      </Link>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 px-1">
                    <div className="flex items-center gap-1 text-xs text-amber-300 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-300" />
                      {featured[carouselIdx]?.avg_rating} &bull; {featured[carouselIdx]?.city}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setCarouselIdx((i) => (i - 1 + featured.length) % featured.length)
                        }
                        className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setCarouselIdx((i) => (i + 1) % featured.length)}
                        className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Recommended Hostels */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#20002E]">
              {t('home.recommendedTitle')}
            </h2>
            <p className="text-sm text-[#888888]">
              Curated student-friendly stays with transparent pricing
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-bold text-[#FF4B2B] hover:underline whitespace-nowrap"
          >
            View All &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 rounded-3xl bg-white animate-pulse border border-[#E6E6FA]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommended.map((hostel) => (
              <HostelCard
                key={hostel.id}
                hostel={hostel}
                isFavorite={favoriteIds.has(Number(hostel.id))}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>

      {/* Popular Cities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">
          {t('home.popularCities')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {cities.map((c) => (
            <Link
              key={c.id}
              to={`/explore?city=${encodeURIComponent(c.city_name)}`}
              className="group relative h-32 rounded-2xl overflow-hidden shadow-card"
            >
              <img
                src={c.image_url}
                alt={c.city_name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#20002E]/90 via-[#20002E]/20 to-transparent" />
              <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                <p className="font-bold text-sm">{c.city_name}</p>
                <p className="text-[10px] text-purple-200 truncate">{c.state_name}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Why HostelSaathi? */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#E6E6FA] shadow-card">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] text-center mb-8">
            {t('home.whyTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Mic, title: 'Voice-Based Search', desc: 'Speak naturally in English or Hindi to find hostels instantly.' },
              { icon: Globe, title: 'Multilingual Interface', desc: 'Switch seamlessly across 8 Indian languages.' },
              { icon: IndianRupee, title: 'Affordable Stays', desc: 'Compare monthly rents with zero hidden brokerage.' },
              { icon: Scale, title: 'Easy Comparison', desc: 'Filter by facilities, room sharing, gender, and distance.' },
              { icon: ShieldCheck, title: 'Student-Friendly Platform', desc: 'Built for college students and young professionals.' },
              { icon: CalendarCheck, title: 'Convenient Booking Requests', desc: 'Track owner approvals and bed availability in real time.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-4 p-4 rounded-2xl bg-[#F8F7FC]">
                  <div className="w-11 h-11 rounded-2xl bg-[#FF4B2B]/10 text-[#FF4B2B] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#20002E] text-sm">{item.title}</h3>
                    <p className="text-xs text-[#888888] mt-1">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <VoiceSearchModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onSearch={handleVoiceResult}
      />
    </MainLayout>
  );
}
