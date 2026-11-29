import React, { useState, useEffect, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ManageRoomsPage() {
  const { showToast } = useToast();
  const [hostels, setHostels] = useState([]);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [newRoom, setNewRoom] = useState({
    room_type: 'Double Sharing',
    price: '',
    capacity: 2,
    available_beds: 2,
    is_ac: false,
    attached_bathroom: true,
    furnishing: 'Furnished',
    description: '',
  });

  useEffect(() => {
    api.get('/owner/dashboard.php')
      .then((res) => {
        if (res.data.success && res.data.hostels?.length) {
          setHostels(res.data.hostels);
          setSelectedHostelId(String(res.data.hostels[0].id));
        }
      })
      .catch(() => showToast('Failed to load hostels.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const loadRooms = useCallback(async () => {
    if (!selectedHostelId) return;
    try {
      const res = await api.get(`/rooms/list.php?hostel_id=${selectedHostelId}`);
      if (res.data.success) setRooms(res.data.rooms || []);
    } catch {
      showToast('Failed to load rooms.', 'error');
    }
  }, [selectedHostelId, showToast]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const handleAddRoom = async (e) => {
    e.preventDefault();
    if (!selectedHostelId) {
      showToast('Please select a hostel first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/rooms/create.php', {
        ...newRoom,
        hostel_id: Number(selectedHostelId),
        price: Number(newRoom.price),
      });
      showToast('Room added!', 'success');
      setNewRoom({ ...newRoom, price: '', description: '' });
      loadRooms();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add room.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBedChange = async (room, delta) => {
    const updatedBeds = Math.max(0, Math.min(Number(room.capacity), Number(room.available_beds) + delta));
    try {
      await api.post('/rooms/update.php', { ...room, available_beds: updatedBeds });
      loadRooms();
    } catch {
      showToast('Failed to update beds.', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">Manage Rooms</h1>

        <div className="mb-6">
          <label className="block text-xs font-bold text-[#20002E] mb-1.5">Select Hostel</label>
          <select
            value={selectedHostelId}
            onChange={(e) => setSelectedHostelId(e.target.value)}
            className="w-full sm:w-80 rounded-2xl bg-white border border-[#E6E6FA] px-4 py-2.5 text-sm font-bold"
          >
            {hostels.map((h) => (
              <option key={h.id} value={h.id}>{h.hostel_name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleAddRoom} className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card space-y-3 h-fit">
            <h2 className="font-bold text-lg text-[#20002E]">Add New Room</h2>
            <select
              value={newRoom.room_type}
              onChange={(e) => setNewRoom({ ...newRoom, room_type: e.target.value })}
              className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm"
            >
              {['Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing'].map((rt) => (
                <option key={rt} value={rt}>{rt}</option>
              ))}
            </select>
            <input
              type="number"
              required
              placeholder="Monthly Price (₹)"
              value={newRoom.price}
              onChange={(e) => setNewRoom({ ...newRoom, price: e.target.value })}
              className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                placeholder="Capacity"
                value={newRoom.capacity}
                onChange={(e) => setNewRoom({ ...newRoom, capacity: Number(e.target.value) })}
                className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                placeholder="Available Beds"
                value={newRoom.available_beds}
                onChange={(e) => setNewRoom({ ...newRoom, available_beds: Number(e.target.value) })}
                className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={newRoom.is_ac}
                onChange={(e) => setNewRoom({ ...newRoom, is_ac: e.target.checked })}
                className="accent-[#FF4B2B]"
              />
              AC Room
            </label>
            <textarea
              rows={2}
              placeholder="Room description..."
              value={newRoom.description}
              onChange={(e) => setNewRoom({ ...newRoom, description: e.target.value })}
              className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] p-3 text-sm"
            />
            <button
              type="submit"
              disabled={submitting || !selectedHostelId}
              className="w-full py-3 rounded-full bg-[#FF4B2B] text-white font-bold text-sm disabled:opacity-60"
            >
              {submitting ? 'Adding...' : 'Add Room'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {loading ? (
              <div className="bg-white rounded-3xl p-8 border border-[#E6E6FA] text-center text-[#888888] animate-pulse">
                Loading rooms...
              </div>
            ) : hostels.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 border border-[#E6E6FA] text-center text-[#888888]">
                Please add a hostel first before adding rooms.
              </div>
            ) : rooms.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 border border-[#E6E6FA] text-center text-[#888888]">
                No rooms added to this hostel yet.
              </div>
            ) : (
              rooms.map((rm) => (
                <div key={rm.id} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-[#20002E]">{rm.room_type}</h3>
                    <p className="text-xs text-[#888888]">₹{Number(rm.price).toLocaleString('en-IN')}/mo &bull; {Number(rm.is_ac) ? 'AC' : 'Non-AC'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleBedChange(rm, -1)} className="w-8 h-8 rounded-full bg-[#F8F7FC] font-bold">-</button>
                    <span className="text-sm font-bold text-[#20002E]">{rm.available_beds} / {rm.capacity} beds</span>
                    <button onClick={() => handleBedChange(rm, 1)} className="w-8 h-8 rounded-full bg-[#F8F7FC] font-bold">+</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
