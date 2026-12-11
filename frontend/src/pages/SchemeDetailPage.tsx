import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileSearch,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import type { Scheme } from '../types';

export function SchemeDetailPage() {
  const { id } = useParams();
  const { lang } = useAuth();
  const navigate = useNavigate();
  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [loading, setLoading] = useState(true);
  const [addingApp, setAddingApp] = useState(false);

  useEffect(() => {
    apiFetch<{ scheme: Scheme }>(`/api/schemes/${id}`)
      .then((res) => setScheme(res.scheme))
      .finally(() => setLoading(false));
  }, [id]);

  const startJourney = async () => {
    if (!scheme) return;
    setAddingApp(true);
    try {
      await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          scheme_id: scheme.id,
          scheme_name: scheme.name,
          status: 'Preparation',
          journey_stage: 'GOAL_SELECTED',
          notes: 'Started from Scheme Details page.',
        }),
      });
      navigate('/journey');
    } finally {
      setAddingApp(false);
    }
  };

  if (loading) {
    return <div className="card-surface p-8 animate-pulse h-72" />;
  }
  if (!scheme) {
    return <div className="card-surface p-8 text-sm">Scheme not found.</div>;
  }

  return (
    <div className="space-y-6">
      <Link to="/schemes" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#142D50]">
        <ArrowLeft className="h-4 w-4" /> Back to Explore Schemes
      </Link>

      <div className="card-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#2563EB]">
                {scheme.category}
              </span>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#16A34A] inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> {scheme.source_name}
              </span>
              <span className="text-xs text-[#64748B]">Verified: {scheme.last_verified_at}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#142D50]">
              {lang === 'hi' ? scheme.name_hi : scheme.name}
            </h1>
            <p className="text-xs font-medium text-[#64748B]">{scheme.ministry} • Scope: {scheme.state_scope}</p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to={`/eligibility?schemeId=${scheme.id}`} className="btn-primary">
              <ClipboardCheck className="h-4 w-4" /> Check Eligibility
            </Link>
            <button type="button" onClick={() => void startJourney()} disabled={addingApp} className="btn-navy">
              <PlusCircle className="h-4 w-4" /> {addingApp ? 'Starting...' : 'Start Digital Journey'}
            </button>
          </div>
        </div>

        <p className="text-sm text-[#475569] leading-relaxed">
          {lang === 'hi' ? scheme.summary_hi : scheme.summary}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-slate-50 p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#142D50]">Verified Benefits</h2>
            <ul className="space-y-2 text-xs text-[#475569]">
              {scheme.benefits.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-slate-50 p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#142D50]">Eligibility Criteria Summary</h2>
            <p className="text-xs text-[#475569] leading-relaxed">{scheme.eligibility_rules.notes}</p>
            <div className="flex flex-wrap gap-2 text-[11px]">
              {scheme.eligibility_rules.maxIncome && (
                <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-semibold">
                  Max Income: ₹{scheme.eligibility_rules.maxIncome.toLocaleString('en-IN')}
                </span>
              )}
              {scheme.eligibility_rules.minAge && (
                <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-semibold">
                  Min Age: {scheme.eligibility_rules.minAge} yrs
                </span>
              )}
              {scheme.eligibility_rules.maxAge && (
                <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-semibold">
                  Max Age: {scheme.eligibility_rules.maxAge} yrs
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[#142D50]">Required Documents</h2>
            <div className="space-y-2">
              {scheme.required_documents.map((doc) => (
                <div key={doc.docType} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#142D50]">
                      {lang === 'hi' ? doc.labelHi : doc.label}
                    </span>
                    <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${doc.mandatory ? 'bg-blue-50 text-[#2563EB]' : 'bg-slate-100 text-[#64748B]'}`}>
                      {doc.mandatory ? 'Mandatory' : 'Optional'}
                    </span>
                  </div>
                  <p className="mt-1 text-[#64748B]">{doc.notes}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[#142D50]">Official Application Process</h2>
            <ol className="space-y-2.5">
              {scheme.application_steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs text-[#475569]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#142D50] text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>

            <div className="pt-3 flex flex-wrap gap-2.5">
              <Link to={`/doctor?schemeId=${scheme.id}`} className="btn-secondary !text-xs">
                <FileSearch className="h-3.5 w-3.5 text-[#2563EB]" /> Run Application Doctor
              </Link>
              <Link to={`/simulator?schemeId=${scheme.id}`} className="btn-secondary !text-xs">
                <Activity className="h-3.5 w-3.5 text-[#F59E0B]" /> Simulate Application
              </Link>
              <a
                href={scheme.official_url}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary !text-xs"
              >
                Visit Official Portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
