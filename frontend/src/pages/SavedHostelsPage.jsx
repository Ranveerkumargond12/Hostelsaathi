import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import HostelCard from '../components/HostelCard';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function SavedHostelsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/favorites/list.php');
      if (res.data.success) setFavorites(res.data.favorites || []);
    } catch {
      showToast('Failed to load saved hostels.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleRemove = async (hostelId) => {
    try {
      await api.post('/favorites/remove.php', { hostel_id: hostelId });
      setFavorites((prev) => prev.filter((f) => Number(f.id) !== Number(hostelId)));
      showToast('Removed from saved hostels.', 'info');
    } catch {
      showToast('Could not remove hostel.', 'error');
    }
  };

  useVoiceCommands([
    ...favorites.map((h, idx) => ({
      patterns: [h.hostel_name.toLowerCase(), `first` && idx === 0 ? 'first' : `open ${idx + 1}`, `hostel ${idx + 1}`],
      handler: () => navigate(`/hostels/${h.id}`),
      description: h.hostel_name,
      hiddenFromPanel: idx > 3,
    })),
    {
      patterns: ['explore', 'discover', 'find hostel', 'खोजो'],
      handler: () => navigate('/explore'),
      description: 'Discover Hostels',
    },
  ]);

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#20002E] mb-6">Saved Hostels</h1>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3].map((n) => <div key={n} className="h-72 rounded-3xl bg-white animate-pulse" />)}
          </div>
        ) : favorites.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#E6E6FA]">
            <p className="text-lg font-bold text-[#20002E] mb-2">No saved hostels yet</p>
            <Link to="/explore" className="inline-block mt-3 px-6 py-2.5 rounded-full bg-[#FF4B2B] text-white font-bold text-sm">
              Discover Hostels
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {favorites.map((h, idx) => (
              <HostelCard
                key={h.id}
                hostel={h}
                indexNumber={idx + 1}
                isFavorite={true}
                onToggleFavorite={() => handleRemove(h.id)}
              />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
