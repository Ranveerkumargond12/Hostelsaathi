import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Star,
  Heart,
  GraduationCap,
  Bus,
  ShieldAlert,
  Users,
  Phone,
  BedDouble,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import FacilityIcon from '../components/FacilityIcon';
import HostelCard from '../components/HostelCard';
import api, { getAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function HostelDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [hostel, setHostel] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);

  // Booking form state
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [beds, setBeds] = useState(1);
  const [requirements, setRequirements] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/hostels/details.php?id=${id}`);
      if (res.data.success) {
        setHostel(res.data.hostel);
        setSimilar(res.data.similar || []);
        setIsFavorite(Boolean(res.data.is_favorite));
        if (res.data.hostel.rooms?.length > 0) {
          setSelectedRoomId(String(res.data.hostel.rooms[0].id));
        }
      }
    } catch {
      showToast('Could not load hostel details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (user?.phone) setContactPhone(user.phone);
  }, [user]);

  const selectedRoom =
    hostel?.rooms?.find((r) => String(r.id) === String(selectedRoomId)) || hostel?.rooms?.[0];

  const getRelativeDate = (daysAhead) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().split('T')[0];
  };

  useVoiceCommands([
    {
      patterns: ['save', 'favourite', 'favorite', 'unsave', 'pasand', 'सेव'],
      handler: () => { if (hostel) handleFavorite(); },
      description: isFavorite ? 'Unsave Hostel' : 'Save Hostel',
    },
    {
      patterns: ['next photo', 'agla photo', 'next image', 'अगला फोटो'],
      handler: () => {
        const total = hostel?.images?.length || 0;
        if (total > 1) setActiveImage((prev) => (prev + 1) % total);
      },
      description: 'Next Photo',
    },
    {
      patterns: ['previous photo', 'pichla photo', 'prev photo', 'पिछला फोटो'],
      handler: () => {
        const total = hostel?.images?.length || 0;
        if (total > 1) setActiveImage((prev) => (prev - 1 + total) % total);
      },
      description: 'Prev Photo',
    },
    ...(hostel?.rooms || []).map((r, idx) => ({
      patterns: [r.room_type.toLowerCase(), r.room_type.split(' ')[0].toLowerCase(), `room ${idx + 1}`, `kamra ${idx + 1}`],
      handler: () => { setSelectedRoomId(String(r.id)); showToast(`Selected ${r.room_type}`, 'info'); },
      description: r.room_type,
    })),
    {
      patterns: ['room details', 'kamra dekho', 'view room', 'कमरा देखो'],
      handler: () => { if (hostel && selectedRoom) navigate(`/hostels/${hostel.id}/rooms/${selectedRoom.id}`); },
      description: 'Room Details',
    },
    {
      patterns: ['today', 'aaj', 'आज'],
      handler: () => { const dt = getRelativeDate(0); setCheckIn(dt); showToast(`Check-in set to ${dt}`, 'info'); },
      description: 'Check-in Today',
      hiddenFromPanel: true,
    },
    {
      patterns: ['tomorrow', 'kal', 'कल'],
      handler: () => { const dt = getRelativeDate(1); setCheckIn(dt); showToast(`Check-in set to ${dt}`, 'info'); },
      description: 'Check-in Tomorrow',
      hiddenFromPanel: true,
    },
    {
      patterns: ['1 bed', 'one bed', 'ek bed', 'एक बेड'],
      handler: () => setBeds(1),
      description: '1 Bed',
      hiddenFromPanel: true,
    },
    {
      patterns: ['2 bed', 'two bed', 'do bed', 'दो बेड'],
      handler: () => setBeds(2),
      description: '2 Beds',
      hiddenFromPanel: true,
    },
    {
      patterns: ['3 bed', 'three bed', 'teen bed', 'तीन बेड'],
      handler: () => setBeds(3),
      description: '3 Beds',
      hiddenFromPanel: true,
    },
    {
      patterns: ['book', 'book now', 'booking karo', 'बुक करो', 'बुक'],
      handler: () => {
        if (!hostel || bookingSubmitting) return;
        if (!checkIn) {
          const dt = getRelativeDate(1);
          setCheckIn(dt);
          showToast(`Check-in set to tomorrow (${dt}). Say "Book now" again or click Book to confirm.`, 'info');
          return;
        }
        handleBooking({ preventDefault: () => {} });
      },
      description: 'Book Now',
    },
    ...(similar || []).map((s, idx) => ({
      patterns: [s.hostel_name.toLowerCase(), `similar ${idx + 1}`],
      handler: () => navigate(`/hostels/${s.id}`),
      description: s.hostel_name,
      hiddenFromPanel: true,
    })),
  ]);

  const handleFavorite = async () => {
    if (!user) {
      showToast('Please login to save hostels.', 'info');
      navigate('/login');
      return;
    }
    try {
      if (isFavorite) {
        await api.post('/favorites/remove.php', { hostel_id: hostel.id });
        setIsFavorite(false);
        showToast('Removed from saved hostels.', 'info');
      } else {
        await api.post('/favorites/add.php', { hostel_id: hostel.id });
        setIsFavorite(true);
        showToast('Added to saved hostels!', 'success');
      }
    } catch {
      showToast('Failed to update favourite.', 'error');
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast(t('booking.loginRequired'), 'info');
      navigate('/login');
      return;
    }
    if (!selectedRoom) {
      showToast('No rooms available for booking.', 'error');
      return;
    }
    setBookingSubmitting(true);
    try {
      const res = await api.post('/bookings/create.php', {
        hostel_id: hostel.id,
        room_id: selectedRoom.id,
        check_in: checkIn,
        check_out: checkOut,
        number_of_beds: Number(beds),
        special_requirements: requirements,
        contact_phone: contactPhone,
      });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        navigate(`/checkout/${res.data.booking_id}`);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Booking request failed.', 'error');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setReviewSubmitting(true);
    try {
      const res = await api.post('/reviews/create.php', {
        hostel_id: hostel.id,
        rating,
        review_text: reviewText,
      });
      if (res.data.success) {
        showToast('Review submitted!', 'success');
        setReviewText('');
        loadDetails();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit review.', 'error');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="h-96 rounded-3xl bg-white animate-pulse border border-[#E6E6FA]" />
        </div>
      </MainLayout>
    );
  }

  if (!hostel) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold text-[#20002E] mb-4">Hostel Not Found</h2>
          <Link to="/explore" className="px-6 py-3 rounded-full bg-[#FF4B2B] text-white font-bold">
            Explore Hostels
          </Link>
        </div>
      </MainLayout>
    );
  }

  const images = hostel.images?.length
    ? hostel.images
    : [{ id: 0, image_path: '' }];

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Top Image Hero (Screen 3 inspired) */}
        <div className="relative rounded-3xl overflow-hidden shadow-xl h-[320px] sm:h-[460px] mb-4 bg-[#20002E]">
          <img
            src={getAssetUrl(images[activeImage]?.image_path)}
            alt={hostel.hostel_name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#20002E]/85 via-transparent to-black/25" />

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center text-[#20002E] shadow hover:scale-105 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleFavorite}
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow hover:scale-105 transition"
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'fill-[#FF4B2B] text-[#FF4B2B]' : 'text-[#20002E]'}`} />
            </button>
          </div>

          <div className="absolute bottom-5 left-5 right-5 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-[#FF4B2B] text-white text-xs font-bold capitalize">
                  {hostel.gender_type} Hostel
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold">{hostel.hostel_name}</h1>
              <p className="text-sm text-purple-100 flex items-center gap-1.5 mt-1">
                <MapPin className="w-4 h-4 text-[#FF4B2B]" />
                {hostel.address}
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white/15 backdrop-blur px-4 py-2 rounded-2xl w-fit">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              <span className="font-extrabold text-lg">{Number(hostel.avg_rating || 4.5).toFixed(1)}</span>
              <span className="text-xs text-purple-200">({hostel.review_count} reviews)</span>
            </div>
          </div>
        </div>

        {/* Image Gallery Thumbnails */}
        {images.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-2 mb-8">
            {images.map((img, idx) => (
              <button
                key={img.id || idx}
                onClick={() => setActiveImage(idx)}
                className={`w-24 h-16 rounded-2xl overflow-hidden border-2 shrink-0 transition ${
                  activeImage === idx ? 'border-[#FF4B2B] scale-105' : 'border-transparent opacity-75'
                }`}
              >
                <img src={getAssetUrl(img.image_path)} alt="" loading="lazy" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-4">
          {/* Left Main Content */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview & Distance */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-[#E6E6FA]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="p-4 rounded-2xl bg-[#F8F7FC]">
                  <GraduationCap className="w-5 h-5 text-[#FF4B2B] mb-1.5" />
                  <p className="text-[11px] font-bold text-[#888888]">Nearby College</p>
                  <p className="text-sm font-bold text-[#20002E]">{hostel.nearby_college || 'City Centre'}</p>
                  <p className="text-xs text-[#FF4B2B] font-semibold">{hostel.distance_from_college || '1.0 km'}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8F7FC]">
                  <Bus className="w-5 h-5 text-[#FF4B2B] mb-1.5" />
                  <p className="text-[11px] font-bold text-[#888888]">Nearby Transport</p>
                  <p className="text-sm font-bold text-[#20002E]">{hostel.nearby_transport || 'Metro & Bus Stop'}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8F7FC]">
                  <Users className="w-5 h-5 text-[#FF4B2B] mb-1.5" />
                  <p className="text-[11px] font-bold text-[#888888]">Student Community</p>
                  <p className="text-sm font-bold text-[#20002E]">Active Study &amp; Peer Group</p>
                </div>
              </div>

              <h2 className="text-xl font-extrabold text-[#20002E] mb-2">About This Hostel</h2>
              <p className="text-sm text-[#333333] leading-relaxed">{hostel.description}</p>
            </div>

            {/* Facilities with Orange Icons */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-[#E6E6FA]">
              <h2 className="text-xl font-extrabold text-[#20002E] mb-4">Facilities &amp; Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {(hostel.facilities || []).map((fac) => (
                  <div key={fac.id} className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#F8F7FC]">
                    <div className="w-10 h-10 rounded-xl bg-[#FF4B2B]/15 text-[#FF4B2B] flex items-center justify-center shrink-0">
                      <FacilityIcon name={fac.facility_name} className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-[#20002E]">{fac.facility_name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rooms List */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-[#E6E6FA]">
              <h2 className="text-xl font-extrabold text-[#20002E] mb-4">Available Room Types</h2>
              <div className="space-y-4">
                {(hostel.rooms || []).map((rm) => (
                  <div
                    key={rm.id}
                    className={`p-5 rounded-2xl border-2 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      String(selectedRoom?.id) === String(rm.id)
                        ? 'border-[#FF4B2B] bg-[#FF4B2B]/5'
                        : 'border-[#E6E6FA] bg-[#F8F7FC]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-[#20002E] text-base">{rm.room_type}</h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-[#E6E6FA] text-[#20002E]">
                          {Number(rm.is_ac) ? 'AC' : 'Non-AC'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-[#E6E6FA] text-[#20002E]">
                          {rm.furnishing}
                        </span>
                      </div>
                      <p className="text-xs text-[#888888] mt-1">{rm.description}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs font-semibold text-[#333333]">
                        <span className="flex items-center gap-1">
                          <BedDouble className="w-4 h-4 text-[#FF4B2B]" />
                          {rm.available_beds} / {rm.capacity} beds available
                        </span>
                        {Number(rm.attached_bathroom) === 1 && (
                          <span className="flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Attached Bathroom
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <p className="text-xl font-extrabold text-[#20002E]">
                        ₹{Number(rm.price).toLocaleString('en-IN')}
                        <span className="text-xs font-normal text-[#888888]">/mo</span>
                      </p>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/hostels/${hostel.id}/rooms/${rm.id}`}
                          className="text-xs font-bold text-[#20002E] hover:text-[#FF4B2B] underline"
                        >
                          Room Page
                        </Link>
                        <button
                          type="button"
                          onClick={() => setSelectedRoomId(String(rm.id))}
                          className="px-4 py-2 rounded-full bg-[#20002E] text-white text-xs font-bold hover:bg-[#FF4B2B] transition"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hostel Rules */}
            {hostel.hostel_rules && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-[#E6E6FA]">
                <h2 className="text-xl font-extrabold text-[#20002E] mb-3 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-[#FF4B2B]" />
                  Hostel Rules
                </h2>
                <p className="text-sm text-[#333333] leading-relaxed">{hostel.hostel_rules}</p>
              </div>
            )}

            {/* Reviews */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-[#E6E6FA]">
              <h2 className="text-xl font-extrabold text-[#20002E] mb-4">
                Student Reviews ({hostel.reviews?.length || 0})
              </h2>

              <div className="space-y-4 mb-6">
                {hostel.reviews?.length === 0 ? (
                  <p className="text-sm text-[#888888]">No reviews yet.</p>
                ) : (
                  hostel.reviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-[#F8F7FC]">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-sm text-[#20002E]">{rev.full_name}</span>
                        <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="text-xs text-[#333333]">{rev.review_text}</p>
                    </div>
                  ))
                )}
              </div>

              {user && (
                <form onSubmit={handleReviewSubmit} className="border-t border-[#E6E6FA] pt-5 space-y-3">
                  <h3 className="text-sm font-bold text-[#20002E]">Write a Verified Review</h3>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share your experience (available for residents with an approved booking)..."
                    className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] p-3 text-sm focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-5 py-2.5 rounded-full bg-[#20002E] text-white text-xs font-bold hover:bg-[#35004d]"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right Prominent Orange Booking Panel (Screen 3 inspired) */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 bg-[#FF4B2B] text-white rounded-3xl p-6 sm:p-7 shadow-orange-glow">
              <div className="flex items-baseline justify-between mb-4 pb-4 border-b border-white/20">
                <div>
                  <p className="text-xs uppercase tracking-wider text-white/80 font-bold">
                    {t('booking.monthlyRent')}
                  </p>
                  <p className="text-3xl font-extrabold">
                    ₹{Number(selectedRoom?.price || hostel.monthly_rent).toLocaleString('en-IN')}
                    <span className="text-sm font-medium text-white/80">/mo</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-white/80 font-semibold">{t('booking.availableBeds')}</p>
                  <p className="text-xl font-extrabold">{selectedRoom?.available_beds ?? 0}</p>
                </div>
              </div>

              <form onSubmit={handleBooking} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold mb-1 text-white/90">
                    {t('booking.roomType')}
                  </label>
                  <select
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="w-full rounded-2xl bg-white text-[#20002E] px-3.5 py-2.5 text-sm font-bold focus:outline-none"
                  >
                    {(hostel.rooms || []).map((rm) => (
                      <option key={rm.id} value={rm.id}>
                        {rm.room_type} — ₹{Number(rm.price).toLocaleString('en-IN')} ({rm.available_beds} left)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1 text-white/90 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {t('booking.checkIn')}
                    </label>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="w-full rounded-2xl bg-white text-[#20002E] px-3 py-2.5 text-xs font-semibold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 text-white/90">Check-out (Opt.)</label>
                    <input
                      type="date"
                      min={checkIn || new Date().toISOString().split('T')[0]}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full rounded-2xl bg-white text-[#20002E] px-3 py-2.5 text-xs font-semibold focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1 text-white/90">
                      {t('booking.bedsCount')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, Number(selectedRoom?.available_beds || 1))}
                      value={beds}
                      onChange={(e) => setBeds(e.target.value)}
                      className="w-full rounded-2xl bg-white text-[#20002E] px-3.5 py-2.5 text-sm font-bold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 text-white/90">Phone</label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full rounded-2xl bg-white text-[#20002E] px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1 text-white/90">
                    {t('booking.requirements')}
                  </label>
                  <textarea
                    rows={2}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Veg meals, upper floor, etc."
                    className="w-full rounded-2xl bg-white text-[#20002E] px-3.5 py-2 text-sm focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={bookingSubmitting || !selectedRoom || Number(selectedRoom.available_beds) === 0}
                  className="w-full py-3.5 rounded-full bg-[#20002E] hover:bg-[#35004d] text-white font-extrabold text-sm shadow-xl transition disabled:opacity-60"
                >
                  {bookingSubmitting ? 'Submitting Request...' : t('booking.bookBtn')}
                </button>
              </form>

              <a
                href={`tel:${hostel.contact_phone || hostel.owner_phone}`}
                className="mt-3 w-full py-3 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <Phone className="w-4 h-4" />
                {t('booking.contactOwner')}: {hostel.contact_phone || hostel.owner_phone}
              </a>
            </div>
          </div>
        </div>

        {/* Similar Hostels */}
        {similar.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-extrabold text-[#20002E] mb-6">
              Similar Hostels in {hostel.city}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similar.map((s) => (
                <HostelCard key={s.id} hostel={s} />
              ))}
            </div>
          </section>
        )}
      </div>
    </MainLayout>
  );
}
