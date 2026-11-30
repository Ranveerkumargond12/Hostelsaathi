import React, { useState, useEffect } from 'react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useVoiceCommands } from '../context/VoiceCommandContext';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { languages, setLanguage, t } = useLanguage();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefLang, setPrefLang] = useState(user?.preferred_language || 'en');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhone(user.phone || '');
      setPrefLang(user.preferred_language || 'en');
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.post('/auth/update-profile.php', {
        full_name: fullName,
        phone,
        preferred_language: prefLang,
      });
      if (res.data.success) {
        setUser(res.data.user);
        setLanguage(prefLang);
        showToast('Profile updated!', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const res = await api.post('/auth/change-password.php', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      if (res.data.success) {
        showToast('Password changed successfully!', 'success');
        setCurrentPassword('');
        setNewPassword('');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Password change failed.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  useVoiceCommands([
    ...languages.map((l) => ({
      patterns: [l.name.toLowerCase(), l.code.toLowerCase()],
      handler: () => { setPrefLang(l.code); setLanguage(l.code); showToast(`Language: ${l.name}`, 'info'); },
      description: `Language: ${l.name}`,
    })),
    {
      patterns: ['save', 'save profile', 'update profile', 'सेव'],
      handler: () => handleProfileSave({ preventDefault: () => {} }),
      description: 'Save Profile',
    },
  ]);

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <form onSubmit={handleProfileSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E6FA] shadow-card space-y-4">
          <h2 className="text-xl font-extrabold text-[#20002E]">{t('profile.information')}</h2>
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">{t('profile.fullName')}</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">{t('profile.emailReadonly')}</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-2xl bg-gray-100 border border-[#E6E6FA] px-4 py-2.5 text-sm text-[#888888]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">{t('profile.mobile')}</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">{t('profile.preferredLanguage')}</label>
            <select
              value={prefLang}
              onChange={(e) => setPrefLang(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-3 rounded-full bg-[#FF4B2B] text-white font-bold text-sm shadow-orange-glow disabled:opacity-60"
          >
            {savingProfile ? t('profile.saving') : t('profile.saveChanges')}
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E6FA] shadow-card space-y-4 h-fit">
          <h2 className="text-xl font-extrabold text-[#20002E]">{t('profile.changePassword')}</h2>
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">{t('profile.currentPassword')}</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-1">{t('profile.newPassword')}</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="w-full py-3 rounded-full bg-[#20002E] text-white font-bold text-sm hover:bg-[#35004d] disabled:opacity-60"
          >
            {savingPassword ? t('profile.updating') : t('profile.updatePassword')}
          </button>
        </form>
      </div>
    </MainLayout>
  );
}
