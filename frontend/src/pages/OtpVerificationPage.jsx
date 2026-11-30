import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Edit3, RefreshCw, ArrowLeft, Mic, MicOff } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  isValidIndianMobile,
  parseSpokenOtp,
  hasVoiceContinueCommand,
  speakVoiceFeedback,
} from '../utils/voicePhoneParser';
import api from '../services/api';
import { isAdminUser } from '../utils/authorization';

export default function OtpVerificationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyOtpLogin } = useAuth();
  const { showToast } = useToast();

  const initialPhone = (() => {
    const routePhone = location.state?.phone || '';
    try {
      const phone = routePhone || window.sessionStorage.getItem('hs.pendingOtpPhone') || '';
      if (phone) window.sessionStorage.setItem('hs.pendingOtpPhone', phone);
      return phone;
    } catch {
      return routePhone;
    }
  })();
  const initialLang = location.state?.lang || 'en';
  const autoVoice = Boolean(location.state?.autoVoice);
  const fromPath = location.state?.from;

  const [phone] = useState(initialPhone);
  const [digits, setDigits] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const inputRefs = useRef([]);
  const recognitionRef = useRef(null);
  const manualStopRef = useRef(false);
  const digitsRef = useRef(digits);
  digitsRef.current = digits;

  useEffect(() => {
    if (!isValidIndianMobile(phone)) {
      navigate('/login', { replace: true });
      return;
    }
    api.get('/auth/otp-config.php')
      .then((res) => {
        if (typeof res.data?.demo_otp_mode === 'boolean') {
          setDemoMode(res.data.demo_otp_mode);
        }
      })
      .catch(() => {});
    inputRefs.current[0]?.focus();
    if (autoVoice) {
      const timer = setTimeout(() => {
        startVoiceOtp();
      }, 450);
      return () => {
        clearTimeout(timer);
        manualStopRef.current = true;
        try { recognitionRef.current?.stop(); } catch {}
      };
    }
    return () => {
      manualStopRef.current = true;
      try { recognitionRef.current?.stop(); } catch {}
    };
  }, [phone, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDigitChange = (index, rawVal) => {
    const val = rawVal.replace(/\D/g, '');
    if (!val) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      setError('');
      return;
    }

    // Handle multi-digit paste
    if (val.length > 1) {
      const pasted = val.slice(0, 4).split('');
      const next = ['', '', '', ''];
      pasted.forEach((d, i) => { next[i] = d; });
      setDigits(next);
      setError('');
      const focusIdx = Math.min(3, pasted.length - 1);
      inputRefs.current[focusIdx]?.focus();
      // Auto-submit on paste if all 4 digits filled
      const otpVal = next.join('');
      if (/^\d{4}$/.test(otpVal)) {
        setTimeout(() => submitOtpCode(otpVal), 120);
      }
      return;
    }

    const next = [...digits];
    next[index] = val;
    setDigits(next);
    setError('');
    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
    // Auto-submit when last (4th) digit is filled
    if (index === 3 && val) {
      const otpVal = next.join('');
      if (/^\d{4}$/.test(otpVal)) {
        setTimeout(() => submitOtpCode(otpVal), 120);
      }
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const submitOtpCode = async (otp) => {
    if (!/^\d{4}$/.test(otp)) {
      const msg = 'Please enter all 4 numeric digits for Demo Verification.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await verifyOtpLogin({ phone, otp, preferred_language: initialLang });
      if (res.success) {
        try { window.sessionStorage.removeItem('hs.pendingOtpPhone'); } catch {}
        showToast(
          res.is_new_user
            ? 'Account created & logged in via Demo Verification!'
            : 'Welcome back! Logged in via Demo Verification.',
          'success'
        );
        if (fromPath) return navigate(fromPath, { replace: true });
        if (isAdminUser(res.user)) navigate('/admin', { replace: true });
        else if (res.user.role === 'owner') navigate('/owner', { replace: true });
        else navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'OTP verification failed.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    await submitOtpCode(digits.join(''));
  };

  const startVoiceOtp = () => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognition) {
      showToast('Voice recognition is not supported in this browser.', 'error');
      return;
    }
    if (listening) {
      manualStopRef.current = true;
      setListening(false);
      try { recognitionRef.current?.stop(); } catch {}
      setVoiceNote('Microphone stopped.');
      return;
    }
    try {
      manualStopRef.current = false;
      const recognition = new SpeechRecognition();
      recognition.lang = initialLang === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.continuous = true;
      recognition.interimResults = false;
      recognitionRef.current = recognition;
      setListening(true);
      setVoiceNote('Mic ON — speak 4 digits, say “Verify”, “Clear code”, “Change number”, or “Stop listening”.');

      recognition.onresult = async (event) => {
        const lastResult = event.results?.[event.results.length - 1];
        const spoken = lastResult?.[0]?.transcript || '';
        const spokenCommand = spoken.toLowerCase().trim();

        if (/\b(change number|edit number|go back|back to login|login page)\b/.test(spokenCommand) || /नंबर बदलो|वापस लॉगिन|लॉगिन पर/.test(spokenCommand)) {
          manualStopRef.current = true;
          setListening(false);
          try { recognition.stop(); } catch {}
          navigate('/login', { state: { phone }, replace: true });
          return;
        }
        if (/\b(clear code|clear otp|reset code)\b/.test(spokenCommand) || /कोड साफ|ओटीपी साफ/.test(spokenCommand)) {
          handleDemoResend();
          setVoiceNote('Code cleared. Speak the four digits again, then say “verify”.');
          return;
        }
        if (/\b(stop listening|mic off|stop microphone)\b/.test(spokenCommand) || /माइक बंद|सुनना बंद/.test(spokenCommand)) {
          manualStopRef.current = true;
          setListening(false);
          try { recognition.stop(); } catch {}
          setVoiceNote('Microphone stopped.');
          return;
        }
        const spokenOtp = parseSpokenOtp(spoken);
        const wantsVerify = hasVoiceContinueCommand(spoken);

        let activeOtp = digitsRef.current.join('');
        if (spokenOtp.length === 4) {
          const nextDigits = spokenOtp.split('');
          setDigits(nextDigits);
          digitsRef.current = nextDigits;
          activeOtp = spokenOtp;
          setError('');
        }

        if (wantsVerify) {
          if (/^\d{4}$/.test(activeOtp)) {
            manualStopRef.current = true;
            setListening(false);
            try { recognition.stop(); } catch {}
            setVoiceNote('Verifying OTP...');
            speakVoiceFeedback('Verifying OTP.', recognition.lang);
            await submitOtpCode(activeOtp);
          } else {
            const msg = 'Please speak or enter 4 digits before verifying.';
            setError(msg);
            setVoiceNote(msg);
            showToast(msg, 'error');
          }
          return;
        }

        if (spokenOtp.length === 4) {
          setVoiceNote(`Detected OTP ${spokenOtp}. Verifying automatically...`);
          showToast('4-digit Demo OTP detected. Verifying...', 'success');
          manualStopRef.current = true;
          setListening(false);
          try { recognition.stop(); } catch {}
          await submitOtpCode(spokenOtp);
        }
      };
      recognition.onerror = (event) => {
        const errCode = event?.error || 'unknown';
        if (errCode === 'no-speech' && !manualStopRef.current) {
          return;
        }
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          manualStopRef.current = true;
          setListening(false);
          setVoiceNote('Microphone permission denied. Please type OTP manually.');
        }
      };
      recognition.onend = () => {
        if (!manualStopRef.current) {
          try {
            recognition.start();
          } catch {
            setListening(false);
          }
        } else {
          setListening(false);
        }
      };
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const handleDemoResend = () => {
    setDigits(['', '', '', '']);
    setError('');
    inputRefs.current[0]?.focus();
    showToast('Code field cleared. No SMS was sent in Demo Mode.', 'info');
  };

  const fillQuickOtp = (code) => {
    setDigits(code.split(''));
    setError('');
    // Auto-submit after quick fill
    setTimeout(() => submitOtpCode(code), 180);
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex flex-col justify-center items-center p-4">
      <div className="mb-6">
        <Logo to="/home" size="lg" />
      </div>

      <div className="bg-white rounded-3xl shadow-card border border-[#E6E6FA] max-w-md w-full p-6 sm:p-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-4">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          {demoMode ? 'Demo OTP Verification' : 'OTP Verification'}
        </div>

        <h1 className="text-2xl font-extrabold text-[#20002E] mb-1">Verify Mobile Number</h1>
        <p className="text-sm text-[#666666] mb-3">
          Mobile: <span className="font-bold text-[#20002E]">+91 {phone}</span>
          <Link
            to="/login"
            state={{ phone }}
            className="ml-2 inline-flex items-center gap-1 text-xs font-bold text-[#FF4B2B] hover:underline"
          >
            <Edit3 className="w-3 h-3" /> Edit
          </Link>
        </p>

        {demoMode && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] text-xs text-[#555555]">
            <p className="font-bold text-[#20002E] mb-1">Demo Verification Mode Active</p>
            <p>
              No SMS is sent in Demo Mode. Enter <strong>any 4-digit number</strong> (e.g. 1234, 5678, 0000, 9876) to continue.
            </p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {['1234', '5678', '0000', '9876'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => fillQuickOtp(code)}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#E6E6FA] text-[11px] font-bold text-[#20002E] hover:border-[#FF4B2B]"
                >
                  Use {code}
                </button>
              ))}
            </div>
          </div>
        )}

        {!demoMode ? (
          <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
            Mobile OTP sign-in is unavailable because no SMS provider is configured. Use email and password instead.
            <Link to="/login" className="block mt-3 font-bold underline">Return to email login</Link>
          </div>
        ) : <form onSubmit={handleVerify} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-[#20002E] mb-2">
              Enter 4-Digit Demo Code
            </label>
            <div className="grid grid-cols-4 gap-3">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => { inputRefs.current[idx] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  aria-label={`OTP digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className={`h-14 text-center text-xl font-extrabold rounded-2xl border bg-[#F8F7FC] text-[#20002E] focus:outline-none focus:ring-2 focus:ring-[#FF4B2B] transition ${
                    error ? 'border-red-400 bg-red-50/40' : 'border-[#E6E6FA]'
                  }`}
                />
              ))}
            </div>
            {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3.5 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-bold text-sm shadow-orange-glow flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {submitting ? 'Verifying...' : 'Verify & Continue'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={startVoiceOtp}
              aria-label="Voice control OTP and Verify"
              title='Speak 4 digits or say "Verify" / "Continue"'
              className={`w-12 h-12 rounded-full flex items-center justify-center text-white transition shrink-0 ${
                listening
                  ? 'bg-red-600 ring-4 ring-red-200 animate-pulse'
                  : 'bg-[#20002E] hover:bg-[#FF4B2B]'
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          </div>
          {voiceNote && <p className="text-xs text-[#555555] font-medium">{voiceNote}</p>}
        </form>}

        {demoMode && <div className="mt-5 flex items-center justify-between text-xs">
          <Link
            to="/login"
            state={{ phone }}
            className="inline-flex items-center gap-1 font-bold text-[#666666] hover:text-[#20002E]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Change Number
          </Link>
          <button
            type="button"
            onClick={handleDemoResend}
            className="inline-flex items-center gap-1 font-bold text-[#FF4B2B] hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Clear Code
          </button>
        </div>}
      </div>
    </div>
  );
}
