import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  Circle,
  MessageSquare,
  Route as RouteIcon,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import type { ApplicationRecord } from '../types';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

const JOURNEY_STAGES = [
  { key: 'GOAL_SELECTED', label: 'Goal Selected', pct: 12 },
  { key: 'ELIGIBILITY_CHECKED', label: 'Eligibility Checked', pct: 25 },
  { key: 'DOCUMENTS_PREPARED', label: 'Documents Prepared', pct: 42 },
  { key: 'READINESS_CHECKED', label: 'Readiness Checked', pct: 58 },
  { key: 'APPLICATION_PREPARED', label: 'Application Prepared', pct: 72 },
  { key: 'APPLICATION_SUBMITTED', label: 'Application Submitted (User)', pct: 84 },
  { key: 'STATUS_TRACKED', label: 'Status Tracked', pct: 92 },
  { key: 'JOURNEY_COMPLETED', label: 'Journey Completed', pct: 100 },
];

const QUICK_QUESTIONS = [
  'What should I do next?',
  'Which document is pending?',
  'What is blocking my application?',
  'What should I complete this week?',
];

export function JourneyPage() {
  const { lang } = useAuth();
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [aiAnswer, setAiAnswer] = useState('');
  const [asking, setAsking] = useState(false);

  const loadJourney = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ applications: ApplicationRecord[] }>('/api/applications');
      setApplications(res.applications);
      if (res.applications.length > 0 && !selectedId) {
        setSelectedId(res.applications[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadJourney();
  }, []);

  const activeApp = applications.find((a) => a.id === selectedId) || applications[0];

  const updateStage = async (stageKey: string) => {
    if (!activeApp) return;
    await apiFetch(`/api/applications/${activeApp.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        journey_stage: stageKey,
        status:
          stageKey === 'APPLICATION_SUBMITTED'
            ? 'Submitted by User'
            : stageKey === 'JOURNEY_COMPLETED'
            ? 'Completed'
            : activeApp.status,
      }),
    });
    await loadJourney();
  };

  const askJourneyQuestion = async (question: string) => {
    setAsking(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: question,
          language: lang,
          sessionId: 'journey-twin',
        }),
      });
      setAiAnswer(res.message);
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return <div className="card-surface p-8 h-64 animate-pulse" />;
  }

  const currentStageIdx = activeApp
    ? JOURNEY_STAGES.findIndex((s) => s.key === activeApp.journey_stage)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            Digital Twin Representation
          </span>
          <h1 className="text-2xl font-extrabold text-[#142D50]">My Digital Government Journey</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Dynamic representation of your government-service goals, readiness, tasks, and next steps.
          </p>
        </div>
        {applications.length > 1 && (
          <select
            value={activeApp?.id || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="input-field !w-auto min-w-[240px]"
          >
            {applications.map((a) => (
              <option key={a.id} value={a.id}>
                {a.scheme_name}
              </option>
            ))}
          </select>
        )}
      </div>

      <DisclaimerBanner
        variant="ai"
        text="This Digital Journey tracks your personal preparation and user-reported progress. CIVIXA AI does not claim official portal submission unless authorized integration is connected."
      />

      {!activeApp ? (
        <div className="card-surface p-8 text-center space-y-3">
          <RouteIcon className="h-10 w-10 text-[#2563EB] mx-auto" />
          <p className="text-base font-bold text-[#142D50]">No Active Government Journey Yet</p>
          <p className="text-xs text-[#64748B]">Pick a verified scheme or create a record in Application Tracker to begin.</p>
          <Link to="/schemes" className="btn-primary inline-flex">
            Explore Schemes <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* Header Progress Card */}
          <div className="card-surface p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#142D50]">{activeApp.scheme_name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                  <span>
                    Status: <strong className="text-[#142D50]">{activeApp.status}</strong> (User-Reported)
                  </span>
                  {activeApp.target_deadline && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#F59E0B]" /> Target Deadline: {activeApp.target_deadline}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-left md:text-right">
                <span className="text-2xl font-extrabold text-[#2563EB]">{activeApp.progress_percent}%</span>
                <p className="text-[11px] font-semibold text-[#64748B]">Journey Completion</p>
              </div>
            </div>

            <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#16A34A] transition-all duration-500"
                style={{ width: `${activeApp.progress_percent}%` }}
              />
            </div>

            {/* Interactive 8-Stage Visual Timeline */}
            <div className="pt-2">
              <p className="text-xs font-semibold text-[#64748B] mb-3">
                Click any milestone below to update your current journey stage:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {JOURNEY_STAGES.map((stage, idx) => {
                  const done = idx <= currentStageIdx;
                  const isCurrent = idx === currentStageIdx;
                  return (
                    <button
                      key={stage.key}
                      type="button"
                      onClick={() => void updateStage(stage.key)}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        isCurrent
                          ? 'border-[#2563EB] bg-blue-50 ring-2 ring-[#2563EB]/20'
                          : done
                          ? 'border-emerald-200 bg-emerald-50/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          Stage {idx + 1}
                        </span>
                        {done ? (
                          <CheckCircle2 className={`h-4 w-4 ${isCurrent ? 'text-[#2563EB]' : 'text-[#16A34A]'}`} />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-300" />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-[#142D50]">{stage.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* AI Recommendation & Quick Questions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 card-surface p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#F59E0B]" />
                <h2 className="text-base font-bold text-[#142D50]">Ask Your Digital Journey Twin</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={asking}
                    onClick={() => void askJourneyQuestion(q)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-[#142D50] hover:bg-blue-100 transition-colors"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" />
                    {q}
                  </button>
                ))}
              </div>

              {asking ? (
                <div className="rounded-xl bg-slate-50 p-4 text-xs text-[#64748B]">Analyzing your live journey state...</div>
              ) : aiAnswer ? (
                <div className="rounded-xl bg-[#142D50] text-white p-4 text-xs leading-relaxed whitespace-pre-line">
                  <div className="flex items-center gap-1.5 font-bold text-amber-300 mb-1.5">
                    <Bot className="h-4 w-4" /> CIVI Journey Insight
                  </div>
                  {aiAnswer}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 p-4 text-xs text-[#64748B]">
                  Click any question above to get instant guidance grounded in your current documents, tasks, and scheme deadlines.
                </div>
              )}
            </div>

            <div className="lg:col-span-5 card-surface p-6 space-y-3">
              <h2 className="text-base font-bold text-[#142D50]">Journey Action Shortcuts</h2>
              <div className="space-y-2.5">
                <Link to={`/doctor?schemeId=${activeApp.scheme_id || ''}`} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-xs font-semibold text-[#142D50] hover:bg-slate-50">
                  <span>Verify Documents in Application Doctor</span>
                  <ArrowRight className="h-4 w-4 text-[#2563EB]" />
                </Link>
                <Link to={`/simulator?schemeId=${activeApp.scheme_id || ''}`} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-xs font-semibold text-[#142D50] hover:bg-slate-50">
                  <span>Simulate What-If Document Fixes</span>
                  <ArrowRight className="h-4 w-4 text-[#F59E0B]" />
                </Link>
                <Link to="/tracker" className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-xs font-semibold text-[#142D50] hover:bg-slate-50">
                  <span>Update Reference Number & Tasks</span>
                  <ArrowRight className="h-4 w-4 text-[#16A34A]" />
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
