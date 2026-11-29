// Converts English, Hindi, and Hinglish spoken transcripts into a 10-digit Indian mobile number.

const DEVANAGARI_DIGITS = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const WORD_TO_DIGIT = {
  // English
  zero: '0', oh: '0', o: '0',
  one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9',
  // Hindi / Hinglish (Romanized)
  shunya: '0', sunya: '0', sifar: '0',
  ek: '1', ik: '1',
  do: '2',
  teen: '3', tin: '3',
  char: '4', chaar: '4',
  paanch: '5', panch: '5',
  chhe: '6', cheh: '6', che: '6', chhah: '6',
  saat: '7', sat: '7',
  aath: '8', ath: '8',
  nau: '9', no: '9',
  // Hindi (Devanagari words)
  'शून्य': '0', 'एक': '1', 'दो': '2', 'तीन': '3', 'चार': '4',
  'पांच': '5', 'पाँच': '5', 'छह': '6', 'छे': '6', 'सात': '7',
  'आठ': '8', 'नौ': '9',
};

const MULTIPLIERS = {
  double: 2,
  triple: 3,
  'डबल': 2,
  'ट्रिपल': 3,
};

export function parseSpokenMobileNumber(transcript) {
  if (!transcript) return '';

  // Replace Devanagari numerals with ASCII digits
  let normalized = String(transcript)
    .toLowerCase()
    .replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);

  // Tokenize words and digit sequences
  const tokens = normalized.split(/[\s,.-]+/).filter(Boolean);
  let digits = '';
  let repeat = 1;

  for (const token of tokens) {
    if (MULTIPLIERS[token]) {
      repeat = MULTIPLIERS[token];
      continue;
    }

    if (WORD_TO_DIGIT[token] !== undefined) {
      digits += WORD_TO_DIGIT[token].repeat(repeat);
      repeat = 1;
      continue;
    }

    const onlyDigits = token.replace(/\D/g, '');
    if (onlyDigits) {
      digits += repeat > 1 ? onlyDigits.repeat(repeat) : onlyDigits;
      repeat = 1;
    }
  }

  // Strip country code +91 or leading 0 if spoken as 11-12 digits
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  return digits.slice(0, 10);
}

export function isValidIndianMobile(mobile) {
  return /^[6-9]\d{9}$/.test(String(mobile || '').trim());
}

const CONTINUE_KEYWORDS = [
  'continue', 'next', 'proceed', 'submit', 'verify', 'login', 'go', 'ok', 'okay',
  'aage', 'aage badho', 'aage badhe', 'badho', 'chalo', 'bhejo', 'karo',
  'आगे', 'आगे बढ़ो', 'जारी', 'जारी रखें', 'लॉगिन', 'सत्यापित', 'चलो',
];

export function hasVoiceContinueCommand(transcript) {
  if (!transcript) return false;
  const lower = String(transcript).toLowerCase().trim();
  return CONTINUE_KEYWORDS.some((kw) => lower.includes(kw));
}

export function parseSpokenOtp(transcript) {
  if (!transcript) return '';
  let normalized = String(transcript)
    .toLowerCase()
    .replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);

  const tokens = normalized.split(/[\s,.-]+/).filter(Boolean);
  let digits = '';
  let repeat = 1;

  for (const token of tokens) {
    if (MULTIPLIERS[token]) {
      repeat = MULTIPLIERS[token];
      continue;
    }
    if (WORD_TO_DIGIT[token] !== undefined) {
      digits += WORD_TO_DIGIT[token].repeat(repeat);
      repeat = 1;
      continue;
    }
    const onlyDigits = token.replace(/\D/g, '');
    if (onlyDigits) {
      digits += repeat > 1 ? onlyDigits.repeat(repeat) : onlyDigits;
      repeat = 1;
    }
  }
  return digits.slice(0, 4);
}

export function speakVoiceFeedback(text, lang = 'en-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}
