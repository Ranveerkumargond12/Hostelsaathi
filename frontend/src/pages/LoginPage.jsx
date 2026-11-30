import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Mic, MicOff, Phone, Volume2 } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isAdminUser } from '../utils/authorization';
import { useVoiceCommands } from '../context/VoiceCommandContext';
import {
  parseSpokenMobileNumber,
  isValidIndianMobile,
  hasVoiceContinueCommand,
  speakVoiceFeedback,
} from '../utils/voicePhoneParser';

const LOCAL_DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@hostelsaathi.in', password: 'Password@123' },
  { label: 'Hostel Owner', email: 'rajesh.owner@example.com', password: 'Password@123' },
  { label: 'Student', email: 'aarav.student@example.com', password: 'Password@123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const prefilledPhone = location.state?.phone || '';
  const [loginMode, setLoginMode] = useState(prefilledPhone ? 'voice' : 'password');

  // Voice / Mobile OTP state
  const [mobile, setMobile] = useState(prefilledPhone);
  const [voiceLang, setVoiceLang] = useState('en-IN'); // 'en-IN' (English/Hinglish) or 'hi-IN' (Hindi)
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [transcript, setTranscript] = useState('');
  const [mobileError, setMobileError] = useState('');
  const recognitionRef = useRef(null);
  const manualStopRef = useRef(false);
  const mobileRef = useRef(mobile);
  mobileRef.current = mobile;

  const openOtpVerification = (phone, state = {}) => {
    try {
      window.sessionStorage.setItem('hs.pendingOtpPhone', phone);
    } catch {
      // Router state still supports normal navigation if storage is unavailable.
    }
    navigate('/verify-otp', { state: { phone, ...state } });
  };

  // Email & Password state (preserved)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submissionInProgressRef = useRef(false);
  const localDemoLoginRef = useRef(() => {});

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const stopVoiceInput = () => {
    manualStopRef.current = true;
    setListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
      const msg = 'Voice recognition is not supported in this browser. Please enter your mobile number manually.';
      setVoiceStatus(msg);
      showToast(msg, 'error');
      return;
    }

    if (listening) {
      stopVoiceInput();
      setVoiceStatus('Microphone stopped.');
      return;
    }

    try {
      manualStopRef.current = false;
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLang;
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      setListening(true);
      setMobileError('');
      setVoiceStatus(
        voiceLang === 'hi-IN'
          ? 'Mic ON hai — number bolein, phir "Continue" / "Aage badho" bolein.'
          : 'Mic ON (hands-free) — speak your number, then say "Continue".'
      );

      recognition.onresult = (event) => {
        const lastResult = event.results?.[event.results.length - 1];
        const spoken = lastResult?.[0]?.transcript || '';
        setTranscript(spoken);
        const parsed = parseSpokenMobileNumber(spoken);
        const wantsContinue = hasVoiceContinueCommand(spoken);

        const activeNumber = parsed.length > 0 ? parsed : mobileRef.current.replace(/\D/g, '');
        if (parsed.length > 0) {
          setMobile(parsed);
          mobileRef.current = parsed;
        }

        if (wantsContinue) {
          if (isValidIndianMobile(activeNumber)) {
            manualStopRef.current = true;
            try { recognition.stop(); } catch {}
            setListening(false);
            const msg = 'Continuing to Demo OTP verification.';
            setVoiceStatus(msg);
            showToast(msg, 'success');
            speakVoiceFeedback(
              voiceLang === 'hi-IN'
                ? 'Demo OTP verification par ja rahe hain.'
                : 'Continuing to Demo OTP verification.',
              voiceLang
            );
            openOtpVerification(activeNumber, {
              lang: voiceLang === 'hi-IN' ? 'hi' : 'en',
              autoVoice: true,
              from: location.state?.from?.pathname,
            });
            return;
          }
          const errMsg = 'Please speak or enter a valid 10-digit mobile number before continuing.';
          setMobileError(errMsg);
          setVoiceStatus(errMsg);
          showToast(errMsg, 'error');
          return;
        }

        if (parsed.length > 0) {
          if (isValidIndianMobile(parsed)) {
            // Auto-advance immediately when valid 10-digit number detected by voice
            manualStopRef.current = true;
            try { recognition.stop(); } catch {}
            setListening(false);
            setVoiceStatus('Number detected! Moving to OTP...');
            showToast('Mobile number detected! Proceeding to OTP.', 'success');
            openOtpVerification(parsed, {
              lang: voiceLang === 'hi-IN' ? 'hi' : 'en',
              autoVoice: true,
              from: location.state?.from?.pathname,
            });
          } else {
            const msg = `Detected "${parsed}". Speak again or edit manually.`;
            setVoiceStatus(msg);
          }
        }
      };

      recognition.onerror = (event) => {
        const errCode = event?.error || 'unknown';
        if (errCode === 'no-speech' && !manualStopRef.current) {
          return; // Keep listening automatically on silence
        }
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          manualStopRef.current = true;
          setListening(false);
          const msg = 'Microphone permission denied. Please allow mic access or enter manually.';
          setVoiceStatus(msg);
          showToast(msg, 'error');
        }
      };

      recognition.onend = () => {
        if (!manualStopRef.current) {
          // Auto-restart continuous listening after browser silence timeout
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
      setVoiceStatus('Unable to start microphone. Please enter your mobile number manually.');
    }
  };

  const handleMobileContinue = (e) => {
    e.preventDefault();
    const cleaned = mobile.replace(/\D/g, '');
    if (!isValidIndianMobile(cleaned)) {
      const msg = 'Please enter a valid 10-digit Indian mobile number (starting with 6-9).';
      setMobileError(msg);
      showToast(msg, 'error');
      return;
    }
    setMobileError('');
    openOtpVerification(cleaned, {
      lang: voiceLang === 'hi-IN' ? 'hi' : 'en',
      from: location.state?.from?.pathname,
    });
  };

  const authenticateWithPassword = async (loginId, loginPassword) => {
    if (submissionInProgressRef.current) return;
    submissionInProgressRef.current = true;
    setSubmitting(true);
    try {
      const res = await login(loginId, loginPassword);
      if (res.success) {
        showToast('Welcome back to HostelSaathi!', 'success');
        const from = location.state?.from?.pathname;
        if (from) return navigate(from);
        if (isAdminUser(res.user)) navigate('/admin');
        else if (res.user.role === 'owner') navigate('/owner');
        else navigate('/home');
      } else {
        const serverMessage = typeof res.message === 'string' ? res.message.trim() : '';
        const message = import.meta.env.DEV && (!serverMessage || /^login failed\.?$/i.test(serverMessage))
          ? 'Login API rejected the request without details. Check that the PHP backend is current and connected to the local HostelSaathi database.'
          : serverMessage || 'Login failed.';
        showToast(message, 'error');
      }
    } catch (err) {
      const message = err.response?.data?.message || (
        import.meta.env.DEV
          ? 'Cannot reach the PHP API. Start the backend and MySQL, then retry.'
          : 'Unable to connect to the login service. Please try again.'
      );
      showToast(message, 'error');
    } finally {
      submissionInProgressRef.current = false;
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (submissionInProgressRef.current) return;

    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      showToast('Email/mobile and password are required.', 'error');
      return;
    }
    if (trimmedId.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedId)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }

    await authenticateWithPassword(trimmedId, password);
  };

  const fillLocalDemoAccount = (account) => {
    setLoginMode('password');
    setIdentifier(account.email);
    setPassword(account.password);
  };

  const loginLocalDemoAccount = async (account) => {
    fillLocalDemoAccount(account);
    await authenticateWithPassword(account.email, account.password);
  };
  localDemoLoginRef.current = loginLocalDemoAccount;

  const demoVoiceCommands = useMemo(() => LOCAL_DEMO_ACCOUNTS.map((account) => {
    const patterns = account.label === 'Admin'
      ? ['admin login', 'login as admin', 'admin sign in', 'एडमिन लॉगिन', 'admin', 'एडमिन']
      : account.label === 'Student'
      ? ['student login', 'user login', 'login as student', 'student sign in', 'स्टूडेंट लॉगिन', 'छात्र लॉगिन', 'student', 'user', 'स्टूडेंट', 'छात्र']
      : ['hostel login', 'hostel owner login', 'owner login', 'login as hostel owner', 'hostel malik login', 'हॉस्टल लॉगिन', 'मालिक लॉगिन', 'hostel', 'owner', 'हॉस्टल', 'ओनर', 'मालिक'];
    return {
      patterns,
      description: `Login as ${account.label}`,
      handler: () => { void localDemoLoginRef.current(account); },
    };
  }), []);
  useVoiceCommands(demoVoiceCommands);

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex flex-col justify-center items-center p-4">
      <div className="mb-6">
        <Logo to="/home" size="lg" />
      </div>

      <div className="bg-white rounded-3xl shadow-card border border-[#E6E6FA] max-w-md w-full p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-[#20002E] mb-1">Welcome Back</h1>
        <p className="text-sm text-[#888888] mb-5">Sign in with Voice / Mobile OTP or Password</p>

        {/* Login mode tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] mb-6">
          <button
            type="button"
            onClick={() => setLoginMode('voice')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              loginMode === 'voice'
                ? 'bg-white text-[#20002E] shadow-sm border border-[#E6E6FA]'
                : 'text-[#666666] hover:text-[#20002E]'
            }`}
          >
            <Mic className="w-3.5 h-3.5 text-[#FF4B2B]" />
            Voice / Mobile OTP
          </button>
          <button
            type="button"
            onClick={() => setLoginMode('password')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              loginMode === 'password'
                ? 'bg-white text-[#20002E] shadow-sm border border-[#E6E6FA]'
                : 'text-[#666666] hover:text-[#20002E]'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-[#FF4B2B]" />
            Email &amp; Password
          </button>
        </div>

        {loginMode === 'voice' ? (
          <form onSubmit={handleMobileContinue} className="space-y-4">
            {/* Voice Language Selector */}
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#20002E]">Mobile Number (Voice or Manual)</label>
              <div className="inline-flex rounded-full bg-[#F8F7FC] border border-[#E6E6FA] p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setVoiceLang('en-IN')}
                  className={`px-2.5 py-0.5 rounded-full transition ${
                    voiceLang === 'en-IN' ? 'bg-[#20002E] text-white' : 'text-[#666666]'
                  }`}
                >
                  English / Hinglish
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceLang('hi-IN')}
                  className={`px-2.5 py-0.5 rounded-full transition ${
                    voiceLang === 'hi-IN' ? 'bg-[#20002E] text-white' : 'text-[#666666]'
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>

            {/* Mobile input + Microphone Button */}
            <div className="flex items-center gap-2">
              <div
                className={`flex-1 flex items-center gap-2 bg-[#F8F7FC] border rounded-2xl px-3.5 py-3 ${
                  mobileError ? 'border-red-400' : 'border-[#E6E6FA]'
                }`}
              >
                <Phone className="w-4 h-4 text-[#FF4B2B] shrink-0" />
                <span className="text-xs font-bold text-[#666666] shrink-0">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setMobile(val);
                    setMobileError('');
                    // Auto-advance when 10 digits are entered
                    if (val.length === 10 && isValidIndianMobile(val)) {
                      stopVoiceInput();
                      openOtpVerification(val, {
                        lang: voiceLang === 'hi-IN' ? 'hi' : 'en',
                        from: location.state?.from?.pathname,
                      });
                    }
                  }}
                  placeholder="Enter your mobile number"
                  className="bg-transparent w-full text-sm font-semibold text-[#20002E] focus:outline-none tracking-wide"
                />
              </div>

              <button
                type="button"
                onClick={startVoiceInput}
                aria-label={listening ? 'Stop voice input' : 'Speak mobile number'}
                className={`relative w-12 h-12 rounded-2xl flex items-center justify-center text-white transition shrink-0 ${
                  listening
                    ? 'bg-red-600 shadow-lg ring-4 ring-red-200 animate-pulse'
                    : 'bg-[#20002E] hover:bg-[#FF4B2B]'
                }`}
                title="Speak mobile number in Hindi, English, or Hinglish"
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            </div>

            {mobileError && <p className="text-xs font-semibold text-red-600">{mobileError}</p>}

            {/* Voice Recognition Status */}
            {voiceStatus && (
              <div
                className={`p-3 rounded-2xl border text-xs flex items-start gap-2 ${
                  listening
                    ? 'bg-orange-50 border-orange-200 text-[#20002E]'
                    : 'bg-[#F8F7FC] border-[#E6E6FA] text-[#555555]'
                }`}
              >
                <Volume2 className="w-4 h-4 text-[#FF4B2B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{voiceStatus}</p>
                  {transcript && (
                    <p className="text-[11px] text-[#888888] mt-0.5">Heard: &ldquo;{transcript}&rdquo;</p>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-bold text-sm shadow-orange-glow flex items-center justify-center gap-2 transition"
            >
              Continue to Demo OTP
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-center text-[#888888]">
              Tip: Speak your 10-digit number or say &ldquo;Continue&rdquo; / &ldquo;Aage badho&rdquo; via mic.
            </p>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Email or Mobile</label>
              <div className="flex items-center gap-2.5 bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-4 py-3">
                <Mail className="w-4 h-4 text-[#FF4B2B]" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter email or mobile number"
                  className="bg-transparent w-full text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#20002E] mb-1.5">Password</label>
              <div className="flex items-center gap-2.5 bg-[#F8F7FC] border border-[#E6E6FA] rounded-2xl px-4 py-3">
                <Lock className="w-4 h-4 text-[#FF4B2B]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-transparent w-full text-sm focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-[#FF4B2B] hover:bg-[#e63e20] text-white font-bold text-sm shadow-orange-glow flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Login'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}



        {loginMode === 'password' && LOCAL_DEMO_ACCOUNTS.length > 0 && (
          <div className="mt-4 rounded-2xl border border-[#E6E6FA] bg-[#F8F7FC] p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#666666]">
              Demo account autofill
            </p>
            <p className="mb-2 text-[11px] text-[#888888]">
              Or use the bottom-right mic and say “Admin”, “Student”, or “Hostel login”.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {LOCAL_DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.label}
                  type="button"
                  onClick={() => fillLocalDemoAccount(account)}
                  className="rounded-xl border border-[#E6E6FA] bg-white px-2 py-2 text-xs font-bold text-[#20002E] hover:border-[#FF4B2B] hover:text-[#FF4B2B]"
                >
                  {account.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-[#888888]">
          New to HostelSaathi?{' '}
          <Link to="/register" className="text-[#FF4B2B] font-bold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
