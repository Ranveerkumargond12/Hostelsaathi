import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mic, MicOff, X, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVoiceCommandRegistry } from '../context/VoiceCommandContext';

/**
 * Global Voice Navigator — floating mic button on EVERY page.
 * Mounted once in App.jsx → never unmounts → mic stays ON across route changes.
 * Processes both global nav commands AND page-specific commands registered via useVoiceCommands().
 */

const NAV_COMMANDS = [
  { patterns: ['home', 'hom', 'dashboard', 'dashbord', 'ghar', 'मुख्य', 'होम'], action: 'home' },
  { patterns: ['explore', 'expl', 'search hostel', 'find hostel', 'hostel dhundo', 'khojo', 'खोजो', 'एक्सप्लोर'], route: '/explore' },
  { patterns: ['my booking', 'booking', 'meri booking', 'मेरी बुकिंग', 'बुकिंग'], route: '/my-bookings' },
  { patterns: ['saved', 'favourite', 'favorite', 'saved hostel', 'pasand', 'पसंद', 'सेव'], route: '/saved-hostels' },
  { patterns: ['notification', 'notif', 'alert', 'suchna', 'सूचना', 'नोटिफिकेशन'], route: '/notifications' },
  { patterns: ['profile', 'account', 'setting', 'mera account', 'profil', 'प्रोफाइल', 'अकाउंट'], route: '/profile' },
  { patterns: ['about', 'ke baare', 'हमारे बारे', 'अबाउट'], route: '/about' },
  { patterns: ['contact', 'sampark', 'संपर्क', 'कॉन्टैक्ट'], route: '/contact' },
  { patterns: ['login', 'sign in', 'log in', 'लॉगिन'], route: '/login' },
  { patterns: ['register', 'sign up', 'signup', 'new account', 'रजिस्टर'], route: '/register' },
  { patterns: ['back', 'piche', 'wapas', 'go back', 'वापस', 'पीछे'], action: 'back' },
  { patterns: ['logout', 'sign out', 'log out', 'bahar', 'बाहर', 'लॉगआउट'], action: 'logout' },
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

export default function VoiceNavigator() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const registry = useVoiceCommandRegistry();

  const open = Boolean(registry?.panelOpen);
  const setOpen = useCallback((val) => {
    if (registry?.setPanelOpen) registry.setPanelOpen(val);
  }, [registry]);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const [heard, setHeard] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const recognitionRef = useRef(null);
  const manualStopRef = useRef(false);
  const autoHideRef = useRef(null);

  // Hide only on OTP page — it has its own mic
  if (location.pathname.startsWith('/verify-otp')) return null;

  const autoHideStatus = useCallback((ms = 2500) => {
    clearTimeout(autoHideRef.current);
    autoHideRef.current = setTimeout(() => {
      if (!listening) {
        setStatus('');
        setHeard('');
      }
    }, ms);
  }, [listening]);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    setListening(false);
    try { recognitionRef.current?.stop(); } catch {}
  }, []);

  const handleNavCommand = useCallback((cmd) => {
    if (cmd.action === 'back') { navigate(-1); return; }
    if (cmd.action === 'scroll_down') { window.scrollBy({ top: 450, behavior: 'smooth' }); return; }
    if (cmd.action === 'scroll_up') { window.scrollBy({ top: -450, behavior: 'smooth' }); return; }
    if (cmd.action === 'scroll_top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (cmd.action === 'logout') {
      if (logout) logout();
      navigate('/login');
      return;
    }
    if (cmd.action === 'home') {
      navigate(!user ? '/home' : user.role === 'admin' ? '/admin' : user.role === 'owner' ? '/owner' : '/dashboard');
      return;
    }
    navigate(cmd.route);
  }, [navigate, user, logout]);

  const processTranscript = useCallback((transcript) => {
    const lower = transcript.toLowerCase().trim();

    // 1. Check page-specific commands first (higher priority)
    if (registry) {
      const pageCmds = registry.getPageCommands();
      for (const cmd of pageCmds) {
        const isMatch = cmd.matcher
          ? cmd.matcher(transcript, lower)
          : (cmd.patterns && matchAny(lower, cmd.patterns));
        if (isMatch) {
          setStatus(`✅ ${cmd.description || transcript}`);
          cmd.handler(transcript);
          autoHideStatus(2000);
          return true;
        }
      }
    }

    // 2. Fall back to global nav commands
    for (const cmd of NAV_COMMANDS) {
      if (matchAny(lower, cmd.patterns)) {
        setStatus(`🧭 Navigating...`);
        handleNavCommand(cmd);
        autoHideStatus(1500);
        return true;
      }
    }

    return false;
  }, [registry, handleNavCommand, autoHideStatus]);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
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
    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    recognitionRef.current = recognition;

    setListening(true);
    setHeard('');
    setStatus('सुन रहा हूँ...');

    recognition.onresult = (event) => {
      // Collect all alternatives from last result
      const lastResult = event.results[event.results.length - 1];
      const transcripts = [];
      for (let j = 0; j < lastResult.length; j++) {
        transcripts.push(lastResult[j].transcript);
      }

      const primary = transcripts[0] || '';
      setHeard(primary);

      let matched = false;
      for (const t of transcripts) {
        if (processTranscript(t)) { matched = true; break; }
      }

      if (!matched) {
        setStatus(`"${primary}" — command नहीं पहचाना।`);
        clearTimeout(autoHideRef.current);
      }
    };

    recognition.onerror = (e) => {
      if (e.error === 'no-speech' && !manualStopRef.current) return;
      if (e.error === 'not-allowed') {
        setStatus('Mic permission denied.');
        setListening(false);
        autoHideStatus(3000);
      }
    };

    recognition.onend = () => {
      if (!manualStopRef.current) {
        try { recognition.start(); } catch { setListening(false); }
      } else {
        setListening(false);
      }
    };

    recognition.start();
  }, [listening, stopListening, processTranscript, autoHideStatus]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      try { recognitionRef.current?.stop(); } catch {}
      clearTimeout(autoHideRef.current);
    };
  }, []);

  // Get page-specific command descriptions for help panel (exclude hidden dynamic items)
  const pageCommands = (registry ? registry.getPageCommands() : []).filter((c) => !c.hiddenFromPanel);

  const NAV_QUICK = [
    { label: 'Home', action: 'home' },
    { label: 'Explore', route: '/explore' },
    { label: 'Bookings', route: '/my-bookings' },
    { label: 'Saved', route: '/saved-hostels' },
    { label: 'Notifications', route: '/notifications' },
    { label: 'Profile', route: '/profile' },
  ];

  return (
    <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2">

      {/* Help / Commands Panel — opened from Navbar menu bar */}
      {open && (
        <div className="bg-white border border-[#E6E6FA] rounded-2xl shadow-xl p-3.5 w-72 text-xs max-h-[70vh] overflow-y-auto">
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
          {heard && (
            <p className="text-[10px] text-[#888888] mb-2">Heard: &ldquo;{heard}&rdquo;</p>
          )}

          {/* Page-specific quick buttons */}
          {pageCommands.length > 0 && (
            <div className="mb-2">
              <p className="text-[10px] font-bold text-[#FF4B2B] uppercase mb-1">This Page</p>
              <div className="flex flex-wrap gap-1.5">
                {pageCommands.map((c, i) => (
                  <button
                    key={i}
                    onClick={() => { c.handler('tap'); setStatus(`✅ ${c.description || c.patterns[0]}`); autoHideStatus(1500); }}
                    className="px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-bold text-orange-700 hover:bg-orange-100 transition"
                  >
                    {c.description || c.patterns[0]}
                  </button>
                ))}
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
            </div>
          )}
        </div>
      )}

      {/* Compact live status pill when panel is closed */}
      {!open && status && (
        <div className="bg-[#20002E] text-white text-[11px] font-semibold px-3 py-1.5 rounded-full shadow-lg max-w-[240px] truncate">
          {status}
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
        {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
      </button>
    </div>
  );
}
