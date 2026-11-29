import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, X, Search, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { parseVoiceQuery } from '../utils/voiceParser';

export default function VoiceSearchModal({ isOpen, onClose, onSearch }) {
  const { speechCode, t } = useLanguage();
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = speechCode || 'en-IN';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setError('');
    };

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      setTranscript(combined);
      if (event.results[event.results.length - 1].isFinal) {
        setListening(false);
        const parsed = parseVoiceQuery(combined);
        setTimeout(() => {
          onSearch(parsed, combined);
          onClose();
        }, 500);
      }
    };

    recognition.onerror = (e) => {
      setListening(false);
      if (e.error === 'not-allowed') {
        setError('Microphone permission denied. You can type your search below.');
      } else {
        setError('Could not recognize speech. Try speaking clearly or type below.');
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    };
  }, [speechCode, onClose, onSearch]);

  useEffect(() => {
    if (isOpen && supported && recognitionRef.current) {
      setTranscript('');
      setError('');
      try {
        recognitionRef.current.lang = speechCode || 'en-IN';
        recognitionRef.current.start();
      } catch {
        // ignore if already started
      }
    }
  }, [isOpen, supported, speechCode]);

  if (!isOpen) return null;

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (listening) {
      recognitionRef.current.stop();
    } else {
      setTranscript('');
      setError('');
      recognitionRef.current.start();
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!transcript.trim()) return;
    const parsed = parseVoiceQuery(transcript);
    onSearch(parsed, transcript);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#20002E]/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative animate-fadeIn">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F8F7FC] flex items-center justify-center text-[#333333] hover:bg-[#E6E6FA]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6E6FA] text-[#20002E] text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#FF4B2B]" />
            Voice-First Search ({speechCode})
          </div>

          <h3 className="text-xl font-bold text-[#20002E] mb-2">
            {listening ? t('home.listening') : t('home.voiceBtn')}
          </h3>
          <p className="text-sm text-[#888888] mb-6">
            Try: &ldquo;Find boys hostel in Lucknow under 6000 rupees&rdquo;
          </p>

          {supported ? (
            <button
              type="button"
              onClick={toggleListening}
              className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center text-white transition-all ${
                listening ? 'bg-[#FF4B2B] voice-pulse' : 'bg-[#20002E] hover:bg-[#35004d]'
              }`}
            >
              {listening ? <Mic className="w-10 h-10" /> : <MicOff className="w-9 h-9" />}
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-amber-50 text-amber-800 text-xs mb-4">
              Web Speech API is unavailable in this browser. Type your query below:
            </div>
          )}

          {error && <p className="mt-4 text-xs text-red-600 font-medium">{error}</p>}

          <form onSubmit={handleManualSubmit} className="mt-6">
            <div className="relative">
              <input
                type="text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Your spoken or typed query..."
                className="w-full pl-4 pr-12 py-3 rounded-2xl bg-[#F8F7FC] border border-[#E6E6FA] text-sm focus:outline-none focus:border-[#FF4B2B]"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 w-9 h-9 rounded-xl bg-[#FF4B2B] text-white flex items-center justify-center hover:bg-[#e63e20]"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {[
              'Boys hostel in Lucknow under 6000',
              'Girls hostel in Delhi',
              'Double sharing in Pune',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  const parsed = parseVoiceQuery(sample);
                  onSearch(parsed, sample);
                  onClose();
                }}
                className="text-[11px] px-2.5 py-1 rounded-full bg-[#F8F7FC] hover:bg-[#E6E6FA] text-[#20002E] transition"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
