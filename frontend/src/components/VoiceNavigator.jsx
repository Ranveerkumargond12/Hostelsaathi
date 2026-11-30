import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mic, MicOff, X, ChevronDown, Volume2, Send, Square } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVoiceCommandRegistry } from '../context/VoiceCommandContext';
import { useLanguage } from '../context/LanguageContext';
import { getDashboardPath, isAdminUser } from '../utils/authorization';
import { parseSpokenMobileNumber } from '../utils/voicePhoneParser';

/**
 * Global Voice Navigator — floating mic button on EVERY page.
 * Mounted once in App.jsx → never unmounts → mic stays ON across route changes.
 * Processes both global nav commands AND page-specific commands registered via useVoiceCommands().
 */

const NAV_COMMANDS = [
  { patterns: ['dashboard', 'dash board', 'dashbord', 'daishbord', 'dashabord', 'my dashboard', 'open dashboard', 'go to dashboard', 'dashboard kholo', 'owner dashboard', 'hostel owner dashboard', 'मेरा डैशबोर्ड', 'डैशबोर्ड खोलो'], action: 'dashboard' },
  { patterns: ['home', 'hom', 'ghar', 'मुख्य', 'होम'], action: 'home' },
  { patterns: ['explore', 'expl', 'search hostel', 'find hostel', 'hostel dhundo', 'khojo', 'खोजो', 'एक्सप्लोर'], route: '/explore' },
  { patterns: ['my bookings', 'my booking', 'meri booking', 'मेरी बुकिंग', 'बुकिंग देखो'], route: '/my-bookings' },
  { patterns: ['saved', 'favourite', 'favorite', 'saved hostel', 'pasand', 'पसंद', 'सेव'], route: '/saved-hostels' },
  { patterns: ['notification', 'notif', 'alert', 'suchna', 'सूचना', 'नोटिफिकेशन'], route: '/notifications' },
  { patterns: ['profile', 'account', 'setting', 'mera account', 'profil', 'प्रोफाइल', 'अकाउंट'], route: '/profile' },
  { patterns: ['owner home', 'मालिक डैशबोर्ड'], route: '/owner' },
  { patterns: ['add room', 'new room', 'room jodo', 'नया कमरा'], route: '/owner/manage-rooms' },
  { patterns: ['add hostel', 'and hostel', 'add a hostel', 'hostel add karo', 'hostel jodo', 'नया हॉस्टल'], route: '/owner/create-hostel' },
  { patterns: ['manage hostels', 'my hostels', 'hostel manage', 'मेरे हॉस्टल'], route: '/owner/manage-hostels' },
  { patterns: ['manage rooms', 'my rooms', 'kamre manage', 'कमरे मैनेज'], route: '/owner/manage-rooms' },
  { patterns: ['booking requests', 'owner bookings', 'booking request', 'pending bookings', 'pending booking', "today's pending bookings", 'बुकिंग रिक्वेस्ट'], route: '/owner/booking-requests' },
  { patterns: ['admin dashboard', 'admin home', 'एडमिन डैशबोर्ड'], route: '/admin' },
  { patterns: ['manage users', 'all users', 'users page', 'यूजर मैनेज'], route: '/admin/users' },
  { patterns: ['admin hostels', 'all hostels', 'hostels page', 'pending verification', 'hostel verification', 'एडमिन हॉस्टल'], route: '/admin/hostels' },
  { patterns: ['admin bookings', 'all bookings', 'बुकिंग मैनेज'], route: '/admin/bookings' },
  { patterns: ['admin payments', 'all payments', 'payment records', 'पेमेंट रिकॉर्ड'], route: '/admin/payments' },
  { patterns: ['admin notifications', 'send announcement', 'announcements', 'अनाउंसमेंट'], route: '/admin/notifications' },
  { patterns: ['about', 'ke baare', 'हमारे बारे', 'अबाउट'], route: '/about' },
  { patterns: ['contact', 'sampark', 'संपर्क', 'कॉन्टैक्ट'], route: '/contact' },
  { patterns: ['login', 'sign in', 'log in', 'लॉगिन'], route: '/login' },
  { patterns: ['register', 'sign up', 'signup', 'new account', 'रजिस्टर'], route: '/register' },
  { patterns: ['voice help', 'voice commands', 'command help', 'आवाज कमांड मदद'], action: 'help' },
  { patterns: ['english mode', 'speak english', 'अंग्रेजी मोड'], action: 'english' },
  { patterns: ['hindi mode', 'speak hindi', 'हिंदी मोड'], action: 'hindi' },
  { patterns: ['back', 'piche', 'wapas', 'go back', 'वापस', 'पीछे'], action: 'back' },
  { patterns: ['logout', 'logout now', 'log out', 'log out now', 'log me out', 'sign out', 'sign me out', 'bahar', 'बाहर', 'लॉगआउट'], action: 'logout' },
  { patterns: ['scroll down', 'neeche', 'niche', 'नीचे'], action: 'scroll_down' },
  { patterns: ['scroll up', 'upar', 'ऊपर'], action: 'scroll_up' },
  { patterns: ['top', 'sabse upar', 'ऊपर जाओ'], action: 'scroll_top' },
];

const DEVA_MAP = {
  'अ':'a','आ':'aa','इ':'i','ई':'i','उ':'u','ऊ':'u','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऋ':'ri',
  'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'n','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'n',
  'ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n',
  'प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h',
  'क़':'q','ख़':'kh','ग़':'g','ज़':'z','ड़':'d','ढ़':'dh','फ़':'f',
  'ा':'a','ि':'i','ी':'i','ु':'u','ू':'u','े':'e','ै':'ai','ो':'o','ौ':'au','ृ':'ri',
  'ं':'n','ँ':'n','ः':'h','्':'','़':'',
};

function devanagariToLatin(str) {
  let out = '';
  for (const ch of str) {
    out += DEVA_MAP[ch] !== undefined ? DEVA_MAP[ch] : ch;
  }
  return out;
}

