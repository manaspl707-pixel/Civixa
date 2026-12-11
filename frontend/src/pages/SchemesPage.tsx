import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  ClipboardCheck,
  ExternalLink,
  Filter,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import type { Scheme } from '../types';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

const CATEGORIES = [
  'All',
  'Education',
  'Agriculture',
  'Employment',
  'Healthcare',
  'Housing',
  'Financial Assistance',
  'Women Empowerment',
  'Business and Entrepreneurship',
];

export function SchemesPage() {
  const { lang, profile } = useAuth();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [occupation, setOccupation] = useState('All');
  const [maxIncome, setMaxIncome] = useState('');
  const [age, setAge] = useState('');
  const [sort, setSort] = useState('popular');

  const fetchSchemes = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category !== 'All') params.set('category', category);
      if (occupation !== 'All') params.set('occupation', occupation);
      if (maxIncome) params.set('maxIncome', maxIncome);
      if (age) params.set('age', age);
      params.set('sort', sort);

      const [res, savedRes] = await Promise.all([
        apiFetch<{ schemes: Scheme[] }>(`/api/schemes?${params.toString()}`),
        apiFetch<{ saved: Array<{ id: string }> }>('/api/schemes/saved/list'),
      ]);
      setSchemes(res.schemes);
      setSavedIds(new Set(savedRes.saved.map((s) => s.id)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchSchemes();
  }, [category, occupation, sort]);

  const applyMyProfileFilters = () => {
    if (profile?.occupation) setOccupation(profile.occupation);
    if (profile?.annual_income) setMaxIncome(String(profile.annual_income));
    if (profile?.age) setAge(String(profile.age));
    setTimeout(() => void fetchSchemes(), 0);
  };

  const toggleSave = async (schemeId: string) => {
    if (savedIds.has(schemeId)) {
      await apiFetch(`/api/schemes/${schemeId}/save`, { method: 'DELETE' });
      const next = new Set(savedIds);
      next.delete(schemeId);
      setSavedIds(next);
    } else {
      await apiFetch(`/api/schemes/${schemeId}/save`, { method: 'POST', body: JSON.stringify({}) });
      const next = new Set(savedIds);
      next.add(schemeId);
      setSavedIds(next);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142D50]">
            {lang === 'hi' ? 'सरकारी योजनाएं खोजें' : 'Explore Government Schemes'}
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Verified Central & State schemes with official portal references and document checklists.
          </p>
        </div>
        <button type="button" onClick={applyMyProfileFilters} className="btn-secondary">
          <Filter className="h-4 w-4 text-[#2563EB]" />
          Match My Citizen Profile
        </button>
      </div>

      <DisclaimerBanner
        variant="official"
        text="CIVIXA AI displays verified scheme summaries with links to official portals (NSP, PM-KISAN, NHA, PMAY-U, JanSamarth). Always verify final cycle deadlines on the official portal."
      />

      {/* Search & Filters */}
      <div className="card-surface p-4 sm:p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchSchemes();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search scholarships, PM-KISAN, housing, health, loans..."
              className="input-field !pl-10"
            />
          </div>
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Occupation</label>
            <select value={occupation} onChange={(e) => setOccupation(e.target.value)} className="input-field !py-2 !text-xs">
              <option value="All">All Occupations</option>
              <option value="Student">Student</option>
              <option value="Farmer">Farmer</option>
              <option value="Working Professional">Working Professional</option>
              <option value="Self-Employed">Self-Employed</option>
              <option value="Business Owner">Business Owner</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">My Annual Income (₹)</label>
            <input
              type="number"
              value={maxIncome}
              onChange={(e) => setMaxIncome(e.target.value)}
              placeholder="e.g. 250000"
              className="input-field !py-2 !text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">My Age</label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g. 20"
              className="input-field !py-2 !text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Sort By</label>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field !py-2 !text-xs">
              <option value="popular">Most Popular</option>
              <option value="name">Name (A–Z)</option>
              <option value="verified">Recently Verified</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                category === cat
                  ? 'bg-[#142D50] text-white'
                  : 'bg-slate-100 text-[#475569] hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Scheme Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : schemes.length === 0 ? (
        <div className="card-surface p-8 text-center">
          <p className="text-sm font-semibold text-[#142D50]">No schemes match your current filters.</p>
          <button
            type="button"
            onClick={() => {
              setQ('');
              setCategory('All');
              setOccupation('All');
              setMaxIncome('');
              setAge('');
              setTimeout(() => void fetchSchemes(), 0);
            }}
            className="mt-3 btn-secondary"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {schemes.map((s) => {
            const isSaved = savedIds.has(s.id);
            return (
              <div key={s.id} className="card-surface p-6 flex flex-col justify-between hover:shadow-elevated transition-shadow">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563EB]">
                      {s.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleSave(s.id)}
                      className={`rounded-lg p-1.5 transition-colors ${
                        isSaved ? 'bg-amber-50 text-[#F59E0B]' : 'text-slate-400 hover:bg-slate-100'
                      }`}
                      title={isSaved ? 'Remove from Saved' : 'Save Scheme'}
                    >
                      {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    </button>
                  </div>

                  <h3 className="mt-3 text-base font-extrabold text-[#142D50]">
                    {lang === 'hi' ? s.name_hi : s.name}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">{s.ministry}</p>

                  <p className="mt-2.5 text-xs text-[#475569] leading-relaxed">
                    {lang === 'hi' ? s.summary_hi : s.summary}
                  </p>

                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                    <p className="font-semibold text-[#142D50]">Key Benefit:</p>
                    <p className="text-[#475569]">{s.benefits[0]}</p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                    <span className="inline-flex items-center gap-1 text-[#16A34A] font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5" /> {s.source_name}
                    </span>
                    <span>• {s.required_documents.length} Docs Required</span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link to={`/eligibility?schemeId=${s.id}`} className="btn-primary !py-1.5 !px-3 !text-xs">
                      <ClipboardCheck className="h-3.5 w-3.5" /> Check Eligibility
                    </Link>
                    <Link to={`/schemes/${s.id}`} className="btn-secondary !py-1.5 !px-3 !text-xs">
                      Full Details
                    </Link>
                  </div>
                  <a
                    href={s.official_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] hover:text-[#142D50]"
                  >
                    Official Portal <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
