import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mic, Globe, Sparkles } from 'lucide-react';
import Logo from '../components/Logo';
import { useLanguage } from '../context/LanguageContext';

export default function WelcomePage() {
  const { t, language, setLanguage, languages } = useLanguage();

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between relative overflow-hidden">
      {/* Decorative soft lavender blobs */}
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#E6E6FA]/60 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#FF4B2B]/10 blur-3xl pointer-events-none" />

      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto px-6 pt-6 flex items-center justify-between relative z-10">
        <Logo to="/home" size="lg" />
        <div className="flex items-center gap-2 bg-[#F8F7FC] border border-[#E6E6FA] rounded-full px-3 py-1.5">
          <Globe className="w-4 h-4 text-[#20002E]" />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-transparent text-xs font-bold text-[#20002E] focus:outline-none cursor-pointer"
          >
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Center Onboarding Hero (Screen 2 inspired) */}
      <main className="max-w-5xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
        {/* Circular Hostel Illustration + Floating Student Avatars */}
        <div className="relative flex items-center justify-center">
          <div className="w-72 h-72 sm:w-96 sm:h-96 rounded-full p-3 bg-gradient-to-tr from-[#20002E] via-[#E6E6FA] to-[#FF4B2B] shadow-2xl relative">
            <img
              src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&q=80"
              alt="HostelSaathi Room"
              className="w-full h-full object-cover rounded-full border-4 border-white"
            />

            {/* Floating Student Avatars */}
            <img
              src="https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=150&q=80"
              alt="Student"
              className="w-14 h-14 rounded-full object-cover border-4 border-white shadow-lg absolute -top-2 left-6 animate-bounce"
              style={{ animationDuration: '3.2s' }}
            />
            <img
              src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80"
              alt="Student"
              className="w-12 h-12 rounded-full object-cover border-4 border-white shadow-lg absolute top-10 -right-2 animate-bounce"
              style={{ animationDuration: '3.8s' }}
            />
            <img
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&q=80"
              alt="Student"
              className="w-14 h-14 rounded-full object-cover border-4 border-white shadow-lg absolute bottom-4 -left-3"
            />

            {/* Floating Voice Badge */}
            <div className="absolute -bottom-3 right-6 bg-[#20002E] text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-2 text-xs font-bold">
              <span className="w-6 h-6 rounded-full bg-[#FF4B2B] flex items-center justify-center">
                <Mic className="w-3.5 h-3.5" />
              </span>
              Voice-First Search
            </div>
          </div>
        </div>

        {/* Copy & CTAs */}
        <div className="text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6E6FA] text-[#20002E] text-xs font-bold mb-5">
            <Sparkles className="w-3.5 h-3.5 text-[#FF4B2B]" />
            {t('tagline')}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#20002E] leading-tight mb-4">
            {t('onboarding.heading')}
          </h1>
          <p className="text-base sm:text-lg text-[#888888] mb-8 max-w-lg mx-auto lg:mx-0">
            {t('onboarding.subtitle')}
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
            <Link
              to="/register"
              className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-bold text-base shadow-orange-glow flex items-center justify-center gap-2 transition"
            >
              {t('onboarding.registerBtn')}
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/home"
              className="w-full sm:w-auto px-7 py-4 rounded-full bg-[#F8F7FC] hover:bg-[#E6E6FA] text-[#20002E] font-bold text-base transition text-center"
            >
              {t('onboarding.exploreGuest')}
            </Link>
          </div>

          <p className="mt-6 text-sm text-[#888888]">
            {t('onboarding.loginPrompt')}{' '}
            <Link to="/login" className="text-[#FF4B2B] font-bold hover:underline">
              {t('onboarding.loginLink')}
            </Link>
          </p>
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-[#888888] relative z-10">
        HostelSaathi &bull; Voice-First Multilingual Hostel Discovery Across India
      </footer>
    </div>
  );
}
