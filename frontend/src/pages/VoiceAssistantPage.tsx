import React, { useState } from 'react';
import { FileText, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

declare global {
  interface Window {
    SpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };
    webkitSpeechRecognition?: Window['SpeechRecognition'];
  }
}

export function VoiceAssistantPage() {
  const { lang } = useAuth();
  const [voiceLang, setVoiceLang] = useState<'en' | 'hi'>(lang);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [responseText, setResponseText] = useState('');
  const [grievanceDraft, setGrievanceDraft] = useState('');
  const [department, setDepartment] = useState('District Scholarship & Social Welfare Office');
  const [busy, setBusy] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = voiceLang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const startListening = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setSpeechNotice(
        'Browser microphone speech recognition is unavailable here. Use the text fallback box below to test voice queries and grievance drafting.'
      );
      return;
    }
    setSpeechNotice('');
    const rec = new Recognition();
    rec.lang = voiceLang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript || '';
      setTranscript(spoken);
    };
    rec.onerror = () => {
      setListening(false);
      setSpeechNotice('Microphone capture interrupted. You can edit or type your request below.');
    };
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const askByVoice = async (queryText = transcript) => {
    if (!queryText.trim()) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message: queryText, language: voiceLang, sessionId: 'voice' }),
      });
      setResponseText(res.message);
      speakText(res.message);
    } finally {
      setBusy(false);
    }
  };

  const prepareGrievance = async () => {
    if (!transcript.trim()) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ draft: string }>('/api/assistant/grievance-draft', {
        method: 'POST',
        body: JSON.stringify({ transcript, department, language: voiceLang }),
      });
      setGrievanceDraft(res.draft);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142D50]">Voice-to-Government Assistant</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Speak in Hindi or English to discover schemes, ask questions, or prepare a formal grievance draft.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setVoiceLang('en')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              voiceLang === 'en' ? 'bg-[#142D50] text-white' : 'text-[#64748B]'
            }`}
          >
            English (en-IN)
          </button>
          <button
            type="button"
            onClick={() => setVoiceLang('hi')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              voiceLang === 'hi' ? 'bg-[#142D50] text-white' : 'text-[#64748B]'
            }`}
          >
            हिंदी (hi-IN)
          </button>
        </div>
      </div>

      {speechNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {speechNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 card-surface p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#142D50]">Voice Input & Text Fallback</h2>
            <button
              type="button"
              onClick={startListening}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition-all ${
                listening ? 'bg-rose-600 animate-pulse' : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {listening ? 'Listening...' : 'Tap to Speak'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">
              Spoken Transcript / Typed Fallback
            </label>
            <textarea
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={
                voiceLang === 'hi'
                  ? 'उदाहरण: "मुझे कॉलेज के छात्रों के लिए छात्रवृत्ति खोजनी है"'
                  : 'Example: "I want to find scholarships for college students."'
              }
              className="input-field"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              'I want to find scholarships for college students.',
              'My income certificate expired, what happens if I apply?',
              'मुझे किसान सम्मान निधि योजना की जानकारी चाहिए।',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setTranscript(sample);
                  void askByVoice(sample);
                }}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:bg-blue-50 hover:text-[#2563EB]"
              >
                Try: "{sample}"
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!transcript.trim() || busy}
              onClick={() => void askByVoice()}
              className="btn-primary"
            >
              <Send className="h-4 w-4" /> Ask CIVI & Speak Reply
            </button>
            <button
              type="button"
              disabled={!transcript.trim() || busy}
              onClick={() => void prepareGrievance()}
              className="btn-secondary"
            >
              <FileText className="h-4 w-4 text-[#F59E0B]" /> Draft Grievance Letter
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="card-surface p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#142D50]">CIVI Spoken Response</h2>
              {responseText && (
                <button
                  type="button"
                  onClick={() => speakText(responseText)}
                  className="btn-secondary !py-1 !px-2.5 !text-xs"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#2563EB]" /> Read Aloud
                </button>
              )}
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-[#172B4D] whitespace-pre-line min-h-[120px]">
              {responseText || 'Your voice assistant answer will appear here and be read aloud automatically when supported.'}
            </div>
          </div>

          <div className="card-surface p-6 space-y-3">
            <h2 className="text-base font-bold text-[#142D50]">Voice-Assisted Grievance Draft</h2>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Target Department / Grievance Cell"
              className="input-field !text-xs"
            />
            <pre className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-[#172B4D] whitespace-pre-wrap font-sans min-h-[140px]">
              {grievanceDraft ||
                'Describe your issue above and click "Draft Grievance Letter" to generate a structured CPGRAMS / State Grievance draft.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
