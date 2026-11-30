import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';
import { useAuth } from '../context/AuthContext';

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
  const { user } = useAuth();

  const [form, setForm] = useState({
    hostel_name: '',
    city: '',
    locality: '',
    address: '',
    description: '',
    gender_type: 'boys',
    property_type: 'hostel',
    monthly_rent: '',
    contact_person_name: '',
    country: 'India',
    state: '',
    nearby_landmark: '',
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
  const [hostelTypeOpen, setHostelTypeOpen] = useState(false);
  const [propertyTypeOpen, setPropertyTypeOpen] = useState(false);
  const hostelTypes = [
    { value: 'boys', label: 'Boys' },
    { value: 'girls', label: 'Girls' },
    { value: 'co-living', label: 'Co-ed' },
  ];
  const propertyTypes = [
    { value: 'hostel', label: 'Hostel' },
    { value: 'hotel', label: 'Hotel' },
    { value: 'pg', label: 'PG' },
    { value: 'apartment', label: 'Apartment' },
    { value: 'flat', label: 'Flat' },
  ];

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

  const facilityVoiceCommands = useMemo(() => FACILITIES.flatMap((facility) => {
    const spokenName = facility.name.toLowerCase().replace('-', ' ');
    const compactName = spokenName.replace(/\s+/g, '');
    return [
      {
        patterns: [`check ${spokenName}`, `select ${spokenName}`, `${spokenName} on`, `check ${compactName}`, `select ${compactName}`],
        description: `Select ${facility.name}`,
        handler: () => setForm((previous) => previous.facility_ids.includes(facility.id)
          ? previous
          : { ...previous, facility_ids: [...previous.facility_ids, facility.id] }),
      },
      {
        patterns: [`uncheck ${spokenName}`, `deselect ${spokenName}`, `${spokenName} off`, `uncheck ${compactName}`],
        description: `Clear ${facility.name}`,
        handler: () => setForm((previous) => ({
          ...previous,
          facility_ids: previous.facility_ids.filter((id) => id !== facility.id),
        })),
      },
    ];
  }), []);
  useVoiceCommands(facilityVoiceCommands);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/hostels/create.php', {
        ...form,
        contact_phone: user?.phone || '',
        alternate_contact_phone: '',
        contact_email: user?.email || '',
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
        navigate(`/owner/manage-rooms?hostel_id=${res.data.hostel_id}`);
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
        <div className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs leading-relaxed text-orange-900">
          <strong>Voice form filling:</strong> Start the floating mic and say “start dictation”, then speak one field value at a time in the form order. You can also say a field label such as “Hostel Name”, then speak its value. Say “next field” to skip or “stop dictation” to exit. Say “check Wi-Fi” or “check AC” for facilities. Review everything and submit the form yourself.
        </div>
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E6FA] shadow-card space-y-4">
          <h2 className="text-lg font-bold text-[#20002E]">Basic Hostel Information &amp; Location Details</h2>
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
              <label className="block text-xs font-bold text-[#20002E] mb-1">Hostel Type</label>
              <div className="relative" onMouseLeave={() => setHostelTypeOpen(false)}>
                <button
                  type="button"
                  role="combobox"
                  aria-label="Hostel Type"
                  aria-expanded={hostelTypeOpen}
                  aria-haspopup="listbox"
                  data-voice-select
                  data-voice-options={JSON.stringify(hostelTypes)}
                  onFocus={() => setHostelTypeOpen(true)}
                  onMouseEnter={() => setHostelTypeOpen(true)}
                  onBlur={() => window.setTimeout(() => setHostelTypeOpen(false), 0)}
                  onClick={(event) => {
                    const voiceValue = event.currentTarget.dataset.voiceSelectedValue;
                    if (voiceValue) {
                      setForm((previous) => ({ ...previous, gender_type: voiceValue }));
                      delete event.currentTarget.dataset.voiceSelectedValue;
                      setHostelTypeOpen(false);
                      return;
                    }
                    setHostelTypeOpen(true);
                  }}
                  className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-[#FF4B2B]"
                >
                  <span>{hostelTypes.find((type) => type.value === form.gender_type)?.label || 'Boys'}</span>
                  <span aria-hidden="true" className="text-[#20002E]">⌄</span>
                </button>
                {hostelTypeOpen && (
                  <div role="listbox" aria-label="Hostel Type options" className="absolute z-20 mt-1 w-full overflow-hidden rounded-2xl border border-[#E6E6FA] bg-white p-1 shadow-lg">
                    {hostelTypes.map((type) => (
                      <button
                        key={type.value}
                        type="button"
                        role="option"
                        aria-selected={form.gender_type === type.value}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          setForm((previous) => ({ ...previous, gender_type: type.value }));
                          setHostelTypeOpen(false);
                        }}
                        className={`w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-orange-50 ${form.gender_type === type.value ? 'bg-orange-50 font-semibold text-[#FF4B2B]' : 'text-[#20002E]'}`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Property Type</label>
              <div className="relative" onMouseLeave={() => setPropertyTypeOpen(false)}>
                <button
                  type="button"
                  role="combobox"
                  aria-label="Property Type"
                  aria-expanded={propertyTypeOpen}
                  aria-haspopup="listbox"
                  data-voice-select
                  data-voice-options={JSON.stringify(propertyTypes)}
                  onFocus={() => setPropertyTypeOpen(true)}
                  onMouseEnter={() => setPropertyTypeOpen(true)}
                  onBlur={() => window.setTimeout(() => setPropertyTypeOpen(false), 0)}
                  onClick={(event) => {
                    const voiceValue = event.currentTarget.dataset.voiceSelectedValue;
                    if (voiceValue) {
                      setForm((previous) => ({ ...previous, property_type: voiceValue }));
                      delete event.currentTarget.dataset.voiceSelectedValue;
                      setPropertyTypeOpen(false);
                      return;
                    }
                    setPropertyTypeOpen(true);
                  }}
                  className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-[#FF4B2B]"
                >
                  <span>{propertyTypes.find((type) => type.value === form.property_type)?.label || 'Hostel'}</span>
                  <span aria-hidden="true" className="text-[#20002E]">⌄</span>
                </button>
                {propertyTypeOpen && (
                  <div role="listbox" aria-label="Property Type options" className="absolute z-20 mt-1 w-full overflow-hidden rounded-2xl border border-[#E6E6FA] bg-white p-1 shadow-lg">
                    {propertyTypes.map((type) => (
                      <button
                        key={type.value}
                        type="button"
                        role="option"
                        aria-selected={form.property_type === type.value}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          setForm((previous) => ({ ...previous, property_type: type.value }));
                          setPropertyTypeOpen(false);
                        }}
                        className={`w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-orange-50 ${form.property_type === type.value ? 'bg-orange-50 font-semibold text-[#FF4B2B]' : 'text-[#20002E]'}`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Contact Person Name</label>
              <input type="text" required value={form.contact_person_name} onChange={(e) => setForm({ ...form, contact_person_name: e.target.value })} className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Nearby Landmark</label>
              <input required value={form.nearby_landmark} onChange={(e) => setForm({ ...form, nearby_landmark: e.target.value })} className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">Country</label>
              <input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1">State</label>
              <input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm" />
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
