import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';

export default function ContactPage() {
  const { showToast } = useToast();
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/contact.php', form);
      if (res.data.success) {
        showToast(res.data.message, 'success');
        setForm({ name: '', email: '', subject: '', message: '' });
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 bg-[#20002E] text-white rounded-3xl p-8 flex flex-col justify-between">
          <div>
            <h1 className="text-3xl font-extrabold mb-3">{t('contact.title')}</h1>
            <p className="text-sm text-purple-200 mb-8">
              {t('contact.subtitle')}
            </p>
            <div className="space-y-4 text-sm">
              <p className="flex items-center gap-3"><Phone className="w-4 h-4 text-[#FF4B2B]" /> +91 98000 00001</p>
              <p className="flex items-center gap-3"><Mail className="w-4 h-4 text-[#FF4B2B]" /> support@hostelsaathi.in</p>
              <p className="flex items-center gap-3"><MapPin className="w-4 h-4 text-[#FF4B2B]" /> {t('contact.country')}</p>
            </div>
          </div>
          <p className="text-xs text-purple-300 mt-8">{t('contact.hours')}</p>
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-7 bg-white rounded-3xl p-8 border border-[#E6E6FA] shadow-card space-y-4">
          <h2 className="text-xl font-extrabold text-[#20002E]">{t('contact.sendTitle')}</h2>
          <input
            type="text"
            required
            placeholder={t('contact.name')}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-3 text-sm"
          />
          <input
            type="email"
            required
            placeholder={t('contact.email')}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={t('contact.subject')}
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] px-4 py-3 text-sm"
          />
          <textarea
            rows={4}
            required
            minLength={10}
            placeholder={t('contact.message')}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] p-4 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3.5 rounded-full bg-[#FF4B2B] text-white font-bold text-sm shadow-orange-glow flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            {submitting ? t('contact.sending') : t('contact.send')}
          </button>
        </form>
      </div>
    </MainLayout>
  );
}
