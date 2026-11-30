import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api, { getAssetUrl } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function ManageRoomsPage() {
  const [searchParams] = useSearchParams();
  const requestedHostelId = searchParams.get('hostel_id') || '';
  const { showToast } = useToast();
  const [hostels, setHostels] = useState([]);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingRoomId, setDeletingRoomId] = useState(null);
  const [updatingRoomId, setUpdatingRoomId] = useState(null);

  const [newRoom, setNewRoom] = useState({
    room_type: 'Double Sharing',
    price: '',
    capacity: 2,
    available_beds: 2,
    is_ac: false,
    attached_bathroom: true,
    furnishing: 'Furnished',
    description: '',
    facilities: '',
  });
  const [roomPhotos, setRoomPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [draftPhotos, setDraftPhotos] = useState({});

  const publishRoomVoiceCommands = useMemo(() => [{
    patterns: ['publish', 'publish room', 'publish this room', 'publish new room'],
    description: 'Publish room',
    handler: () => document.querySelector('[data-voice-publish-room]')?.requestSubmit(),
  }], []);
  useVoiceCommands(publishRoomVoiceCommands);

  useEffect(() => {
    const urls = roomPhotos.map((photo) => URL.createObjectURL(photo));
    setPhotoPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [roomPhotos]);

  useEffect(() => {
    api.get('/owner/dashboard.php')
      .then((res) => {
        if (res.data.success && res.data.hostels?.length) {
          setHostels(res.data.hostels);
          const requestedHostel = res.data.hostels.find((hostel) => String(hostel.id) === requestedHostelId);
          setSelectedHostelId(String(requestedHostel?.id || res.data.hostels[0].id));
        }
      })
      .catch(() => showToast('Failed to load hostels.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast, requestedHostelId]);

  const loadRooms = useCallback(async () => {
    if (!selectedHostelId) return;
    try {
      const res = await api.get(`/rooms/list.php?hostel_id=${selectedHostelId}&_=${Date.now()}`);
      if (res.data.success) {
        const loadedRooms = res.data.rooms || [];
        setRooms(loadedRooms);
        return loadedRooms;
      }
    } catch {
      showToast('Failed to load rooms.', 'error');
    }
    return null;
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
    if (roomPhotos.length < 1 || roomPhotos.length > 5) {
      showToast('Choose between 1 and 5 room photos before publishing.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const roomResponse = await api.post('/rooms/create.php', {
        ...newRoom,
        hostel_id: Number(selectedHostelId),
        price: Number(newRoom.price),
        require_photos: true,
      });
      if (!roomResponse.data?.success || !roomResponse.data?.room_id) {
        throw new Error(roomResponse.data?.message || 'Could not create the room draft.');
      }

      const formData = new FormData();
      formData.append('room_id', roomResponse.data.room_id);
      roomPhotos.forEach((photo) => formData.append('images[]', photo));
      // Leave Content-Type unset so Axios/browser supplies the multipart boundary PHP requires.
      const photoResponse = await api.post('/rooms/upload-images.php', formData);
      if (!photoResponse.data?.success) throw new Error(photoResponse.data?.message || 'Room photos could not be uploaded.');

      const publishResponse = await api.post('/rooms/publish.php', { id: roomResponse.data.room_id });
      if (!publishResponse.data?.success) throw new Error(publishResponse.data?.message || 'Room could not be published.');

      const selectedHostel = hostels.find((hostel) => String(hostel.id) === String(selectedHostelId));
      showToast(
        selectedHostel?.approval_status === 'approved'
          ? 'Room published and visible to students.'
          : 'Room published. Students can see it after the hostel is approved.',
        'success',
      );
      setNewRoom({ room_type: 'Double Sharing', price: '', capacity: 2, available_beds: 2, is_ac: false, attached_bathroom: true, furnishing: 'Furnished', description: '', facilities: '' });
      setRoomPhotos([]);
      loadRooms();
    } catch (err) {
      showToast(err.response?.data?.message || err.message || 'Could not publish room.', 'error');
      loadRooms();
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoSelection = (event) => {
    const selected = Array.from(event.target.files || []);
    if (selected.length > 5) {
      showToast('Choose no more than 5 room photos.', 'error');
      return;
    }
    const invalid = selected.find((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024);
    if (invalid) {
      showToast('Each photo must be JPG, PNG, or WEBP and no larger than 5 MB.', 'error');
      return;
    }
    setRoomPhotos(selected);
  };

  const handleDraftPhotoSelection = (event, room) => {
    const selected = Array.from(event.target.files || []);
    const roomLimit = Math.max(0, 5 - Number(room.image_count || 0));
    if (selected.length > roomLimit) {
      showToast(`This room can take ${roomLimit} more photo(s), up to 5 total.`, 'error');
      return;
    }
    const invalid = selected.find((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024);
    if (invalid) {
      showToast('Each photo must be JPG, PNG, or WEBP and no larger than 5 MB.', 'error');
      return;
    }
    setDraftPhotos((previous) => ({ ...previous, [room.id]: selected }));
    event.target.value = '';
  };

  const handleSaveDraftPhotos = async (room) => {
    const photos = draftPhotos[room.id] || [];
    if (!photos.length) return;

    setSubmitting(true);
    try {
      const beforeUploadRooms = await loadRooms();
      const beforeUploadRoom = beforeUploadRooms?.find((item) => String(item.id) === String(room.id));
      if (!beforeUploadRoom) throw new Error('Could not refresh this room. Please try again.');

      const savedCountBeforeUpload = Number(beforeUploadRoom.image_count || 0);
      if (savedCountBeforeUpload > Number(room.image_count || 0)) {
        setDraftPhotos((previous) => { const next = { ...previous }; delete next[room.id]; return next; });
        showToast(`${savedCountBeforeUpload} room photo${savedCountBeforeUpload === 1 ? '' : 's'} are already saved. Review them before uploading more.`, 'success');
        return;
      }
      if (savedCountBeforeUpload + photos.length > 5) {
        throw new Error(`Only ${Math.max(0, 5 - savedCountBeforeUpload)} more photo(s) can be saved for this room.`);
      }

      const formData = new FormData();
      formData.append('room_id', room.id);
      photos.forEach((photo) => formData.append('images[]', photo));
      const photoResponse = await api.post('/rooms/upload-images.php', formData);
      if (!photoResponse.data?.success) throw new Error(photoResponse.data?.message || 'Room photos could not be uploaded.');

      setDraftPhotos((previous) => { const next = { ...previous }; delete next[room.id]; return next; });
      const refreshedRooms = await loadRooms();
      const updatedRoom = refreshedRooms?.find((item) => String(item.id) === String(room.id));
      if (!updatedRoom || Number(updatedRoom.image_count) < savedCountBeforeUpload + photos.length) {
        throw new Error('Photos were uploaded, but the saved photo count could not be verified. Refresh and check before uploading again.');
      }

      showToast(`${photos.length} room photo${photos.length === 1 ? '' : 's'} saved. You can publish the room now.`, 'success');
    } catch (error) {
      showToast(error.response?.data?.message || error.message || 'Could not save room photos.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishDraft = async (room) => {
    if (Number(room.image_count || 0) < 1) {
      showToast('Upload at least one room photo before publishing.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const publishResponse = await api.post('/rooms/publish.php', { id: room.id });
      if (!publishResponse.data?.success) throw new Error(publishResponse.data?.message || 'Room could not be published.');
      const hostel = hostels.find((item) => String(item.id) === String(selectedHostelId));
      showToast(hostel?.approval_status === 'approved' ? 'Room published for students.' : 'Room published; students can see it after hostel approval.', 'success');
      setDraftPhotos((previous) => { const next = { ...previous }; delete next[room.id]; return next; });
      await loadRooms();
    } catch (error) {
      showToast(error.response?.data?.message || error.message || 'Could not publish this room.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBedChange = async (room, delta) => {
    const updatedBeds = Math.max(0, Number(room.available_beds) + delta);
    try {
      await api.post('/rooms/update.php', { ...room, available_beds: updatedBeds });
      loadRooms();
    } catch {
      showToast('Failed to update available rooms.', 'error');
    }
  };

  const handleRoomVisibilityChange = async (room) => {
    const isAvailable = Number(room.is_available) !== 1;
    setUpdatingRoomId(String(room.id));
    try {
      await api.post('/rooms/update.php', { ...room, is_available: isAvailable ? 1 : 0 });
      setRooms((previous) => previous.map((item) => String(item.id) === String(room.id)
        ? { ...item, is_available: isAvailable ? 1 : 0 }
        : item));
      showToast(isAvailable ? 'Room is visible to students.' : 'Room is hidden from students.', 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not change room availability.', 'error');
    } finally {
      setUpdatingRoomId(null);
    }
  };

  const handleDeleteRoom = async (room) => {
    if (!window.confirm(`Delete ${room.room_type} room? This cannot be undone.`)) return;

    setDeletingRoomId(String(room.id));
    try {
      const response = await api.post('/rooms/delete.php', { id: room.id });
      if (!response.data?.success) throw new Error(response.data?.message || 'Could not delete this room.');
      setDraftPhotos((previous) => { const next = { ...previous }; delete next[room.id]; return next; });
      setRooms((previous) => previous.filter((item) => String(item.id) !== String(room.id)));
      const refreshedRooms = await loadRooms();
      if (refreshedRooms?.some((item) => String(item.id) === String(room.id))) {
        throw new Error('The server still lists this room. Refresh and try deleting it again.');
      }
      showToast(response.data.message || 'Room deleted.', 'success');
    } catch (error) {
      showToast(error.response?.data?.message || error.message || 'Could not delete this room.', 'error');
    } finally {
      setDeletingRoomId(null);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">Manage Rooms</h1>

        {loading ? (
          <div className="rounded-3xl border border-[#E6E6FA] bg-white p-8 text-center text-[#888] animate-pulse">Loading hostels...</div>
        ) : hostels.length === 0 ? (
          <div className="rounded-3xl border border-[#E6E6FA] bg-white p-8 text-center shadow-card">
            <h2 className="text-lg font-bold text-[#20002E]">Create a hostel before adding rooms</h2>
            <p className="mt-2 text-sm text-[#777]">Add the hostel details first. After you save it, we’ll bring you back here to add its rooms.</p>
            <Link to="/owner/create-hostel" className="mt-5 inline-flex rounded-full bg-[#FF4B2B] px-6 py-3 text-sm font-bold text-white">Create Hostel</Link>
          </div>
        ) : (
          <>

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
          <form data-voice-publish-room onSubmit={handleAddRoom} className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card space-y-3 h-fit">
            <div>
              <h2 className="font-bold text-lg text-[#20002E]">Room Details &amp; Photos</h2>
              <p className="mt-1 text-xs text-[#777]">Add at least 1 and up to 5 photos. Students can view this room after you publish it and the hostel is approved.</p>
            </div>
            <label className="block space-y-1 text-xs font-bold text-[#20002E]">
              <span>Room Type</span>
              <select
                value={newRoom.room_type}
                onChange={(e) => setNewRoom({ ...newRoom, room_type: e.target.value })}
                className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm font-normal"
              >
                {['Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing'].map((rt) => (
                  <option key={rt} value={rt}>{rt}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold text-[#20002E]">Monthly Room Rent (₹)</label>
            <input
              type="number"
              min={1}
              required
              placeholder="Enter monthly room rent"
              value={newRoom.price}
              onChange={(e) => setNewRoom({ ...newRoom, price: e.target.value })}
              className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1 text-xs font-bold text-[#20002E]">
                <span>Maximum People Per Room</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={newRoom.capacity}
                  onChange={(e) => setNewRoom({ ...newRoom, capacity: Number(e.target.value) })}
                  className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="block space-y-1 text-xs font-bold text-[#20002E]">
                <span>Available Rooms</span>
                <input
                  type="number"
                  min={0}
                  required
                  value={newRoom.available_beds}
                  onChange={(e) => setNewRoom({ ...newRoom, available_beds: Number(e.target.value) })}
                  className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm font-normal"
                />
              </label>
            </div>
            <select
              value={newRoom.furnishing}
              onChange={(e) => setNewRoom({ ...newRoom, furnishing: e.target.value })}
              className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm"
            >
              {['Furnished', 'Semi-furnished', 'Unfurnished'].map((value) => <option key={value}>{value}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-3 text-xs font-bold text-[#20002E]">
              <label className="flex items-center gap-2"><input type="checkbox" checked={newRoom.is_ac} onChange={(e) => setNewRoom({ ...newRoom, is_ac: e.target.checked })} className="accent-[#FF4B2B]" /> AC Room</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={newRoom.attached_bathroom} onChange={(e) => setNewRoom({ ...newRoom, attached_bathroom: e.target.checked })} className="accent-[#FF4B2B]" /> Attached bathroom</label>
            </div>
            <input
              type="text"
              maxLength={500}
              placeholder="Room facilities (e.g. study table, wardrobe)"
              value={newRoom.facilities}
              onChange={(e) => setNewRoom({ ...newRoom, facilities: e.target.value })}
              className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] px-3 py-2 text-sm"
            />
            <label className="block text-xs font-bold text-[#20002E]">Room Description</label>
            <textarea
              rows={3}
              required
              placeholder="Room description..."
              value={newRoom.description}
              onChange={(e) => setNewRoom({ ...newRoom, description: e.target.value })}
              className="w-full rounded-xl bg-[#F8F7FC] border border-[#E6E6FA] p-3 text-sm"
            />
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#20002E]">Room Photos (1–5, JPG/PNG/WEBP, max 5 MB each)</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotoSelection} className="block w-full text-xs text-[#555] file:mr-3 file:rounded-full file:border-0 file:bg-orange-50 file:px-4 file:py-2 file:font-bold file:text-[#FF4B2B]" />
              {photoPreviews.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {photoPreviews.map((src, index) => <img key={src} src={src} alt={`Room preview ${index + 1}`} className="h-20 w-full rounded-xl object-cover" />)}
                </div>
              )}
              <p className="text-[11px] text-[#777]">{roomPhotos.length}/5 photos selected</p>
            </div>
            <button
              type="submit"
              disabled={submitting || !selectedHostelId || roomPhotos.length < 1}
              className="w-full py-3 rounded-full bg-[#FF4B2B] text-white font-bold text-sm disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish Room'}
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
                <div key={rm.id} className="bg-white rounded-3xl p-5 border border-[#E6E6FA] shadow-card space-y-4">
                  <div className="flex min-w-0 items-start gap-3">
                    {rm.primary_image ? (
                      <img src={getAssetUrl(rm.primary_image)} alt={`${rm.room_type} room`} className="h-16 w-20 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <div className="h-16 w-20 shrink-0 rounded-xl bg-[#F8F7FC] text-[10px] text-[#888] flex items-center justify-center text-center">No room photo</div>
                    )}
                    <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-[#20002E]">{rm.room_type}</h3>
                    <p className="text-xs text-[#888888]">₹{Number(rm.price).toLocaleString('en-IN')}/room/mo &bull; Max {rm.capacity} people &bull; {Number(rm.is_ac) ? 'AC' : 'Non-AC'}</p>
                  </div>
                    <div className="w-28 shrink-0 text-xs text-[#777]">
                      <p>{Number(rm.is_published) ? 'Published' : 'Draft'} · {rm.image_count || 0}/5 photos saved</p>
                      {rm.images?.length > 1 && <div className="mt-2 flex gap-1">{rm.images.slice(1).map((image) => <img key={image.id} src={getAssetUrl(image.image_path)} alt="Room" className="h-8 w-8 rounded-md object-cover" />)}</div>}
                      {!Number(rm.is_published) && <div className="mt-2 space-y-2">
                        {Number(rm.image_count || 0) + (draftPhotos[rm.id]?.length || 0) < 5 && <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => handleDraftPhotoSelection(event, rm)} className="block max-w-64 text-[10px]" />}
                        {(draftPhotos[rm.id]?.length || 0) > 0 && (
                          <button type="button" onClick={() => handleSaveDraftPhotos(rm)} disabled={submitting} className="rounded-full bg-[#20002E] px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-50">
                            {submitting ? 'Saving photos…' : `Save ${draftPhotos[rm.id].length} photo${draftPhotos[rm.id].length === 1 ? '' : 's'}`}
                          </button>
                        )}
                        <button type="button" onClick={() => handlePublishDraft(rm)} disabled={submitting || Number(rm.image_count || 0) < 1} className="rounded-full bg-[#FF4B2B] px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-50">
                          {submitting ? 'Publishing…' : 'Publish Room'}
                        </button>
                      </div>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1EFF8] pt-3">
                    <div className={`flex items-center gap-2 rounded-full px-3 py-2 ${Number(rm.is_available) === 1 ? 'bg-[#FFF3EF]' : 'bg-[#F8F7FC]'}`}>
                      <span className="text-[11px] font-bold text-[#20002E]">
                        {Number(rm.is_available) === 1 ? 'Visible to students' : 'Hidden from students'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Number(rm.is_available) === 1}
                        aria-label={`${Number(rm.is_available) === 1 ? 'Hide' : 'Show'} ${rm.room_type} room to students`}
                        onClick={() => handleRoomVisibilityChange(rm)}
                        disabled={Boolean(deletingRoomId) || updatingRoomId === String(rm.id)}
                        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors disabled:cursor-wait disabled:opacity-50 ${Number(rm.is_available) === 1 ? 'bg-[#FF4B2B]' : 'bg-[#20002E]/35'}`}
                        title={Number(rm.is_available) === 1 ? 'Visible to students - click to hide' : 'Hidden from students - click to show'}
                      >
                        <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${Number(rm.is_available) === 1 ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleBedChange(rm, -1)} className="w-8 h-8 rounded-full bg-[#F8F7FC] font-bold">-</button>
                      <span className="text-sm font-bold text-[#20002E]">{rm.available_beds} / {rm.capacity} rooms</span>
                      <button onClick={() => handleBedChange(rm, 1)} className="w-8 h-8 rounded-full bg-[#F8F7FC] font-bold">+</button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoom(rm)}
                        disabled={Boolean(deletingRoomId)}
                        aria-label={`Delete ${rm.room_type} room`}
                        title="Delete room"
                        className="ml-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-100 disabled:cursor-wait disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
