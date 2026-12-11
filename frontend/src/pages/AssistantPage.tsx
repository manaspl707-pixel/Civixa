import React, { useEffect, useRef, useState } from 'react';
import { Bot, ExternalLink, Send, Sparkles, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  message: string;
  language: string;
  meta?: {
    provider?: string;
    citedSchemes?: Array<{ id: string; name: string; official_url: string }>;
    suggestedActions?: string[];
  } | null;
  created_at: string;
}

const SUGGESTED_PROMPTS = [
  'Find scholarships for students.',
  'Help me understand government schemes.',
  'Check my required documents.',
  'Explain my application status.',
  'What should I do next?',
];

const SUGGESTED_PROMPTS_HI = [
  'छात्रों के लिए छात्रवृत्ति खोजें।',
  'सरकारी योजनाओं को समझने में मदद करें।',
  'मेरे आवश्यक दस्तावेज़ जांचें।',
  'मेरे आवेदन की स्थिति समझाएं।',
  'मुझे आगे क्या करना चाहिए?',
];

export function AssistantPage() {
  const { lang } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadHistory = async () => {
    const res = await apiFetch<{ messages: ChatMessage[] }>('/api/assistant/history?sessionId=default');
    setMessages(res.messages);
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setInput('');
    const tempUser: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      message: trimmed,
      language: lang,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUser]);
    setSending(true);
    try {
      const reply = await apiFetch<ChatMessage>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed, language: lang, sessionId: 'default' }),
      });
      setMessages((prev) => [...prev, reply]);
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    await apiFetch('/api/assistant/history?sessionId=default', { method: 'DELETE' });
    setMessages([]);
  };

  const prompts = lang === 'hi' ? SUGGESTED_PROMPTS_HI : SUGGESTED_PROMPTS;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142D50]">
            CIVI – Your Personal Government Assistant
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Context-aware RAG assistant grounded in verified schemes, your documents, and your Digital Journey.
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => void clearHistory()} className="btn-secondary !text-xs">
            <Trash2 className="h-3.5 w-3.5" /> Clear Chat
          </button>
        )}
      </div>

      <DisclaimerBanner
        variant="ai"
        text="CIVI answers using verified CIVIXA AI scheme records and your saved workspace context. Always verify final rules on official government portals."
      />

      {/* Chat Container */}
      <div className="card-surface flex flex-col h-[62vh] min-h-[420px]">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center max-w-md mx-auto py-8 space-y-4">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-[#142D50] text-white flex items-center justify-center">
                <Bot className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#142D50]">
                  {lang === 'hi' ? 'नमस्ते! मैं CIVI हूँ।' : 'Namaste! I am CIVI.'}
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  {lang === 'hi'
                    ? 'मुझसे सरकारी योजनाओं, पात्रता, दस्तावेज़ों या अगले कदमों के बारे में पूछें।'
                    : 'Ask me about government schemes, required documents, application status, or what to do next.'}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendMessage(p)}
                    className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-[#142D50] hover:bg-blue-100 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <div className="h-8 w-8 rounded-xl bg-[#142D50] text-white flex items-center justify-center shrink-0 mt-1">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-50 border border-slate-200/80 text-[#172B4D]'
                }`}
              >
                {m.message}

                {m.meta?.citedSchemes && m.meta.citedSchemes.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex flex-wrap gap-2">
                    {m.meta.citedSchemes.map((cs) => (
                      <a
                        key={cs.id}
                        href={cs.official_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                      >
                        {cs.name} <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}

                {m.meta?.provider && (
                  <p className="mt-2 text-[10px] text-[#64748B] flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-[#F59E0B]" /> Engine: {m.meta.provider}
                  </p>
                )}
              </div>
              {m.role === 'user' && (
                <div className="h-8 w-8 rounded-xl bg-blue-100 text-[#2563EB] flex items-center justify-center shrink-0 mt-1">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2.5 text-xs text-[#64748B]">
              <div className="h-8 w-8 rounded-xl bg-[#142D50] text-white flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl bg-slate-100 px-4 py-2.5 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#2563EB] animate-bounce" />
                <span className="h-2 w-2 rounded-full bg-[#2563EB] animate-bounce [animation-delay:0.15s]" />
                <span className="h-2 w-2 rounded-full bg-[#2563EB] animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Suggested Prompts Bar */}
        {messages.length > 0 && (
          <div className="px-4 py-2 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void sendMessage(p)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-[#475569] hover:bg-blue-50 hover:text-[#2563EB]"
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-3 sm:p-4 border-t border-slate-200/80 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'hi' ? 'CIVI से अपना प्रश्न पूछें...' : 'Ask CIVI about schemes, documents, or next steps...'}
            className="input-field"
          />
          <button type="submit" disabled={!input.trim() || sending} className="btn-primary shrink-0">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
