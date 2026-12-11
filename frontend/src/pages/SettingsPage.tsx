import React, { useState } from 'react';
import { CheckCircle2, LogOut, Save, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export function SettingsPage() {
  const { user, profile, preferences, lang, setLang, refreshUser, logout } = useAuth();
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    age: profile?.age ? String(profile.age) : '',
    gender: profile?.gender || 'Male',
    state: profile?.state || 'Maharashtra',
    district: profile?.district || '',
    occupation: profile?.occupation || 'Student',
    education_level: profile?.education_level || 'Undergraduate',
    annual_income: profile?.annual_income ? String(profile.annual_income) : '',
    category: profile?.category || 'General',
    consent_memory: profile?.consent_memory ?? true,
  });

  const [prefs, setPrefs] = useState({
    email_alerts: preferences?.email_alerts ?? true,
    deadline_reminders: preferences?.deadline_reminders ?? true,
    ai_memory_enabled: preferences?.ai_memory_enabled ?? true,
    voice_auto_speak: preferences?.voice_auto_speak ?? true,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          age: form.age ? Number(form.age) : null,
          annual_income: form.annual_income ? Number(form.annual_income) : null,
          language: lang,
        }),
      });
      await apiFetch('/api/auth/preferences', {
        method: 'PUT',
        body: JSON.stringify({ ...prefs, language: lang }),
      });
      await refreshUser();
      setSavedMsg('Profile & privacy settings saved successfully.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#142D50]">Profile & Settings</h1>
        <p className="text-xs sm:text-sm text-[#64748B]">
          Manage your citizen profile, language preference, notifications, and privacy consent controls.
        </p>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4" /> {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="card-surface p-6 space-y-4">
          <h2 className="text-base font-bold text-[#142D50]">Personal & Socio-Economic Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#142D50] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142D50] mb-1">Age</label>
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
              <label className="block text-xs font-semibold text-[#142D50] mb-1">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="input-field"
              />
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
            <div>
              <label className="block text-xs font-semibold text-[#142D50] mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                <option value="General">General</option>
                <option value="OBC">OBC</option>
                <option value="EBC">EBC</option>
                <option value="DNT">DNT</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142D50] mb-1">Occupation</label>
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
            <div>
              <label className="block text-xs font-semibold text-[#142D50] mb-1">Annual Income (₹)</label>
              <input
                type="number"
                value={form.annual_income}
                onChange={(e) => setForm({ ...form, annual_income: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div className="card-surface p-6 space-y-4">
          <h2 className="text-base font-bold text-[#142D50] flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#2563EB]" /> Language, Notifications & Privacy Controls
          </h2>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-[#142D50]">Preferred Language:</span>
            <button
              type="button"
              onClick={() => void setLang('en')}
              className={`rounded-lg px-3 py-1.5 font-semibold border ${
                lang === 'en' ? 'bg-[#142D50] text-white border-[#142D50]' : 'bg-white border-slate-200'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => void setLang('hi')}
              className={`rounded-lg px-3 py-1.5 font-semibold border ${
                lang === 'hi' ? 'bg-[#142D50] text-white border-[#142D50]' : 'bg-white border-slate-200'
              }`}
            >
              हिंदी (Hindi)
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.consent_memory}
                onChange={(e) => setForm({ ...form, consent_memory: e.target.checked })}
                className="rounded border-slate-300 text-[#2563EB]"
              />
              <span>Store my basic profile & documents in Citizen Digital Memory for form reuse</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.deadline_reminders}
                onChange={(e) => setPrefs({ ...prefs, deadline_reminders: e.target.checked })}
                className="rounded border-slate-300 text-[#2563EB]"
              />
              <span>Enable document expiry & deadline alerts on Dashboard</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.voice_auto_speak}
                onChange={(e) => setPrefs({ ...prefs, voice_auto_speak: e.target.checked })}
                className="rounded border-slate-300 text-[#2563EB]"
              />
              <span>Auto-read CIVI Voice Assistant responses aloud</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save All Settings'}
          </button>
          <button type="button" onClick={logout} className="btn-secondary text-red-600 hover:bg-red-50">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </form>
    </div>
  );
}
