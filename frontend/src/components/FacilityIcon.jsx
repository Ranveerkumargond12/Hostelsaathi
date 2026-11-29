import React from 'react';
import {
  Wind,
  Wifi,
  Utensils,
  Shirt,
  Dumbbell,
  Car,
  Video,
  ShieldCheck,
  Bath,
  Check,
} from 'lucide-react';

const ICON_MAP = {
  ac: Wind,
  'wi-fi': Wifi,
  wifi: Wifi,
  food: Utensils,
  laundry: Shirt,
  gym: Dumbbell,
  parking: Car,
  cctv: Video,
  security: ShieldCheck,
  'attached bathroom': Bath,
  bathroom: Bath,
};

export default function FacilityIcon({ name, className = 'w-4 h-4' }) {
  const key = (name || '').toLowerCase().trim();
  const Icon = ICON_MAP[key] || Check;
  return <Icon className={className} />;
}
