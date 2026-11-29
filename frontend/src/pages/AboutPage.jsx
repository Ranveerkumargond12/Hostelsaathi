import React from 'react';
import { Link } from 'react-router-dom';
import { Mic, Globe, ShieldCheck, HeartHandshake } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';

export default function AboutPage() {
  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-gradient-to-br from-[#20002E] to-[#3c0057] text-white rounded-3xl p-8 sm:p-12 mb-10">
          <p className="text-xs uppercase font-bold text-[#FF4B2B] mb-2">About HostelSaathi</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold mb-4">Find Your Home Away From Home</h1>
          <p className="text-purple-200 max-w-2xl leading-relaxed">
            HostelSaathi is India&apos;s Voice-First, Multilingual Hostel Discovery and Booking Platform built for students and working professionals relocating across major Indian cities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          {[
            { icon: Mic, title: 'Voice-First Discovery', desc: 'Search naturally using your voice in English or Hindi to filter by city, budget, gender, and facilities.' },
            { icon: Globe, title: '8 Indian Languages', desc: 'Navigate the platform in English, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, and Kannada.' },
            { icon: ShieldCheck, title: 'Transparent Listings', desc: 'Every listing shows clear monthly rent, bed availability, nearby colleges, and hostel rules.' },
            { icon: HeartHandshake, title: 'Direct Owner Connection', desc: 'Submit booking requests directly and track owner approval status in real time.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white rounded-3xl p-6 border border-[#E6E6FA] shadow-card">
                <Icon className="w-8 h-8 text-[#FF4B2B] mb-3" />
                <h3 className="font-bold text-lg text-[#20002E] mb-1">{item.title}</h3>
                <p className="text-sm text-[#888888]">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <Link to="/explore" className="px-8 py-3.5 rounded-full bg-[#FF4B2B] text-white font-bold shadow-orange-glow inline-block">
            Start Exploring Hostels
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}
