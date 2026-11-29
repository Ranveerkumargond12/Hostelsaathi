/**
 * Parses natural-language voice commands (English / Hindi / Hinglish)
 * into structured HostelSaathi search filters.
 */

const CITIES = [
  'Lucknow',
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Bangalore',
  'Pune',
  'Jaipur',
  'Hyderabad',
  'Chennai',
];

const FACILITY_KEYWORDS = [
  { key: 'AC', words: ['ac', 'air conditioned', 'air conditioner', 'एसी'] },
  { key: 'Wi-Fi', words: ['wifi', 'wi-fi', 'internet', 'वाईफाई'] },
  { key: 'Food', words: ['food', 'mess', 'meals', 'tiffin', 'खाना'] },
  { key: 'Laundry', words: ['laundry', 'washing', 'कपड़े'] },
  { key: 'Gym', words: ['gym', 'fitness', 'जिम'] },
  { key: 'Parking', words: ['parking', 'bike', 'car', 'पार्किंग'] },
  { key: 'CCTV', words: ['cctv', 'camera'] },
  { key: 'Security', words: ['security', 'guard', 'सुरक्षा'] },
  { key: 'Attached Bathroom', words: ['attached bathroom', 'bathroom', 'washroom'] },
];

export function parseVoiceQuery(transcript = '') {
  const text = transcript.trim();
  const lower = text.toLowerCase();
  const filters = {
    q: '',
    city: '',
    gender: '',
    max_price: '',
    room_type: '',
    facilities: [],
  };

  // Detect City
  for (const city of CITIES) {
    if (lower.includes(city.toLowerCase())) {
      filters.city = city === 'Bangalore' ? 'Bengaluru' : city;
      break;
    }
  }
  if (!filters.city) {
    if (lower.includes('लखनऊ')) filters.city = 'Lucknow';
    else if (lower.includes('दिल्ली')) filters.city = 'Delhi';
    else if (lower.includes('मुंबई')) filters.city = 'Mumbai';
    else if (lower.includes('पुणे')) filters.city = 'Pune';
    else if (lower.includes('जयपुर')) filters.city = 'Jaipur';
    else if (lower.includes('बेंगलुरु')) filters.city = 'Bengaluru';
    else if (lower.includes('हैदराबाद')) filters.city = 'Hyderabad';
    else if (lower.includes('चेन्नई')) filters.city = 'Chennai';
  }

  // Detect Gender
  if (/\b(boy|boys|male|gents|लड़कों)\b/i.test(lower)) {
    filters.gender = 'boys';
  } else if (/\b(girl|girls|female|ladies|लड़कियों)\b/i.test(lower)) {
    filters.gender = 'girls';
  } else if (/\b(co-living|coliving|co living|unisex)\b/i.test(lower)) {
    filters.gender = 'co-living';
  }

  // Detect Max Budget (e.g. "under 6000", "below 5000", "5000 rupees", "6000 तक")
  const priceMatch = lower.match(/(?:under|below|less than|max|within|budget|rs\.?|₹)?\s*(\d{4,5})\s*(?:rupees|rs|inr|₹|तक)?/i);
  if (priceMatch && priceMatch[1]) {
    filters.max_price = priceMatch[1];
  }

  // Detect Room Type
  if (/single/i.test(lower)) filters.room_type = 'Single Sharing';
  else if (/double|twin/i.test(lower)) filters.room_type = 'Double Sharing';
  else if (/triple/i.test(lower)) filters.room_type = 'Triple Sharing';
  else if (/four|4/i.test(lower)) filters.room_type = 'Four Sharing';

  // Detect Facilities
  for (const fac of FACILITY_KEYWORDS) {
    if (fac.words.some((w) => lower.includes(w))) {
      filters.facilities.push(fac.key);
    }
  }

  // If no structured filter was matched, use raw text as keyword search
  if (
    !filters.city &&
    !filters.gender &&
    !filters.max_price &&
    !filters.room_type &&
    filters.facilities.length === 0
  ) {
    filters.q = text
      .replace(/^(find|show|search|get|look for)\s+/i, '')
      .replace(/\b(hostel|hostels|pg|near me|near my college)\b/gi, '')
      .trim();
  }

  return filters;
}
