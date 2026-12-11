import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Database, FileCheck2, Landmark, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

interface MemoryData {
  profile: Record<string, string | number | null>;
  documents: Array<{ id: string; title: string; doc_type: string; status: string }>;
  savedSchemes: Array<{ id: string; scheme_id: string; name: string; category: string }>;
  eligibilityHistory: Array<{ id: string; scheme_name: string; status: string; confidence_score: number }>;
  applications: Array<{ id: string; scheme_name: string; status: string; progress_percent: number }>;
}

export function MemoryPage() {
  const { profile, refreshUser } = useAuth();
  const [data, setData] = useState<MemoryData | null>(null);
  const [consent, setConsent] = useState(profile?.consent_memory ?? true);

  useEffect(() => {
    apiFetch<MemoryData>('/api/dashboard/memory').then(setData);
  }, []);

  const toggleConsent = async () => {
    const next = !consent;
    setConsent(next);
    await apiFetch('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ consent_memory: next }),
    });
    await refreshUser();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142D50]">Citizen Digital Memory</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Consent-managed personal details, reusable documents, and scheme history—never re-ask what you already shared.
          </p>
        </div>
        <button type="button" onClick={() => void toggleConsent()} className="btn-secondary">
          <ShieldCheck className={`h-4 w-4 ${consent ? 'text-[#16A34A]' : 'text-slate-400'}`} />
          Memory Consent: {consent ? 'Enabled' : 'Paused'}
        </button>
      </div>

      {!data ? (
        <div className="card-surface p-8 h-48 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card-surface p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#142D50] flex items-center gap-2">
                <Database className="h-4 w-4 text-[#2563EB]" /> Reusable Citizen Profile
              </h2>
              <Link to="/settings" className="text-xs font-semibold text-[#2563EB] hover:underline">
                Edit Profile
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                ['Occupation', data.profile?.occupation],
                ['State', data.profile?.state],
                ['District', data.profile?.district],
                ['Category', data.profile?.category],
                ['Education', data.profile?.education_level],
                ['Annual Income', data.profile?.annual_income ? `₹${Number(data.profile.annual_income).toLocaleString('en-IN')}` : '—'],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[#64748B]">{k}</p>
                  <p className="font-bold text-[#142D50] mt-0.5">{v || 'Not set'}</p>
                </div>
              ))}
            </div>
            <Link to="/eligibility" className="btn-primary !text-xs w-full">
              Reuse Profile in Eligibility Checker
            </Link>
          </div>

          <div className="card-surface p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#142D50] flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#16A34A]" /> Stored Documents ({data.documents.length})
              </h2>
              <Link to="/vault" className="text-xs font-semibold text-[#2563EB] hover:underline">
                Manage Vault
              </Link>
            </div>
            <div className="space-y-2">
              {data.documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                  <span className="font-semibold text-[#142D50]">{d.title}</span>
                  <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${d.status === 'expired' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-[#16A34A]'}`}>
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="card-surface p-6 space-y-3">
            <h2 className="text-base font-bold text-[#142D50] flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#2563EB]" /> Saved Schemes ({data.savedSchemes.length})
            </h2>
            {data.savedSchemes.length === 0 ? (
              <p className="text-xs text-[#64748B]">No saved schemes yet.</p>
            ) : (
              data.savedSchemes.map((s) => (
                <Link
                  key={s.id}
                  to={`/schemes/${s.scheme_id}`}
                  className="block rounded-xl border border-slate-200 p-3 text-xs hover:bg-slate-50"
                >
                  <p className="font-bold text-[#142D50]">{s.name}</p>
                  <p className="text-[#64748B] mt-0.5">{s.category}</p>
                </Link>
              ))
            )}
          </div>

          <div className="card-surface p-6 space-y-3">
            <h2 className="text-base font-bold text-[#142D50] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" /> Eligibility & Application History
            </h2>
            {data.eligibilityHistory.map((e) => (
              <div key={e.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                <p className="font-bold text-[#142D50]">{e.scheme_name}</p>
                <p className="text-[#64748B] mt-0.5">
                  {e.status} • Confidence {e.confidence_score}%
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
