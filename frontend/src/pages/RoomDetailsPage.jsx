import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, BedDouble, Wind, Bath, CheckCircle2, MapPin } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api, { getAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function RoomDetailsPage() {
  const { id, roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [hostel, setHostel] = useState(null);
  const [room, setRoom] = useState(null);
  const [checkIn, setCheckIn] = useState('');
  const [roomCount, setRoomCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get(`/hostels/details.php?id=${id}`)
      .then((res) => {
        if (res.data.success) {
          setHostel(res.data.hostel);
          const found = (res.data.hostel.rooms || []).find((r) => String(r.id) === String(roomId));
          setRoom(found || null);
        }
      })
      .finally(() => setLoading(false));
  }, [id, roomId]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please login to book.', 'info');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/bookings/create.php', {
        hostel_id: hostel.id,
        room_id: room.id,
        check_in: checkIn,
        number_of_rooms: Number(roomCount),
        contact_phone: user.phone,
      });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        navigate(`/checkout/${res.data.booking_id}`);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Booking failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getRelativeDate = (daysAhead) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().split('T')[0];
  };

  useVoiceCommands([
    {
      patterns: ['back to hostel', 'hostel dekho', 'back', 'wapas', 'वापस'],
      handler: () => navigate(`/hostels/${id}`),
      description: 'Back to Hostel',
    },
    {
      patterns: ['today', 'aaj', 'आज'],
      handler: () => { const dt = getRelativeDate(0); setCheckIn(dt); showToast(`Check-in: ${dt}`, 'info'); },
      description: 'Today',
    },
    {
      patterns: ['tomorrow', 'kal', 'कल'],
      handler: () => { const dt = getRelativeDate(1); setCheckIn(dt); showToast(`Check-in: ${dt}`, 'info'); },
      description: 'Tomorrow',
    },
    { patterns: ['1 room', 'one room', 'ek room', 'एक कमरा'], handler: () => setRoomCount(1), description: '1 Room', hiddenFromPanel: true },
    { patterns: ['2 rooms', 'two rooms', 'do rooms', 'दो कमरे'], handler: () => setRoomCount(Math.min(2, Math.max(1, Number(room?.available_beds || 0)))), description: '2 Rooms', hiddenFromPanel: true },
    { patterns: ['3 rooms', 'three rooms', 'teen rooms', 'तीन कमरे'], handler: () => setRoomCount(Math.min(3, Math.max(1, Number(room?.available_beds || 0)))), description: '3 Rooms', hiddenFromPanel: true },
    {
      patterns: ['book', 'book now', 'booking karo', 'बुक करो', 'बुक'],
      handler: () => {
        if (!hostel || !room || submitting) return;
        if (!checkIn) {
          const dt = getRelativeDate(1);
          setCheckIn(dt);
          showToast(`Check-in set to tomorrow (${dt}). Say "Book now" again to confirm.`, 'info');
          return;
        }
        handleBook({ preventDefault: () => {} });
      },
      description: 'Book Now',
    },
  ]);

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-5xl mx-auto p-8">
          <div className="h-80 rounded-3xl bg-white animate-pulse" />
        </div>
      </MainLayout>
    );
  }

  if (!hostel || !room) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto p-16 text-center">
          <p className="text-xl font-bold text-[#20002E] mb-4">Room not found</p>
          <Link to={`/hostels/${id}`} className="px-6 py-2.5 rounded-full bg-[#FF4B2B] text-white font-bold">
            Back to Hostel
          </Link>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <button
          onClick={() => navigate(`/hostels/${id}`)}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#20002E] mb-5 hover:text-[#FF4B2B]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {hostel.hostel_name}
        </button>

        <div className="bg-white rounded-3xl overflow-hidden shadow-card border border-[#E6E6FA]">
          <img
            src={getAssetUrl(room.images?.[0]?.image_path || room.primary_image || hostel.images?.[0]?.image_path)}
            alt={room.room_type}
            className="w-full h-72 sm:h-96 object-cover"
          />
          {room.images?.length > 1 && <div className="grid grid-cols-5 gap-2 p-4">{room.images.slice(0, 5).map((image) => <img key={image.id} src={getAssetUrl(image.image_path)} alt={`${room.room_type} room photo`} className="h-16 w-full rounded-xl object-cover sm:h-24" />)}</div>}
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-7 space-y-4">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E]">{room.room_type}</h1>
              <p className="text-sm text-[#888888] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#FF4B2B]" />
                {hostel.hostel_name} &bull; {hostel.locality}, {hostel.city}
              </p>
              <p className="text-sm text-[#333333] leading-relaxed">{room.description}</p>
              {room.facilities && <p className="text-sm text-[#555]"><strong>Room facilities:</strong> {room.facilities}</p>}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#F8F7FC] flex items-center gap-2.5">
                  <BedDouble className="w-5 h-5 text-[#FF4B2B]" />
                  <span className="text-xs font-bold text-[#20002E]">
                    Max {room.capacity} people per room ({room.available_beds} rooms available)
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F8F7FC] flex items-center gap-2.5">
                  <Wind className="w-5 h-5 text-[#FF4B2B]" />
                  <span className="text-xs font-bold text-[#20002E]">
                    {Number(room.is_ac) ? 'Air Conditioned (AC)' : 'Non-AC'}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F8F7FC] flex items-center gap-2.5">
                  <Bath className="w-5 h-5 text-[#FF4B2B]" />
                  <span className="text-xs font-bold text-[#20002E]">
                    {Number(room.attached_bathroom) ? 'Attached Bathroom' : 'Shared Bathroom'}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F8F7FC] flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#FF4B2B]" />
                  <span className="text-xs font-bold text-[#20002E]">{room.furnishing}</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 bg-[#FF4B2B] text-white rounded-3xl p-6 shadow-orange-glow">
              <p className="text-xs uppercase font-bold text-white/80">Monthly Room Rent</p>
              <p className="text-3xl font-extrabold mb-4">
                ₹{Number(room.price).toLocaleString('en-IN')}<span className="text-sm font-normal">/mo</span>
              </p>
              <p className="text-xs font-semibold text-white/90 mb-4">
                {roomCount} {roomCount === 1 ? 'room' : 'rooms'} · ₹{(Number(room.price) * Number(roomCount)).toLocaleString('en-IN')}/mo total
              </p>
              <form onSubmit={handleBook} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Check-in Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-sm text-[#20002E] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Number of Rooms (max {room.available_beds})</label>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, Number(room.available_beds))}
                    value={roomCount}
                    onChange={(e) => setRoomCount(Math.min(Math.max(1, Number(e.target.value) || 1), Number(room.available_beds)))}
                    className="w-full rounded-xl px-3 py-2 text-sm text-[#20002E] font-bold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || Number(room.available_beds) <= 0}
                  className="w-full py-3 rounded-full bg-[#20002E] text-white font-bold text-sm hover:bg-[#35004d] transition disabled:opacity-50"
                >
                  {Number(room.available_beds) <= 0
                    ? 'No Rooms Available'
                    : submitting
                      ? 'Submitting...'
                      : 'Request Booking'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
