import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Database,
  ExternalLink,
  FileSearch,
  History,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import type { Scheme } from '../types';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

interface EligibilityReport {
  id: string | null;
  scheme_id: string;
  scheme_name: string;
  official_url: string;
  status: string;
  confidence_score: number;
  matching_criteria: string[];
  missing_requirements: string[];
  required_documents: Array<{ docType: string; label: string; mandatory: boolean; notes: string }>;
  next_steps: string[];
  explanation: string;
  disclaimer?: string;
}

const STEPS = [
  'Personal Info',
  'Education & Work',
  'Income Details',
  'Location',
  'Scheme Questions',
];

export function EligibilityPage() {
  const { profile } = useAuth();
  const [searchParams] = useSearchParams();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [history, setHistory] = useState<Array<EligibilityReport & { created_at: string }>>([]);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<EligibilityReport | null>(null);

  const [form, setForm] = useState({
    schemeId: searchParams.get('schemeId') || 'scheme-pm-yasasvi',
    age: profile?.age ? String(profile.age) : '20',
    gender: profile?.gender || 'Male',
    category: profile?.category || 'OBC',
    occupation: profile?.occupation || 'Student',
    education_level: profile?.education_level || 'Undergraduate',
    annual_income: profile?.annual_income ? String(profile.annual_income) : '180000',
    state: profile?.state || 'Maharashtra',
    district: profile?.district || 'Pune',
    disability_status: profile?.disability_status || 'No',
    owns_pucca_house: false,
    is_taxpayer: false,
  });

  const loadData = async () => {
    const [schRes, histRes] = await Promise.all([
      apiFetch<{ schemes: Scheme[] }>('/api/schemes'),
      apiFetch<{ results: Array<EligibilityReport & { created_at: string }> }>('/api/eligibility/history'),
    ]);
    setSchemes(schRes.schemes);
    setHistory(histRes.results);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const prefillFromProfile = () => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      age: profile.age ? String(profile.age) : f.age,
      gender: profile.gender || f.gender,
      category: profile.category || f.category,
      occupation: profile.occupation || f.occupation,
      education_level: profile.education_level || f.education_level,
      annual_income: profile.annual_income !== null ? String(profile.annual_income) : f.annual_income,
      state: profile.state || f.state,
      district: profile.district || f.district,
      disability_status: profile.disability_status || f.disability_status,
    }));
  };

  const handleEvaluate = async () => {
    setSubmitting(true);
    try {
      const res = await apiFetch<EligibilityReport>('/api/eligibility/check', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          age: form.age ? Number(form.age) : null,
          annual_income: form.annual_income ? Number(form.annual_income) : null,
          saveResult: true,
        }),
      });
      setResult(res);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const badgeClass = (status: string) => {
    if (status === 'Likely Eligible') return 'bg-emerald-50 text-[#16A34A] border-emerald-200';
    if (status === 'Possibly Eligible') return 'bg-blue-50 text-[#2563EB] border-blue-200';
    if (status === 'More Information Required') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142D50]">AI Eligibility Checker</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Guided 5-step evaluation against verified Indian government scheme eligibility rules.
          </p>
        </div>
        <button type="button" onClick={prefillFromProfile} className="btn-secondary">
          <Database className="h-4 w-4 text-[#2563EB]" /> Reuse Profile from Memory
        </button>
      </div>

      <DisclaimerBanner
        variant="ai"
        text="Eligibility outcomes are rule-based guidance from published scheme guidelines. CIVIXA AI never guarantees official approval."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 card-surface p-6 space-y-6">
          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#64748B] mb-2">
              <span>
                Step {step + 1} of {STEPS.length}: <strong className="text-[#142D50]">{STEPS[step]}</strong>
              </span>
              <span>{Math.round(((step + 1) / STEPS.length) * 100)}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {STEPS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`rounded-lg py-1.5 px-2 text-[11px] font-semibold truncate transition-colors ${
                    idx === step
                      ? 'bg-[#142D50] text-white'
                      : idx < step
                      ? 'bg-blue-50 text-[#2563EB]'
                      : 'bg-slate-50 text-[#64748B]'
                  }`}
                >
                  {idx + 1}. {label}
                </button>
              ))}
            </div>
          </div>

          {/* Step Content */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#142D50] mb-1">Select Target Government Scheme</label>
                <select
                  value={form.schemeId}
                  onChange={(e) => setForm({ ...form, schemeId: e.target.value })}
                  className="input-field"
                >
                  {schemes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#142D50] mb-1">Age (Years)</label>
                  <input
                    type="number"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142D50] mb-1">Gender</label>
                  <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="input-field">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142D50] mb-1">Social Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="EBC">EBC</option>
                    <option value="DNT">DNT</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#142D50] mb-1">Current Occupation</label>
                <select value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} className="input-field">
                  <option value="Student">Student</option>
                  <option value="Farmer">Farmer</option>
                  <option value="Working Professional">Working Professional</option>
                  <option value="Self-Employed">Self-Employed</option>
                  <option value="Business Owner">Business Owner</option>
                  <option value="Unemployed">Unemployed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#142D50] mb-1">Education Level</label>
                <select
                  value={form.education_level}
                  onChange={(e) => setForm({ ...form, education_level: e.target.value })}
                  className="input-field"
                >
                  <option value="Secondary (10th)">Secondary (10th)</option>
                  <option value="Higher Secondary (11-12)">Higher Secondary (11-12)</option>
                  <option value="Diploma / ITI">Diploma / ITI</option>
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#142D50] mb-1">Annual Family Income (₹)</label>
                <input
                  type="number"
                  value={form.annual_income}
                  onChange={(e) => setForm({ ...form, annual_income: e.target.value })}
                  placeholder="e.g. 180000"
                  className="input-field"
                />
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Provide combined parental/household annual income as stated on your Income Certificate.
                </p>
              </div>
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#142D50] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_taxpayer}
                  onChange={(e) => setForm({ ...form, is_taxpayer: e.target.checked })}
                  className="rounded border-slate-300 text-[#2563EB]"
                />
                Applicant or immediate family member pays Income Tax
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#142D50] mb-1">State / UT</label>
                <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-field">
                  {['Maharashtra', 'Uttar Pradesh', 'Karnataka', 'Kerala', 'Delhi', 'Tamil Nadu', 'Gujarat', 'Rajasthan', 'Bihar', 'West Bengal'].map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#142D50] mb-1">District</label>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#142D50] mb-1">Person with Benchmark Disability (PwD)?</label>
                <select
                  value={form.disability_status}
                  onChange={(e) => setForm({ ...form, disability_status: e.target.value })}
                  className="input-field"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#142D50] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.owns_pucca_house}
                  onChange={(e) => setForm({ ...form, owns_pucca_house: e.target.checked })}
                  className="rounded border-slate-300 text-[#2563EB]"
                />
                Family already owns a pucca house in India (relevant for PMAY Housing)
              </label>
            </div>
          )}

          {/* Wizard Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="btn-secondary"
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="btn-primary">
                Next Step <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" onClick={() => void handleEvaluate()} disabled={submitting} className="btn-navy">
                <ClipboardCheck className="h-4 w-4" />
                {submitting ? 'Evaluating...' : 'Check & Save Eligibility'}
              </button>
            )}
          </div>

          {/* Result Panel */}
          {result && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#64748B]">Evaluation Result for {result.scheme_name}</p>
                  <div className={`mt-1 inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-extrabold ${badgeClass(result.status)}`}>
                    {result.status}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#64748B]">Rule Match Confidence</span>
                  <p className="text-xl font-extrabold text-[#142D50]">{result.confidence_score}%</p>
                </div>
              </div>

              <p className="text-xs text-[#475569] leading-relaxed">{result.explanation}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-white p-4 border border-slate-200/80">
                  <h3 className="text-xs font-bold text-[#16A34A] mb-2">Matching Criteria</h3>
                  {result.matching_criteria.length === 0 ? (
                    <p className="text-xs text-[#64748B]">None matched yet.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#475569]">
                      {result.matching_criteria.map((m, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl bg-white p-4 border border-slate-200/80">
                  <h3 className="text-xs font-bold text-amber-700 mb-2">Missing / Unmet Requirements</h3>
                  {result.missing_requirements.length === 0 ? (
                    <p className="text-xs text-[#16A34A]">No unmet criteria detected!</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#475569]">
                      {result.missing_requirements.map((m, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link to={`/doctor?schemeId=${result.scheme_id}`} className="btn-primary !text-xs">
                  <FileSearch className="h-3.5 w-3.5" /> Check Documents in Application Doctor
                </Link>
                <a href={result.official_url} target="_blank" rel="noreferrer" className="btn-secondary !text-xs">
                  Official Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Saved Eligibility History */}
        <div className="lg:col-span-4 card-surface p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#142D50]">Saved Eligibility History</h2>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[#64748B]">No saved eligibility checks yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div
                  key={item.id || item.created_at}
                  onClick={() => setResult(item)}
                  className="cursor-pointer rounded-xl border border-slate-200 p-3.5 hover:border-[#2563EB]/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${badgeClass(item.status)}`}>
                      {item.status}
                    </span>
                    <span className="text-[11px] font-bold text-[#142D50]">{item.confidence_score}%</span>
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-[#142D50] line-clamp-2">{item.scheme_name}</p>
                  <p className="mt-1 text-[10px] text-[#64748B]">{new Date(item.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
