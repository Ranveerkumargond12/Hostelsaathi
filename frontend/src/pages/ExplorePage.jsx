import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Mic, SlidersHorizontal, RotateCcw } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import HostelCard from '../components/HostelCard';
import VoiceSearchModal from '../components/VoiceSearchModal';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

const FACILITY_OPTIONS = ['AC', 'Wi-Fi', 'Food', 'Laundry', 'Gym', 'Parking', 'CCTV', 'Security', 'Attached Bathroom'];
const ROOM_TYPES = ['Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing'];

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    city: searchParams.get('city') || '',
    locality: searchParams.get('locality') || '',
    gender: searchParams.get('gender') || '',
    room_type: searchParams.get('room_type') || '',
    max_price: searchParams.get('max_price') || '',
    min_rating: searchParams.get('min_rating') || '',
    available_only: searchParams.get('available_only') === '1',
    facilities: searchParams.get('facilities') ? searchParams.get('facilities').split(',') : [],
    sort: searchParams.get('sort') || 'recent',
  });

  const [hostels, setHostels] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [voiceOpen, setVoiceOpen] = useState(false);
  // Dynamic cities & localities from DB
  const [dbCities, setDbCities] = useState([]);
  const [dbLocalities, setDbLocalities] = useState([]);

  // Fetch cities & localities from backend once
  useEffect(() => {
    api.get('/hostels/cities.php').then((res) => {
      if (res.data.success) {
        setDbCities(res.data.cities || []);
        setDbLocalities(res.data.localities || []);
      }
    }).catch(() => {});
  }, []);

  // ── Voice Commands — dynamically built from DB cities, localities & hostels ──
  const cityCommands = dbCities.map((city) => ({
    patterns: [city.toLowerCase(), city],
    handler: () => setFilters((f) => ({ ...f, city })),
    description: `City: ${city}`,
  }));

  const localityCommands = dbLocalities.map((loc) => ({
    patterns: [loc.toLowerCase(), loc],
    handler: () => setFilters((f) => ({ ...f, locality: loc })),
    description: `Area: ${loc}`,
    hiddenFromPanel: true,
  }));

  const hostelCommands = hostels.map((h) => ({
    patterns: [h.hostel_name.toLowerCase()],
    handler: () => navigate(`/hostels/${h.id}`),
    description: `Open ${h.hostel_name}`,
    hiddenFromPanel: true,
  }));

  const roomTypeCommands = ROOM_TYPES.map((rt) => ({
    patterns: [rt.toLowerCase(), rt.split(' ')[0].toLowerCase()],
    handler: () => setFilters((f) => ({ ...f, room_type: rt })),
    description: rt,
    hiddenFromPanel: true,
  }));

  const extractCardIndex = (lower) => {
    if (/(star|rating|स्टार|रेटिंग)/i.test(lower)) return -1;
    const wordMap = [
      [/\b(first|1st|pehla|pahla|पहला)\b/i, 1],
      [/\b(second|2nd|doosra|dusra|दूसरा)\b/i, 2],
      [/\b(third|3rd|teesra|tisra|तीसरा)\b/i, 3],
      [/\b(fourth|4th|chautha|choutha|चौथा)\b/i, 4],
      [/\b(fifth|5th|paanchwa|panchva|पांचवा|पाँचवा)\b/i, 5],
      [/\b(sixth|6th|chhatha|छठा)\b/i, 6],
      [/\b(seventh|7th|saatwa|सातवां)\b/i, 7],
      [/\b(eighth|8th|aathwa|आठवां)\b/i, 8],
      [/\b(ninth|9th|nauwa|नौवां)\b/i, 9],
      [/\b(tenth|10th|daswa|दसवां)\b/i, 10],
    ];
    for (const [re, num] of wordMap) {
      if (re.test(lower)) return num - 1;
    }
    const m = lower.match(/\b([1-9]|[1-4]\d)(?:st|nd|rd|th)?\s*(?:number|no|hostel|room|view|details|kamra)?\b/i);
    if (m && /(open|view|details|number|no|hostel|room|kamra|kholo|खोलो|देखो|नंबर)/i.test(lower)) {
      return Number(m[1]) - 1;
    }
    return -1;
  };

  useVoiceCommands([
    // Gender / Hostel Type
    { patterns: ['boys', 'boys hostel', 'ladkon ka', 'लड़कों का', 'बॉयज'], handler: () => setFilters((f) => ({ ...f, gender: 'boys' })), description: 'Boys Hostel' },
    { patterns: ['girls', 'girls hostel', 'ladkiyon ka', 'लड़कियों का', 'गर्ल्स'], handler: () => setFilters((f) => ({ ...f, gender: 'girls' })), description: 'Girls Hostel' },
    { patterns: ['co-living', 'co living', 'coliving', 'mixed', 'कोलिविंग'], handler: () => setFilters((f) => ({ ...f, gender: 'co-living' })), description: 'Co-Living' },
    // ✅ Dynamic cities, localities, room types & hostel names from DB
    ...cityCommands,
    ...localityCommands,
    ...roomTypeCommands,
    ...hostelCommands,
    // ✅ Dynamic budget matcher (e.g. "under 6000", "5000 tak", "8000")
    {
      matcher: (_, lower) => /\b(2\d{3}|[3-9]\d{3}|1\d{4}|2[0-5]\d{3})\b/.test(lower) && /(under|below|max|budget|price|tak|ke andar|kam|₹|rs|rupee|\d{4,5})/.test(lower),
      handler: (spoken) => {
        const m = spoken.match(/\b(2\d{3}|[3-9]\d{3}|1\d{4}|2[0-5]\d{3})\b/);
        if (m) setFilters((f) => ({ ...f, max_price: m[1] }));
      },
      description: 'Budget Filter',
      hiddenFromPanel: true,
    },
    // ✅ Dynamic search query (e.g. "search Amity", "khojo BBD")
    {
      matcher: (_, lower) => /^(search|find|khojo|खोजो)\s+.{2,}/i.test(lower),
      handler: (spoken) => {
        const q = spoken.replace(/^(search|find|khojo|खोजो)\s+/i, '').trim();
        if (q) setFilters((f) => ({ ...f, q }));
      },
      description: 'Search Query',
      hiddenFromPanel: true,
    },
    // Facilities
    { patterns: ['ac', 'air condition', 'एसी'], handler: () => setFilters((f) => ({ ...f, facilities: f.facilities.includes('AC') ? f.facilities.filter((x) => x !== 'AC') : [...f.facilities, 'AC'] })), description: 'Toggle AC' },
    { patterns: ['wifi', 'wi-fi', 'internet', 'वाईफाई'], handler: () => setFilters((f) => ({ ...f, facilities: f.facilities.includes('Wi-Fi') ? f.facilities.filter((x) => x !== 'Wi-Fi') : [...f.facilities, 'Wi-Fi'] })), description: 'Toggle Wi-Fi' },
    { patterns: ['food', 'khana', 'mess', 'खाना'], handler: () => setFilters((f) => ({ ...f, facilities: f.facilities.includes('Food') ? f.facilities.filter((x) => x !== 'Food') : [...f.facilities, 'Food'] })), description: 'Toggle Food' },
    { patterns: ['gym', 'exercise', 'जिम'], handler: () => setFilters((f) => ({ ...f, facilities: f.facilities.includes('Gym') ? f.facilities.filter((x) => x !== 'Gym') : [...f.facilities, 'Gym'] })), description: 'Toggle Gym' },
    { patterns: ['parking', 'पार्किंग'], handler: () => setFilters((f) => ({ ...f, facilities: f.facilities.includes('Parking') ? f.facilities.filter((x) => x !== 'Parking') : [...f.facilities, 'Parking'] })), description: 'Toggle Parking' },
    // Sort
    { patterns: ['low price', 'sasta', 'kam daam', 'price low', 'सस्ता'], handler: () => setFilters((f) => ({ ...f, sort: 'price_asc' })), description: 'Sort: Low Price' },
    { patterns: ['high price', 'mehenga', 'price high', 'महंगा'], handler: () => setFilters((f) => ({ ...f, sort: 'price_desc' })), description: 'Sort: High Price' },
    { patterns: ['top rated', 'best rated', 'highest rating', 'best hostel', 'टॉप'], handler: () => setFilters((f) => ({ ...f, sort: 'rating' })), description: 'Sort: Top Rated' },
    { patterns: ['recent', 'naya', 'latest', 'नया'], handler: () => setFilters((f) => ({ ...f, sort: 'recent' })), description: 'Sort: Recent' },
    // Rating
    { patterns: ['four star', '4 star', '4 rating', 'char star', 'चार स्टार'], handler: () => setFilters((f) => ({ ...f, min_rating: '4' })), description: 'Min 4 Stars' },
    { patterns: ['four point five', '4.5 star', 'saadhe char', 'साढ़े चार'], handler: () => setFilters((f) => ({ ...f, min_rating: '4.5' })), description: 'Min 4.5 Stars' },
    // Available beds
    { patterns: ['available', 'bed available', 'khali', 'खाली'], handler: () => setFilters((f) => ({ ...f, available_only: !f.available_only })), description: 'Available Beds' },
    // Reset
    { patterns: ['reset', 'clear', 'sab hatao', 'filter hatao', 'रिसेट', 'क्लियर'], handler: () => resetFilters(), description: 'Reset Filters' },
    // Open any result by number (1st, 2nd, 3rd, 4th, ... Nth)
    {
      matcher: (_, lower) => {
        const idx = extractCardIndex(lower);
        return idx >= 0 && Boolean(hostels[idx]);
      },
      handler: (spoken) => {
        const idx = extractCardIndex(spoken.toLowerCase());
        if (idx >= 0 && hostels[idx]) navigate(`/hostels/${hostels[idx].id}`);
      },
      description: 'Open 1st/2nd/4th...',
    },
    // Voice search modal
    { patterns: ['voice search', 'awaz se khojo', 'आवाज से'], handler: () => setVoiceOpen(true), description: 'Voice Search' },
  ]);

  const fetchHostels = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeFilters.q) params.set('q', activeFilters.q);
      if (activeFilters.city) params.set('city', activeFilters.city);
      if (activeFilters.locality) params.set('locality', activeFilters.locality);
      if (activeFilters.gender) params.set('gender', activeFilters.gender);
      if (activeFilters.room_type) params.set('room_type', activeFilters.room_type);
      if (activeFilters.max_price) params.set('max_price', activeFilters.max_price);
      if (activeFilters.min_rating) params.set('min_rating', activeFilters.min_rating);
      if (activeFilters.available_only) params.set('available_only', '1');
      if (activeFilters.facilities.length > 0) params.set('facilities', activeFilters.facilities.join(','));
      if (activeFilters.sort) params.set('sort', activeFilters.sort);

      const res = await api.get(`/search/hostels.php?${params.toString()}`);
      if (res.data.success) {
        setHostels(res.data.hostels || []);
      }
    } catch {
      showToast('Failed to fetch hostels.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchHostels(filters);
  }, [filters, fetchHostels]);

  useEffect(() => {
    if (!user) return;
    api.get('/favorites/list.php').then((res) => {
      if (res.data.success) {
        setFavoriteIds(new Set((res.data.favorites || []).map((f) => Number(f.id))));
      }
    }).catch(() => {});
  }, [user]);

  const toggleFacility = (fac) => {
    setFilters((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(fac)
        ? prev.facilities.filter((f) => f !== fac)
        : [...prev.facilities, fac],
    }));
  };

  const resetFilters = () => {
    const empty = {
      q: '',
      city: '',
      locality: '',
      gender: '',
      room_type: '',
      max_price: '',
      min_rating: '',
      available_only: false,
      facilities: [],
      sort: 'recent',
    };
    setFilters(empty);
    setSearchParams({});
  };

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
      } else {
        await api.post('/favorites/add.php', { hostel_id: hostelId });
        setFavoriteIds((prev) => new Set(prev).add(Number(hostelId)));
      }
    } catch {
      showToast('Could not update favourites.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Top Search & Voice Bar */}
        <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-card border border-[#E6E6FA] mb-8">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="flex-1 flex items-center gap-2.5 bg-[#F8F7FC] rounded-2xl px-4 py-3">
              <Search className="w-5 h-5 text-[#FF4B2B]" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                placeholder="Search hostel name, college, city or locality..."
                className="bg-transparent w-full text-sm focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setVoiceOpen(true)}
              className="px-5 py-3 rounded-2xl bg-[#20002E] hover:bg-[#35004d] text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <Mic className="w-4 h-4 text-[#FF4B2B]" />
              {t('home.voiceBtn')}
            </button>
            <select
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              className="px-4 py-3 rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] text-sm font-semibold text-[#20002E] focus:outline-none"
            >
              <option value="recent">Recently Added</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3 space-y-6 bg-white rounded-3xl p-6 shadow-card border border-[#E6E6FA] h-fit">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#20002E] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#FF4B2B]" />
                Filters
              </h3>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-[#FF4B2B] flex items-center gap-1 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">City</label>
              <select
                value={filters.city}
                onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2.5 text-sm"
              >
                <option value="">All Cities</option>
                {dbCities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Locality</label>
              <input
                type="text"
                value={filters.locality}
                onChange={(e) => setFilters({ ...filters, locality: e.target.value })}
                placeholder="e.g. Gomti Nagar"
                className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Hostel Type</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['boys', 'girls', 'co-living'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setFilters({ ...filters, gender: filters.gender === g ? '' : g })}
                    className={`py-2 rounded-xl text-xs font-bold capitalize border transition ${
                      filters.gender === g
                        ? 'bg-[#FF4B2B] text-white border-[#FF4B2B]'
                        : 'bg-[#F8F7FC] text-[#20002E] border-[#E6E6FA]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Room Type</label>
              <select
                value={filters.room_type}
                onChange={(e) => setFilters({ ...filters, room_type: e.target.value })}
                className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2.5 text-sm"
              >
                <option value="">Any Room Type</option>
                {ROOM_TYPES.map((rt) => (
                  <option key={rt} value={rt}>{rt}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">
                Max Monthly Rent {filters.max_price ? `(₹${filters.max_price})` : ''}
              </label>
              <input
                type="range"
                min="3000"
                max="20000"
                step="500"
                value={filters.max_price || 20000}
                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                className="w-full accent-[#FF4B2B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Min Rating</label>
              <select
                value={filters.min_rating}
                onChange={(e) => setFilters({ ...filters, min_rating: e.target.value })}
                className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2.5 text-sm"
              >
                <option value="">Any Rating</option>
                <option value="4">4.0+ Stars</option>
                <option value="4.5">4.5+ Stars</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-[#20002E] cursor-pointer">
              <input
                type="checkbox"
                checked={filters.available_only}
                onChange={(e) => setFilters({ ...filters, available_only: e.target.checked })}
                className="accent-[#FF4B2B] w-4 h-4"
              />
              Available Beds Only
            </label>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-2">Facilities</label>
              <div className="flex flex-wrap gap-1.5">
                {FACILITY_OPTIONS.map((fac) => {
                  const active = filters.facilities.includes(fac);
                  return (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => toggleFacility(fac)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                        active
                          ? 'bg-[#20002E] text-white'
                          : 'bg-[#F8F7FC] text-[#333333] border border-[#E6E6FA]'
                      }`}
                    >
                      {fac}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Results Grid */}
          <div className="lg:col-span-9">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-[#888888]">
                Showing <span className="text-[#20002E] font-bold">{hostels.length}</span> hostels
              </p>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-80 rounded-3xl bg-white animate-pulse border border-[#E6E6FA]" />
                ))}
              </div>
            ) : hostels.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-[#E6E6FA] shadow-card">
                <p className="text-lg font-bold text-[#20002E] mb-2">{t('common.noResults')}</p>
                <p className="text-sm text-[#888888] mb-6">
                  Try widening your budget or clearing some facility filters.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-6 py-2.5 rounded-full bg-[#FF4B2B] text-white font-bold text-sm"
                >
                  {t('common.resetFilters')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {hostels.map((h, idx) => (
                  <HostelCard
                    key={h.id}
                    hostel={h}
                    indexNumber={idx + 1}
                    isFavorite={favoriteIds.has(Number(h.id))}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <VoiceSearchModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onSearch={(parsed, raw) => {
          setFilters((prev) => ({
            ...prev,
            q: parsed.q || '',
            city: parsed.city || '',
            gender: parsed.gender || '',
            max_price: parsed.max_price || '',
            room_type: parsed.room_type || '',
            facilities: parsed.facilities || [],
          }));
          showToast(`Voice search: "${raw}"`, 'info');
        }}
      />
    </MainLayout>
  );
}