function normalizePhonetic(str) {
  return devanagariToLatin(str.toLowerCase())
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/ck/g, 'k')
    .replace(/(.)\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripSchwa(str) {
  return str.replace(/(?<=[bcdfghjklmnpqrstvwxyz])a/g, '');
}

function matchAny(transcript, patterns) {
  const lower = transcript.toLowerCase().trim();
  const phonetic = normalizePhonetic(transcript);
  const schwa = stripSchwa(phonetic);
  return patterns.some((p) => {
    const pLower = p.toLowerCase();
    if (lower.includes(pLower)) return true;
    const pPhonetic = normalizePhonetic(p);
    if (pPhonetic.length < 2) return false;
    if (phonetic.includes(pPhonetic)) return true;
    const pSchwa = stripSchwa(pPhonetic);
    return pSchwa.length >= 3 && schwa.includes(pSchwa);
  });
}

function visible(element) {
  if (!element || element.disabled || element.getAttribute('aria-disabled') === 'true') return false;
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
}

function controlName(element) {
  const label = element.labels?.[0]?.textContent;
  const nearbyLabel = element.closest('div')?.querySelector(':scope > label')?.textContent;
  return (element.getAttribute('aria-label') || element.getAttribute('title') || label || nearbyLabel || element.placeholder || element.innerText || element.value || '')
    .replace(/\s+/g, ' ').trim();
}

function isSensitiveAction(name) {
  return /\b(pay|payment|book|booking|cancel|delete|remove|reject|approve|submit|register|save profile|update profile|logout|log out)\b/i.test(name) ||
    /भुगतान|पेमेंट|बुक|कैंसल|रद्द|डिलीट|हटाएं|हटाना|सबमिट|रजिस्टर|लॉगआउट/.test(name);
}

function getEditableFields() {
  const candidates = [...document.querySelectorAll('input:not([type="password"]):not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, select, [data-voice-select]')]
    .filter((field) => visible(field) && !field.readOnly && field.getAttribute('autocomplete') !== 'one-time-code')
    .filter((field) => !field.closest('[data-voice-assistant]'))
    .filter((field) => !/password|otp|one.?time|secret|card|cvv|pin/i.test(`${field.name} ${field.id} ${field.type} ${controlName(field)}`));
  const activeFormCandidate = document.activeElement?.closest?.('form');
  const activeForm = activeFormCandidate && !activeFormCandidate.closest('[data-voice-assistant]') ? activeFormCandidate : null;
  const firstVisibleForm = [...document.querySelectorAll('form')].find((form) => !form.closest('[data-voice-assistant]') && visible(form) && candidates.some((field) => form.contains(field)));
  const targetForm = activeForm || firstVisibleForm;
  if (targetForm) return candidates.filter((field) => targetForm.contains(field));
  return candidates.filter((field) => !field.closest('header, nav'));
}

function getFormVoiceExtras() {
  const activeForm = document.activeElement?.closest?.('form');
  const form = activeForm && !activeForm.closest('[data-voice-assistant]')
    ? activeForm
    : [...document.querySelectorAll('form')].find((candidate) =>
      !candidate.closest('[data-voice-assistant]') && visible(candidate) && getEditableFields().some((field) => candidate.contains(field))
    );
  if (!form) return [];
  const facilityButtons = [...form.querySelectorAll('button[type="button"]')].filter(visible);
  const photoInputs = [...form.querySelectorAll('input[type="file"]')].filter(visible);
  return [...facilityButtons, ...photoInputs];
}

function findNamedField(fields, spoken) {
  const requested = normalizePhonetic(spoken).replace(/^(?:field|form field)\s+/, '').trim();
  if (!requested) return null;
  return fields.find((field) => normalizePhonetic(controlName(field)) === requested) ||
    (requested.length >= 4 ? fields.find((field) => normalizePhonetic(controlName(field)).endsWith(requested)) : null);
}

function parseSpokenDate(value) {
  const devanagariDigits = '०१२३४५६७८९';
  const text = String(value || '').replace(/[०-९]/g, (digit) => String(devanagariDigits.indexOf(digit))).trim();
  const monthNames = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
    may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
    sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11,
    dec: 12, december: 12,
  };
  let year; let month; let day;
  const iso = text.match(/\b(\d{4})[-/.\s](\d{1,2})[-/.\s](\d{1,2})\b/);
  const monthWord = text.toLowerCase().match(/\b([a-z]+)\b/);
  if (iso) {
    [, year, month, day] = iso;
  } else if (monthWord && monthNames[monthWord[1]]) {
    month = monthNames[monthWord[1]];
    const numbers = text.match(/\d{1,4}/g) || [];
    if (numbers.length < 2) return null;
    const first = Number(numbers[0]);
    const second = Number(numbers[1]);
    if (first > 31) { year = first; day = second; }
    else { day = first; year = second; }
  } else {
    const numeric = text.match(/\b(\d{1,2})\s*[-/. ]\s*(\d{1,2})\s*[-/. ]\s*(\d{2,4})\b/);
    if (!numeric) return null;
    [, day, month, year] = numeric;
  }

  day = Number(day); month = Number(month); year = Number(year);
  if (year < 100) year += year >= 70 ? 1900 : 2000;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function setEditableValue(field, value) {
  if (field.hasAttribute('data-voice-select')) {
    let options = [];
    try { options = JSON.parse(field.dataset.voiceOptions || '[]'); } catch {}
    const normalized = normalizePhonetic(value);
    const option = options.find((item) => {
      const optionText = normalizePhonetic(item.label);
      return optionText === normalized || optionText.includes(normalized) || normalized.includes(optionText);
    });
    if (!option) return false;
    field.dataset.voiceSelectedValue = option.value;
    field.click();
  } else if (field.tagName === 'SELECT') {
    const normalized = normalizePhonetic(value);
    const option = [...field.options].find((item) => {
      const optionText = normalizePhonetic(item.textContent);
      return optionText === normalized || optionText.includes(normalized) || normalized.includes(optionText);
    });
    if (!option) return false;
    field.value = option.value;
  } else {
    const spokenPhone = field.type === 'tel' ? parseSpokenMobileNumber(value) : '';
    const spokenDate = field.type === 'date' ? parseSpokenDate(value) : '';
    if (field.type === 'date' && !spokenDate) return false;
    const cleanValue = field.type === 'number'
      ? value.replace(/[₹,\s]/g, '')
      : field.type === 'date' ? spokenDate
      : field.type === 'tel' && spokenPhone.length === 10 ? spokenPhone : value;
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set;
    if (setter) setter.call(field, cleanValue);
    else field.value = cleanValue;
  }
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

export default function VoiceNavigator() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const registry = useVoiceCommandRegistry();
  const { languages, setLanguage: setSiteLanguage } = useLanguage();

  const open = Boolean(registry?.panelOpen);
  const setOpen = useCallback((val) => {
    if (registry?.setPanelOpen) registry.setPanelOpen(val);
  }, [registry]);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const [heard, setHeard] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState(() => localStorage.getItem('hs_voice_language') || 'en-IN');
  const [pendingActionLabel, setPendingActionLabel] = useState('');
  const [dictationMode, setDictationMode] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [textCommand, setTextCommand] = useState('');
  const [history, setHistory] = useState([]);
  const [voiceError, setVoiceError] = useState('');
  const [focusedSelectMenu, setFocusedSelectMenu] = useState(null);

  const recognitionRef = useRef(null);
  const manualStopRef = useRef(false);
  const listeningRef = useRef(false);
  const autoHideRef = useRef(null);
  const restartTimerRef = useRef(null);
  const pendingActionRef = useRef(null);
  const pendingTimerRef = useRef(null);
  const dictationModeRef = useRef(false);
  const dictationFieldRef = useRef(null);
  const textInputRef = useRef(null);
  const assistantSpeakingRef = useRef(false);
  const responseRef = useRef('');

  useEffect(() => {
    const updateFocusedSelect = (event) => {
      const pointerTarget = event.type === 'pointermove'
        ? document.elementFromPoint(event.clientX, event.clientY)
        : event.target;
      const select = pointerTarget instanceof HTMLSelectElement ? pointerTarget : pointerTarget.closest?.('select');
      const shouldOpen = event.type === 'pointerover' || event.type === 'pointermove' || dictationModeRef.current;
      if (!select || !shouldOpen || select.disabled || select.closest('[data-voice-assistant]')) {
        if (event.type === 'focusin') setFocusedSelectMenu(null);
        if (event.type === 'pointermove' && focusedSelectMenu?.select) {
          const menuRect = document.querySelector('[data-voice-select-menu]')?.getBoundingClientRect();
          const pointerInsideMenu = menuRect && event.clientX >= menuRect.left && event.clientX <= menuRect.right && event.clientY >= menuRect.top && event.clientY <= menuRect.bottom;
          if (!pointerInsideMenu) setFocusedSelectMenu(null);
        }
        return;
      }
      if (focusedSelectMenu?.select === select) return;
      const rect = select.getBoundingClientRect();
      const options = [...select.options]
        .filter((option) => !option.disabled && option.value !== '')
        .map((option) => ({ value: option.value, label: option.textContent.trim() }));
      setFocusedSelectMenu({ select, options, rect: { left: rect.left, bottom: rect.bottom, width: rect.width } });
    };
    const closeOnChange = (event) => {
      if (event.target === focusedSelectMenu?.select) setFocusedSelectMenu(null);
    };
    const closeOnOutsidePointer = (event) => {
      if (event.target !== focusedSelectMenu?.select && !event.target.closest?.('[data-voice-select-menu]')) {
        setFocusedSelectMenu(null);
      }
    };
    const refreshPosition = () => {
      setFocusedSelectMenu((current) => {
        if (!current?.select?.isConnected) return null;
        const rect = current.select.getBoundingClientRect();
        return { ...current, rect: { left: rect.left, bottom: rect.bottom, width: rect.width } };
      });
    };
    document.addEventListener('focusin', updateFocusedSelect);
    document.addEventListener('pointerover', updateFocusedSelect);
    document.addEventListener('pointermove', updateFocusedSelect);
    document.addEventListener('change', closeOnChange);
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    window.addEventListener('resize', refreshPosition);
    window.addEventListener('scroll', refreshPosition, true);
    return () => {
      document.removeEventListener('focusin', updateFocusedSelect);
      document.removeEventListener('pointerover', updateFocusedSelect);
      document.removeEventListener('pointermove', updateFocusedSelect);
      document.removeEventListener('change', closeOnChange);
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      window.removeEventListener('resize', refreshPosition);
      window.removeEventListener('scroll', refreshPosition, true);
    };
  }, [focusedSelectMenu?.select]);

  const chooseFocusedSelectOption = (option) => {
    const select = focusedSelectMenu?.select;
    if (!select) return;
    select.value = option.value;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    select.focus();
    setFocusedSelectMenu(null);
  };

  const chooseSpeechLanguage = useCallback((code) => {
    setSpeechLanguage(code);
    localStorage.setItem('hs_voice_language', code);
  }, []);

  // Voice commands give on-screen feedback only; do not speak replies aloud.
  const speakResponse = useCallback(() => {}, []);

  const addHistory = useCallback((input, response) => {
    setHistory((items) => [{ input, response, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...items].slice(0, 6));
  }, []);

  // Hide only on OTP page — it has its own mic. Keep this as render state,
  // not an early return, so every hook below runs on every route render.
  const isOtpPage = location.pathname.startsWith('/verify-otp');

  const autoHideStatus = useCallback((ms = 2500) => {
    clearTimeout(autoHideRef.current);
    autoHideRef.current = setTimeout(() => {
      setStatus(listeningRef.current
        ? (dictationModeRef.current ? 'Dictation is on. Speak the next field value…' : 'Listening for commands… tap the mic to stop.')
        : '');
      setHeard('');
    }, ms);
  }, []);

  const requestConfirmation = useCallback((label, run) => {
    clearTimeout(pendingTimerRef.current);
    pendingActionRef.current = { label, run, expiresAt: Date.now() + 10000 };
    setPendingActionLabel(label);
    setStatus(`Say “confirm” to continue: ${label}`);
    clearTimeout(autoHideRef.current);
    pendingTimerRef.current = setTimeout(() => {
      pendingActionRef.current = null;
      setPendingActionLabel('');
      setStatus('Confirmation expired. Say the command again if needed.');
      autoHideStatus(3000);
    }, 10000);
  }, [autoHideStatus]);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    listeningRef.current = false;
    clearTimeout(restartTimerRef.current);
    setListening(false);
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    try { recognition?.stop(); } catch {}
  }, []);

  const handleNavCommand = useCallback((cmd) => {
    if (cmd.action === 'back') { navigate(-1); return; }
    if (cmd.action === 'scroll_down') { window.scrollBy({ top: 450, behavior: 'smooth' }); return; }
    if (cmd.action === 'scroll_up') { window.scrollBy({ top: -450, behavior: 'smooth' }); return; }
    if (cmd.action === 'scroll_top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (cmd.action === 'logout') {
      requestConfirmation('Log out', () => {
        if (logout) logout();
        navigate('/login');
      });
      return;
    }
    if (cmd.action === 'dashboard') {
      if (!user) {
        setStatus('Please log in first to open your dashboard.');
        navigate('/login');
        return;
      }
      navigate(getDashboardPath(user));
      return;
    }
    if (cmd.action === 'home') {
      navigate('/home');
      return;
    }
    if (cmd.action === 'help') { setOpen(true); setShowHelp(true); return; }
    if (cmd.action === 'english') { setSiteLanguage('en'); chooseSpeechLanguage('en-IN'); return; }
    if (cmd.action === 'hindi') { setSiteLanguage('hi'); chooseSpeechLanguage('hi-IN'); return; }
    const adminRoute = cmd.route?.startsWith('/admin');
    const ownerRoute = cmd.route?.startsWith('/owner');
    if (adminRoute && !isAdminUser(user)) {
      setStatus('Admin access requires an authorized admin account.');
      return;
    }
    if (ownerRoute && !['owner', 'admin'].includes(user?.role)) {
      setStatus('This page is available to hostel owners after login.');
      return;
    }
    if (cmd.route && ['/my-bookings', '/saved-hostels', '/profile', '/notifications'].includes(cmd.route) && !user) {
      setStatus('Please log in first to open your account page.');
      navigate('/login');
      return;
    }
    navigate(cmd.route);
  }, [navigate, user, logout, setOpen, chooseSpeechLanguage, setSiteLanguage, requestConfirmation]);

  const processTranscript = useCallback((transcript) => {
    const lower = transcript.toLowerCase().trim();
    const phonetic = normalizePhonetic(transcript);

    if (/^(start|shuru|shuru karo|start dictation|start direction|start dictation mode|start form entry|form start|form entry|form fill mode|fill this form|dictation mode)$/.test(phonetic) || /^(शुरू|शुरू करें|शुरू करो|শুরু|শুরু করুন|শুরু করো|স্টার্ট|தொடங்கு|தொடங்குங்கள்|ప్రారంభించు|ప్రారంభించండి|શરૂ|શરૂ કરો|ಪ್ರಾರಂಭಿಸಿ|ಆರಂಭಿಸಿ)$/i.test(lower)) {
      dictationModeRef.current = true;
      setDictationMode(true);
      const firstField = getEditableFields()[0];
      dictationFieldRef.current = firstField || null;
      firstField?.focus();
      responseRef.current = firstField ? 'Dictation is on. Speak the first field value.' : 'There are no fillable form fields on this page.';
      setStatus('Dictation on. Speak one field value at a time, in form order. Say “stop dictation” to exit.');
      clearTimeout(autoHideRef.current);
      return true;
    }
    if (/^(stop dictation|stop direction|stop form entry|voice commands mode|exit dictation)$/.test(phonetic) || /^(বন্ধ করুন|বন্ধ করো|நிறுத்து|ఆపండి)$/i.test(lower)) {
      dictationModeRef.current = false;
      dictationFieldRef.current = null;
      setDictationMode(false);
      setStatus('Dictation off. Voice commands are active.');
      autoHideStatus(3500);
      return true;
    }
    if (dictationModeRef.current) {
      if (/^(next field|skip field|next|skip|agla|aage)$/.test(phonetic) || /^(अगला फ़ील्ड|अगला फील्ड|छोड़ो|आगे)$/i.test(lower)) {
        const fields = getEditableFields();
        const currentField = document.activeElement !== document.body ? document.activeElement : dictationFieldRef.current;
        const current = fields.indexOf(currentField);
        const extras = getFormVoiceExtras();
        const extraIndex = extras.indexOf(currentField);
        const nextField = current >= 0
          ? fields[current + 1] || extras[0]
          : extraIndex >= 0 ? extras[extraIndex + 1] : fields[0] || extras[0];
        if (nextField) {
          dictationFieldRef.current = nextField;
          nextField.focus();
          if (nextField.type === 'file') {
            setStatus('Photo upload is next. Choose the photos manually, then say next field.');
          } else if (nextField.matches('button[type="button"]')) {
            setStatus(`Next: ${controlName(nextField) || 'facility'}. Say check and its name, or say next field.`);
          } else {
            setStatus(`Next field: ${controlName(nextField) || 'field'}. Speak its value.`);
          }
        } else {
          dictationFieldRef.current = null;
          setStatus('There are no more fields. Say “stop dictation” to exit.');
        }
        return true;
      }
      const pageFacilityCommand = registry?.getPageCommands().find((command) =>
        /^(select|clear|publish) /i.test(command.description || '') && command.patterns?.some((pattern) => matchAny(lower, [pattern]))
      );
      if (pageFacilityCommand) {
        pageFacilityCommand.handler(transcript);
        setStatus(`${pageFacilityCommand.description}.`);
        return true;
      }
      const facilityMatch = phonetic.match(/^(check|select|uncheck|deselect)\s+(.+)$/);
      if (facilityMatch) {
        const shouldCheck = facilityMatch[1] === 'check' || facilityMatch[1] === 'select';
        const option = [...document.querySelectorAll('input[type="checkbox"], input[type="radio"]')]
          .filter(visible)
          .find((field) => {
            const name = normalizePhonetic(controlName(field));
            return name && (name.includes(facilityMatch[2]) || facilityMatch[2].includes(name));
          });
        if (option) {
          if (option.checked !== shouldCheck) option.click();
          setStatus(`${shouldCheck ? 'Selected' : 'Cleared'} ${controlName(option)}.`);
          return true;
        }
        const target = facilityMatch[2].replace(/\s/g, '');
        const safeButton = [...document.querySelectorAll('button')].filter(visible).find((button) => {
          const name = normalizePhonetic(controlName(button)).replace(/\s/g, '');
          return name && !isSensitiveAction(name) && (name === target || name.includes(target) || target.includes(name));
        });
        if (safeButton) {
          safeButton.click();
          setStatus(`Selected ${controlName(safeButton)}.`);
          return true;
        }
      }
      if (dictationFieldRef.current?.matches?.('button[type="button"]')) {
        setStatus('You are at Facilities. Say check Wi-Fi, check AC, or next field.');
        return true;
      }
      if (dictationFieldRef.current?.type === 'file') {
        setStatus('Choose the hostel photos using the file picker, then say next field.');
        return true;
      }
      const fields = getEditableFields();
      const namedField = findNamedField(fields, phonetic);
      if (namedField) {
        dictationFieldRef.current = namedField;
        namedField.focus();
        responseRef.current = `Selected ${controlName(namedField)}. Now say its value.`;
        setStatus(`Selected ${controlName(namedField)}. Now speak its value.`);
        return true;
      }
      const activeField = fields.includes(document.activeElement)
        ? document.activeElement
        : fields.includes(dictationFieldRef.current) ? dictationFieldRef.current : fields[0];
      if (!activeField) {
        setStatus('No fillable form fields found on this page.');
        autoHideStatus(3500);
        return true;
      }
      if (!setEditableValue(activeField, transcript.trim())) {
        if (activeField.type === 'date') {
          setStatus('Date not understood. Say day, month, year, for example 15 December 2026.');
          return true;
        }
        setStatus(`“${transcript}” is not an available option for ${controlName(activeField)}. Say “next field” to skip.`);
        return true;
      }
      const nextField = fields[fields.indexOf(activeField) + 1];
      const extras = getFormVoiceExtras();
      const followingControl = nextField || extras[0];
      if (followingControl) {
        dictationFieldRef.current = followingControl;
        followingControl.focus();
        if (followingControl.type === 'file') {
          setStatus(`Filled ${controlName(activeField) || 'field'}. Photo upload is next; choose files manually.`);
        } else if (followingControl.matches('button[type="button"]')) {
          setStatus(`Filled ${controlName(activeField) || 'field'}. Next: Facilities. Say check and a facility name, or next field.`);
        } else {
          setStatus(`Filled ${controlName(activeField) || 'field'}. Next: ${controlName(followingControl) || 'field'}.`);
        }
      } else {
        dictationModeRef.current = false;
        dictationFieldRef.current = null;
        setDictationMode(false);
        setStatus('All voice-fillable fields are done. Review the form before saving.');
        autoHideStatus(5000);
      }
      return true;
    }

    const languageMatch = phonetic.match(/^(?:change|switch|set|select)\s+(?:website\s+)?language(?:\s+to)?\s+(.+)$/) ||
      phonetic.match(/^language\s+(.+)$/) || phonetic.match(/^(.+?)\s+(?:language|bhasha)$/);
    const requestedLanguage = languageMatch?.[1] || phonetic;
    const selectedLanguage = languages.find((item) => {
      const aliases = [item.name, item.native, item.code]
        .filter(Boolean)
        .map((alias) => normalizePhonetic(alias));
      if (item.code === 'en') aliases.push('angrezi', 'angreji');
      if (item.code === 'hi') aliases.push('hindee');
      return aliases.some((alias) => alias.length > 2 && (requestedLanguage === alias || requestedLanguage.includes(alias)));
    }) || languages.find((item) => lower.includes(item.native));
    const languageIntent = Boolean(languageMatch) ||
      (/\b(language|bhasha)\b/.test(phonetic) && /\b(change|switch|set|select|badal|badlo|badle|karo|kar do|kaise)\b/.test(phonetic)) ||
      /भाषा|बदलें|बदलो|भाषा बदल/.test(lower);
    if (selectedLanguage && (languageIntent || /^(english|hindi|bengali|tamil|telugu|marathi|gujarati|kannada|malayalam|punjabi|angrezi|angreji|hindee)$/.test(phonetic))) {
      setSiteLanguage(selectedLanguage.code);
      const nextSpeechCode = selectedLanguage.speechCode || 'en-IN';
      chooseSpeechLanguage(nextSpeechCode);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.lang = nextSpeechCode;
          recognitionRef.current.stop();
        } catch {}
      }
      setStatus(`Website language changed to ${selectedLanguage.name}.`);
      autoHideStatus(3000);
      return true;
    }
    if (languageIntent && !selectedLanguage) {
      setStatus('Which language? Say “English language” or “Hindi language”.');
      autoHideStatus(4500);
      return true;
    }

    if (/^(read (this )?page|summari[sz]e (this )?page|page summary|what is on this page|page ka summary|is page par kya hai|page ki jankari)$/.test(phonetic)) {
      const page = document.querySelector('main, [role="main"]') || document.body.cloneNode(true);
      page.querySelectorAll('[data-voice-assistant], header, nav, footer').forEach((element) => element.remove());
      const pageText = (page.innerText || '').replace(/\s+/g, ' ').trim();
      if (!pageText) {
        responseRef.current = 'There is no readable page content on this screen yet.';
      } else {
        responseRef.current = `This page shows: ${pageText.slice(0, 420)}${pageText.length > 420 ? '…' : ''}`;
      }
      setStatus('Reading the information currently shown on this page.');
      return true;
    }

    // Explicit confirmation is required before voice can trigger a consequential control.
    if (/^(confirm|yes confirm|haan confirm|ha confirm|kanfirm|kanpharm|pusthi|pushti|han pushti)$/.test(phonetic) || /^(confirm|yes confirm|कन्फर्म|कनफर्म|पुष्टि|पुष्टि करें|हाँ पुष्टि|हाँ पुष्टि करें)$/i.test(lower)) {
      const pending = pendingActionRef.current;
      if (!pending || Date.now() > pending.expiresAt) {
        pendingActionRef.current = null;
        setPendingActionLabel('');
        setStatus('No action is waiting for confirmation.');
        autoHideStatus(2500);
        return true;
      }
      pendingActionRef.current = null;
      clearTimeout(pendingTimerRef.current);
      setPendingActionLabel('');
      pending.run();
      setStatus(`Confirmed: ${pending.label}`);
      autoHideStatus(2500);
      return true;
    }
    if (pendingActionRef.current && (/^(cancel|stop|no|nahin|radd)$/.test(phonetic) || /^(नहीं|रद्द|रद्द करें|मत करो|रोकें)$/i.test(lower))) {
      pendingActionRef.current = null;
      clearTimeout(pendingTimerRef.current);
      setPendingActionLabel('');
      setStatus('Pending action cancelled.');
      autoHideStatus(2000);
      return true;
    }

    // 1. Check page-specific commands first (higher priority)
    if (registry) {
      const pageCmds = registry.getPageCommands();
      for (const cmd of pageCmds) {
        const isMatch = cmd.matcher
          ? cmd.matcher(transcript, lower)
          : (cmd.patterns && matchAny(lower, cmd.patterns));
        if (isMatch) {
          const label = cmd.description || transcript;
          if (cmd.confirmationRequired || isSensitiveAction(`${label} ${cmd.patterns?.join(' ') || ''}`)) {
            requestConfirmation(label, () => cmd.handler(transcript));
          } else {
            setStatus(`✅ ${label}`);
            cmd.handler(transcript);
            autoHideStatus(2000);
          }
          return true;
        }
      }
    }

    // Every screen can operate its visible controls by name. Secret fields are excluded.
    const toggleMatch = phonetic.match(/^(check|uncheck|select|deselect)\s+(.+)$/);
    if (toggleMatch) {
      const shouldCheck = toggleMatch[1] === 'check' || toggleMatch[1] === 'select';
      const field = [...document.querySelectorAll('input[type="checkbox"], input[type="radio"]')]
        .filter(visible)
        .find((item) => {
          const name = normalizePhonetic(controlName(item));
          return name && (name.includes(toggleMatch[2]) || toggleMatch[2].includes(name));
        });
      if (field) {
        if (field.checked !== shouldCheck) field.click();
        setStatus(`${shouldCheck ? 'Selected' : 'Cleared'} ${controlName(field) || 'option'}.`);
        autoHideStatus(2500);
        return true;
      }
      const target = toggleMatch[2].replace(/\s/g, '');
      const safeButton = [...document.querySelectorAll('button')].filter(visible).find((button) => {
        const name = normalizePhonetic(controlName(button)).replace(/\s/g, '');
        return name && !isSensitiveAction(name) && (name === target || name.includes(target) || target.includes(name));
      });
      if (safeButton) {
        safeButton.click();
        setStatus(`${shouldCheck ? 'Selected' : 'Cleared'} ${controlName(safeButton)}.`);
        autoHideStatus(2500);
        return true;
      }
    }
    const searchMatch = phonetic.match(/^search for\s+(.+)$/);
    const fillMatch = phonetic.match(/^(?:fill|enter|type|bharo|bhar do|likho)\s+(.+?)\s+(?:with|as|in|me|mein)\s+(.+)$/) ||
      phonetic.match(/^(.+?)\s+(?:is|=)\s+(.+)$/);
    if (fillMatch || searchMatch) {
      const fieldName = searchMatch ? 'search' : fillMatch[1];
      const value = searchMatch ? searchMatch[1] : fillMatch[2];
      const field = getEditableFields().find((item) => {
        const name = normalizePhonetic(controlName(item));
        return name && (name.includes(fieldName) || fieldName.includes(name));
      });
      if (field) {
        if (!setEditableValue(field, value)) { setStatus(`No option matched “${value}”.`); autoHideStatus(2500); return true; }
        field.focus();
        setStatus(`Filled ${controlName(field) || 'field'}. Review before submitting.`);
        autoHideStatus(3000);
        return true;
      }
    }

    const fieldPrompt = phonetic.replace(/^(?:select|focus|open|field)\s+/, '');
    const requestedField = findNamedField(getEditableFields(), fieldPrompt);
    if (requestedField) {
      dictationModeRef.current = true;
      dictationFieldRef.current = requestedField;
      setDictationMode(true);
      requestedField.focus();
      responseRef.current = `Selected ${controlName(requestedField)}. Now say its value.`;
      setStatus(`Selected ${controlName(requestedField)}. Now say its value.`);
      return true;
    }

    const clickMatch = phonetic.match(/^(?:click|press|open|select|button|dabao|kholo)\s+(.+)$/);
    if (/^(?:submit form|submit|form submit)$/.test(phonetic)) {
      const form = [...document.querySelectorAll('form')].find(visible);
      if (form) {
        const label = 'Submit form';
        requestConfirmation(label, () => form.requestSubmit());
        return true;
      }
    }
    if (clickMatch) {
      const target = clickMatch[1].replace(/\s+(?:button|link)$/, '').trim();
      const controls = [...document.querySelectorAll('button, a[href], [role="button"], input[type="submit"]')]
        .filter(visible);
      const control = controls.find((item) => normalizePhonetic(controlName(item)) === target) ||
        controls.find((item) => {
          const name = normalizePhonetic(controlName(item));
          return target.length > 1 && (name.includes(target) || target.includes(name));
        });
      if (control) {
        const label = controlName(control) || target;
        const run = () => control.click();
        if (isSensitiveAction(label)) {
          requestConfirmation(label, run);
        } else {
          run();
          setStatus(`Activated: ${label}`);
          autoHideStatus(2000);
        }
        return true;
      }
    }

    // Let a spoken visible label activate the same control without requiring
    // a literal "click" prefix (for example, just saying "approve").
    if (!clickMatch && phonetic.length >= 3 && !NAV_COMMANDS.some((command) => matchAny(lower, command.patterns))) {
      const controls = [...document.querySelectorAll('button, a[href], [role="button"], input[type="submit"]')]
        .filter(visible)
        .filter((item) => !item.closest('[data-voice-assistant]') || item.closest('[data-voice-select-menu]'));
      const exactMatches = controls.filter((item) => normalizePhonetic(controlName(item)) === phonetic);
      let control = exactMatches.length === 1 ? exactMatches[0] : null;

      if (!control && exactMatches.length === 0) {
        const labelMatches = controls.filter((item) => {
          const name = normalizePhonetic(controlName(item));
          return name.length >= 3 && phonetic.includes(name);
        });
        if (labelMatches.length === 1) control = labelMatches[0];
        else if (labelMatches.length > 1) {
          const contextual = labelMatches.filter((item) => {
            const name = normalizePhonetic(controlName(item));
            const remainingWords = phonetic.split(name).join(' ').split(/\s+/).filter((word) => word.length > 2);
            const context = normalizePhonetic(item.closest('article, [role="row"], .bg-white')?.innerText || item.parentElement?.parentElement?.innerText || '');
            return remainingWords.length > 0 && remainingWords.every((word) => context.includes(word));
          });
          if (contextual.length === 1) control = contextual[0];
          else {
            setStatus(`Several controls are named “${normalizePhonetic(controlName(labelMatches[0]))}”. Say the option name with its item name.`);
            autoHideStatus(4000);
            return true;
          }
        }
      }

      if (control) {
        const label = controlName(control) || phonetic;
        const run = () => control.click();
        if (isSensitiveAction(label)) requestConfirmation(label, run);
        else {
          run();
          setStatus(`Activated: ${label}`);
          autoHideStatus(2000);
        }
        return true;
      }
      if (exactMatches.length > 1) {
        setStatus(`Several controls are named “${phonetic}”. Say the option name with its item name.`);
        autoHideStatus(4000);
        return true;
      }
    }

    // 2. Fall back to global nav commands
    for (const cmd of NAV_COMMANDS) {
      if (matchAny(lower, cmd.patterns)) {
        setStatus(`🧭 Navigating...`);
        handleNavCommand(cmd);
        if (!pendingActionRef.current) autoHideStatus(1500);
        return true;
      }
    }

    return false;
  }, [registry, handleNavCommand, autoHideStatus, requestConfirmation, languages, setSiteLanguage, user, chooseSpeechLanguage]);

  const startListening = useCallback(() => {
    if (speaking && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
      setVoiceError('Speech recognition is not supported in this browser. You can type commands in the voice panel.');
      setStatus('Voice not supported in this browser.');
      autoHideStatus(3000);
      return;
    }

    if (listening) {
      stopListening();
      setStatus('Mic stopped.');
      autoHideStatus(1800);
      return;
    }

    manualStopRef.current = false;
    clearTimeout(restartTimerRef.current);
    listeningRef.current = true;
    setVoiceError('');
    const recognition = new SpeechRecognition();
    recognition.lang = speechLanguage;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognitionRef.current = recognition;

    setListening(true);
    setHeard('');
    setStatus(`Listening in ${speechLanguage === 'hi-IN' ? 'Hindi' : 'English'}… say commands; tap the mic to stop.`);

    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition || manualStopRef.current) return;
      // Show partial speech while the browser is still recognizing it.
      const lastResult = event.results[event.results.length - 1];
      if (!lastResult) return;
      setHeard(lastResult[0]?.transcript || '');
      if (!lastResult.isFinal) return;
      setProcessing(true);
      const transcripts = [];
      for (let j = 0; j < lastResult.length; j++) {
        transcripts.push(lastResult[j].transcript);
      }

      const primary = transcripts[0] || '';
      let matched = false;
      try {
        for (const t of transcripts) {
          if (processTranscript(t)) { matched = true; break; }
        }
      } catch (error) {
        console.error('Voice command processing failed:', error);
        setVoiceError('Voice command could not be processed. Tap the mic to try again.');
        setStatus('Voice command could not be processed. Tap the mic to try again.');
        manualStopRef.current = true;
        listeningRef.current = false;
        setListening(false);
        try { recognition.stop(); } catch {}
        return;
      } finally {
        setProcessing(false);
      }

      if (matched) setVoiceError('');
      if (!matched) {
        setVoiceError('Command not recognized. Try another phrase or use the text command field.');
        setStatus(`"${primary}" — command नहीं पहचाना।`);
        autoHideStatus(5000);
      }
      if (recognitionRef.current !== recognition) return;
      const response = matched
        ? (responseRef.current || (pendingActionRef.current
          ? (speechLanguage.startsWith('hi') ? `आगे बढ़ने के लिए कन्फर्म कहें, या रद्द कहें: ${pendingActionRef.current.label}.` : `Please say confirm or cancel: ${pendingActionRef.current.label}.`)
          : (speechLanguage.startsWith('hi') ? 'ठीक है। अगला आदेश बोलिए।' : 'Done. You can give me another command.')))
        : (speechLanguage.startsWith('hi') ? 'मैं समझ नहीं पाया। कृपया फिर से बोलें या आदेश टाइप करें।' : 'I did not understand that. Please say it again or type your command.');
      responseRef.current = '';
      addHistory(primary, response);
      speakResponse(response);
    };

    recognition.onerror = (e) => {
      if (recognitionRef.current !== recognition) return;
      if (e.error === 'no-speech' && !manualStopRef.current) return;
      manualStopRef.current = true;
      listeningRef.current = false;
      setListening(false);
      const messages = {
        'no-speech': 'No speech detected. Tap the mic and try again.',
        'not-allowed': 'Microphone permission denied. Allow mic access in the browser.',
        'service-not-allowed': 'Speech recognition service is blocked. Check browser permissions.',
        'audio-capture': 'No working microphone was found.',
        network: 'Speech recognition network is unavailable. Check your internet connection.',
        'language-not-supported': 'This recognition language is unavailable in the browser.',
      };
      if (e.error !== 'aborted') {
        setVoiceError(messages[e.error] || `Voice recognition error: ${e.error || 'unknown'}.`);
        setStatus(messages[e.error] || `Voice recognition error: ${e.error || 'unknown'}. Tap the mic to retry.`);
        autoHideStatus(5000);
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      if (assistantSpeakingRef.current) {
        listeningRef.current = false;
        setListening(false);
        recognitionRef.current = null;
        return;
      }
      if (manualStopRef.current) {
        listeningRef.current = false;
        setListening(false);
        recognitionRef.current = null;
        return;
      }
      // Chrome may end a continuous session after silence. Resume once it has
      // fully disconnected, but never retry after permission/service errors.
      listeningRef.current = false;
      setListening(false);
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = setTimeout(() => {
        if (manualStopRef.current || recognitionRef.current !== recognition) return;
        try {
          recognition.start();
          listeningRef.current = true;
          setListening(true);
          setStatus('Listening for commands… tap the mic to stop.');
        } catch {
          manualStopRef.current = true;
          listeningRef.current = false;
          setListening(false);
          recognitionRef.current = null;
          setStatus('Voice session ended. Tap the mic to start again.');
          autoHideStatus(5000);
        }
      }, 400);
    };

    try {
      recognition.start();
    } catch (error) {
      manualStopRef.current = true;
      listeningRef.current = false;
      setListening(false);
      recognitionRef.current = null;
      setStatus('Could not start the microphone. Check browser permission and retry.');
      autoHideStatus(5000);
    }
  }, [listening, speaking, stopListening, processTranscript, autoHideStatus, speechLanguage, addHistory, speakResponse]);

  const submitTextCommand = useCallback((event) => {
    event.preventDefault();
    const transcript = textCommand.trim();
    if (!transcript) return;
    setHeard(transcript);
    setProcessing(true);
    const matched = processTranscript(transcript);
    if (matched) setVoiceError('');
    setProcessing(false);
    const response = matched
      ? (responseRef.current || (pendingActionRef.current
        ? (speechLanguage.startsWith('hi') ? `आगे बढ़ने के लिए कन्फर्म कहें, या रद्द कहें: ${pendingActionRef.current.label}.` : `Please say confirm or cancel: ${pendingActionRef.current.label}.`)
        : (speechLanguage.startsWith('hi') ? 'ठीक है। अगला आदेश बोलिए।' : 'Done. You can give me another command.')))
      : (speechLanguage.startsWith('hi') ? 'मैं समझ नहीं पाया। कोई पेज या आदेश टाइप करके देखें।' : 'I did not understand that. Try a page name or a command shown below.');
    responseRef.current = '';
    if (!matched) setStatus('Command not recognized. Try another phrase.');
    addHistory(transcript, response);
    speakResponse(response);
    setTextCommand('');
    textInputRef.current?.focus();
  }, [textCommand, processTranscript, addHistory, speakResponse]);

  const runPageCommand = useCallback((cmd) => {
    const label = cmd.description || cmd.patterns?.[0] || 'this action';
    const action = () => cmd.handler('tap');
    if (cmd.confirmationRequired || isSensitiveAction(`${label} ${cmd.patterns?.join(' ') || ''}`)) {
      requestConfirmation(label, action);
      return;
    }
    action();
    setStatus(`Done: ${label}`);
    autoHideStatus(1800);
  }, [requestConfirmation, autoHideStatus]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      try { recognitionRef.current?.stop(); } catch {}
      clearTimeout(autoHideRef.current);
      clearTimeout(restartTimerRef.current);
      clearTimeout(pendingTimerRef.current);
    };
  }, []);

  // Get page-specific command descriptions for help panel (exclude hidden dynamic items)
  const pageCommands = (registry ? registry.getPageCommands() : []).filter((c) => !c.hiddenFromPanel);

  if (isOtpPage) return null;

  const NAV_QUICK = [
    { label: 'Home', action: 'home' },
    { label: 'Explore', route: '/explore' },
    ...(user ? [
      { label: 'Bookings', route: '/my-bookings' },
      { label: 'Saved', route: '/saved-hostels' },
      { label: 'Notifications', route: '/notifications' },
      { label: 'Profile', route: '/profile' },
    ] : []),
    ...(user?.role === 'owner' || isAdminUser(user) ? [{ label: 'Owner', route: '/owner' }] : []),
    ...(isAdminUser(user) ? [{ label: 'Admin', route: '/admin' }] : []),
  ];

  return (
    <div data-voice-assistant="true" className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2">

      {focusedSelectMenu && (
        <div
          data-voice-assistant="true"
          data-voice-select-menu="true"
          role="listbox"
          aria-label={`${controlName(focusedSelectMenu.select) || 'Select'} options`}
          onMouseDown={(event) => event.preventDefault()}
          className="fixed z-[100] max-h-56 overflow-y-auto rounded-2xl border border-[#E6E6FA] bg-white p-1 shadow-xl"
          style={{
            left: Math.max(8, Math.min(focusedSelectMenu.rect.left, window.innerWidth - focusedSelectMenu.rect.width - 8)),
            top: Math.min(focusedSelectMenu.rect.bottom, window.innerHeight - 230),
            width: focusedSelectMenu.rect.width,
          }}
        >
          {focusedSelectMenu.options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={focusedSelectMenu.select.value === option.value}
              onClick={() => chooseFocusedSelectOption(option)}
              className={`w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-orange-50 ${focusedSelectMenu.select.value === option.value ? 'bg-orange-50 font-semibold text-[#FF4B2B]' : 'text-[#20002E]'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {/* Help / Commands Panel — opened from Navbar menu bar */}
      {open && (
        <div className="bg-white border border-[#E6E6FA] rounded-2xl shadow-xl p-3.5 w-[min(22rem,calc(100vw-2rem))] text-xs max-h-[70vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <p className="font-extrabold text-[#20002E] text-[11px] uppercase tracking-wide flex items-center gap-1">
              🎙️ Voice Control
              {listening && <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-pulse ml-1" />}
            </p>
            <button
              onClick={() => setOpen(false)}
              className="text-[#888888] hover:text-red-500"
              aria-label="Close Voice Control Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {status && (
            <p className={`font-semibold mb-1.5 leading-snug ${listening ? 'text-orange-600' : 'text-emerald-600'}`}>
              {status}
            </p>
          )}
          <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-[#555]" aria-live="polite">
            <span className={`h-2 w-2 rounded-full ${listening ? 'bg-red-500 animate-pulse' : processing ? 'bg-amber-500 animate-pulse' : speaking ? 'bg-violet-600 animate-pulse' : 'bg-gray-300'}`} />
            {voiceError ? 'Error' : listening ? 'Listening' : processing ? 'Processing' : speaking ? 'Speaking' : 'Ready'}
            {speaking && <button type="button" onClick={() => { window.speechSynthesis?.cancel(); setSpeaking(false); }} className="ml-auto flex items-center gap-1 text-violet-700"><Square className="h-3 w-3" /> Stop</button>}
          </div>
          {voiceError && <p role="alert" className="mb-2 rounded-lg bg-red-50 p-2 text-[10px] font-semibold text-red-700">{voiceError}</p>}
          {heard && (
            <p className="text-[10px] text-[#555] mb-2 rounded-lg bg-[#F8F7FC] p-2" aria-live="polite">You said: “{heard}”</p>
          )}
          {pendingActionLabel && (
            <p className="mb-2 rounded-lg bg-amber-50 px-2 py-1.5 text-[10px] font-semibold text-amber-800">
              Say “confirm” within 10 seconds, or “cancel”.
            </p>
          )}
          <label className="mb-2 flex items-center justify-between text-[10px] text-[#555555]">
            Recognition language
            <select value={speechLanguage} onChange={(event) => chooseSpeechLanguage(event.target.value)} className="rounded-md border border-[#E6E6FA] bg-white px-1.5 py-1 font-semibold text-[#20002E]">
              {languages.map((item) => (
                <option key={item.code} value={item.speechCode}>{item.native} / {item.name}{item.code === 'hi' ? ' / Hinglish' : ''}</option>
              ))}
            </select>
          </label>
          <form onSubmit={submitTextCommand} className="mb-2 flex gap-1.5">
            <input ref={textInputRef} value={textCommand} onChange={(event) => setTextCommand(event.target.value)} placeholder="Type a voice command…" aria-label="Type a voice command" className="min-w-0 flex-1 rounded-lg border border-[#E6E6FA] px-2 py-2 text-xs text-[#20002E] outline-none focus:border-[#FF4B2B]" />
            <button type="submit" disabled={!textCommand.trim() || processing} aria-label="Send command" className="rounded-lg bg-[#FF4B2B] px-2.5 text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
          <p className="mb-2 text-[10px] text-[#777777]">Say “English language” or “change language to Hindi” to change the website. Tap the mic once and speak multiple commands; tap again to stop. On forms, say “start dictation”, then speak one field value at a time in order. Say “stop dictation” to exit.</p>
          <button
            type="button"
            onClick={() => {
              const firstField = getEditableFields()[0];
              if (!firstField) { setStatus('No fillable form fields found on this page.'); return; }
              dictationModeRef.current = true;
              setDictationMode(true);
              firstField.focus();
              setStatus(`Dictation on. First field: ${controlName(firstField) || 'field'}. Speak its value.`);
            }}
            className="mb-2 w-full rounded-lg border border-orange-200 bg-orange-50 px-2 py-1.5 text-left text-[10px] font-bold text-orange-700 hover:bg-orange-100"
          >
            {dictationMode ? 'Form dictation is on' : 'Start form dictation'}
          </button>

          {/* Page-specific quick buttons */}
          {pageCommands.length > 0 && (
            <div className="mb-2">
              <p className="text-[10px] font-bold text-[#FF4B2B] uppercase mb-1">This Page</p>
              <div className="flex flex-wrap gap-1.5">
                {pageCommands.map((c, i) => (
                  <button
                    key={i}
                    onClick={() => runPageCommand(c)}
                    className="px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-bold text-orange-700 hover:bg-orange-100 transition"
                  >
                    {c.description || c.patterns[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="mb-2 border-t border-[#E6E6FA] pt-2">
              <p className="mb-1 text-[10px] font-bold uppercase text-[#20002E]">Recent commands</p>
              <div className="space-y-1.5">
                {history.map((item, index) => <div key={`${item.time}-${index}`} className="rounded-lg bg-[#F8F7FC] p-2"><p className="font-semibold text-[#20002E]">“{item.input}”</p><p className="mt-0.5 text-[#777]">{item.response}</p></div>)}
              </div>
            </div>
          )}

          {/* Global nav quick buttons */}
          <div className="mb-2">
            <p className="text-[10px] font-bold text-[#20002E] uppercase mb-1">Navigate</p>
            <div className="flex flex-wrap gap-1.5">
              {NAV_QUICK.map((c) => (
                <button
                  key={c.label}
                  onClick={() => { handleNavCommand(c); autoHideStatus(1000); }}
                  className="px-2.5 py-1 rounded-full bg-[#F8F7FC] border border-[#E6E6FA] text-[10px] font-bold text-[#20002E] hover:border-[#FF4B2B] hover:text-[#FF4B2B] transition"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Help toggle */}
          <button
            onClick={() => setShowHelp(!showHelp)}
            className="flex items-center gap-1 text-[10px] text-[#888888] hover:text-[#20002E] font-semibold mt-1"
          >
            <ChevronDown className={`w-3 h-3 transition-transform ${showHelp ? 'rotate-180' : ''}`} />
            {showHelp ? 'Hide' : 'All voice commands'}
          </button>
          {showHelp && (
            <div className="mt-2 space-y-0.5 text-[10px] text-[#555555]">
              {NAV_COMMANDS.map((c, i) => (
                <p key={i}><span className="font-bold text-[#20002E]">"{c.patterns[0]}"</span> — {c.action || c.route}</p>
              ))}
              <p><span className="font-bold text-[#20002E]">“click [button name]”</span> — activate a visible control</p>
              <p><span className="font-bold text-[#20002E]">“fill [field] with [value]”</span> — fill a non-secret field</p>
              <p><span className="font-bold text-[#20002E]">“search for [words]”</span> — fill the page search box</p>
              <p><span className="font-bold text-[#20002E]">“submit form”</span> — asks confirmation first</p>
              <p><span className="font-bold text-[#20002E]">“confirm” / “cancel”</span> — confirm or stop a sensitive action</p>
            </div>
          )}
        </div>
      )}

      {/* Compact live status pill when panel is closed */}
      {!open && status && (
        <div className="bg-[#20002E] text-white text-[11px] font-semibold px-3 py-1.5 rounded-full shadow-lg max-w-[240px] truncate">
          {pendingActionLabel ? status : heard ? `Heard: ${heard}` : status}
        </div>
      )}

      {/* Floating Mic Button */}
      <button
        onClick={startListening}
        aria-label="Voice Control"
        title="Voice Control — say any command"
        className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-xl transition-all ${
          listening
            ? 'bg-red-600 ring-4 ring-red-200 animate-pulse scale-110'
            : 'bg-[#FF4B2B] hover:bg-[#e63e20] hover:scale-105'
        }`}
      >
        {listening ? <MicOff className="w-6 h-6" /> : speaking ? <Volume2 className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
      </button>
    </div>
  );
}
