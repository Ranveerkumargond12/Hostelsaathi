import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const FACILITIES = [
  { id: 1, name: 'AC' },
  { id: 2, name: 'Wi-Fi' },
  { id: 3, name: 'Food' },
  { id: 4, name: 'Laundry' },
  { id: 5, name: 'Gym' },
  { id: 6, name: 'Parking' },
  { id: 7, name: 'CCTV' },
  { id: 8, name: 'Security' },
  { id: 9, name: 'Attached Bathroom' },
];

export default function AddHostelPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    hostel_name: '',
    city: '',
    locality: '',
    address: '',
    description: '',
    gender_type: 'boys',
    monthly_rent: '',
    contact_phone: '',
    nearby_college: '',
    distance_from_college: '',
    nearby_transport: '',
    hostel_rules: '',
    image_url: '',
    facility_ids: [],
  });
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    api.get('/hostels/cities.php').then((res) => {
      if (res.data.success) setCitySuggestions(res.data.cities || []);
    }).catch(() => {});
  }, []);

  const toggleFacility = (id) => {
    setForm((prev) => ({
      ...prev,
      facility_ids: prev.facility_ids.includes(id)
        ? prev.facility_ids.filter((f) => f !== id)
        : [...prev.facility_ids, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/hostels/create.php', {
        ...form,
        monthly_rent: Number(form.monthly_rent),
      });
      if (res.data.success) {
        if (files.length > 0) {
          const fd = new FormData();
          fd.append('hostel_id', res.data.hostel_id);
          for (const f of files) fd.append('images[]', f);
          await api.post('/hostels/upload-images.php', fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
        showToast(res.data.message, 'success');
        navigate('/owner/manage-hostels');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add hostel.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">Add New Hostel</h1>
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E6FA] shadow-card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Hostel Name</label>
              <input
                type="text"
                required
                value={form.hostel_name}
                onChange={(e) => setForm({ ...form, hostel_name: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">City</label>
              <input
                type="text"
                required
                list="city-suggestions"
                placeholder="Enter city name"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
              <datalist id="city-suggestions">
                {citySuggestions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Locality</label>
              <input
                type="text"
                required
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Gender Category</label>
              <select
                value={form.gender_type}
                onChange={(e) => setForm({ ...form, gender_type: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              >
                <option value="boys">Boys Hostel</option>
                <option value="girls">Girls Hostel</option>
                <option value="co-living">Co-living</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">Full Address</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Starting Monthly Rent (₹)</label>
              <input
                type="number"
                required
                min={1000}
                value={form.monthly_rent}
                onChange={(e) => setForm({ ...form, monthly_rent: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Contact Phone</label>
              <input
                type="tel"
                required
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Nearby College</label>
              <input
                type="text"
                value={form.nearby_college}
                onChange={(e) => setForm({ ...form, nearby_college: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Distance</label>
              <input
                type="text"
                placeholder="e.g. 800 m"
                value={form.distance_from_college}
                onChange={(e) => setForm({ ...form, distance_from_college: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Nearby Transport</label>
              <input
                type="text"
                value={form.nearby_transport}
                onChange={(e) => setForm({ ...form, nearby_transport: e.target.value })}
                className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">Hostel Rules</label>
            <textarea
              rows={2}
              value={form.hostel_rules}
              onChange={(e) => setForm({ ...form, hostel_rules: e.target.value })}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-2">Facilities</label>
            <div className="flex flex-wrap gap-2">
              {FACILITIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleFacility(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    form.facility_ids.includes(f.id)
                      ? 'bg-[#FF4B2B] text-white'
                      : 'bg-[#F8F7FC] text-[#20002E] border border-[#E6E6FA]'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">Upload Hostel Photos (JPG/PNG/WEBP)</label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="w-full text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-bold text-sm shadow-orange-glow"
          >
            {submitting ? 'Submitting...' : 'Submit Hostel for Approval'}
          </button>
        </form>
      </div>
    </MainLayout>
  );
}
