import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, GraduationCap, Sparkles, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';

function DemoPersonaPanel() {
  const { enterDemo } = useAuth();
  const navigate = useNavigate();
  const [loadingPersona, setLoadingPersona] = useState<string | null>(null);

  const handleDemo = async (persona: 'student' | 'farmer' | 'professional') => {
    setLoadingPersona(persona);
    try {
      await enterDemo(persona);
      navigate('/dashboard');
    } finally {
      setLoadingPersona(null);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#F59E0B]" />
        <span className="text-xs font-bold uppercase tracking-wide text-amber-900">
          Hackathon Judge Demo Mode (No Registration Required)
        </span>
      </div>
      <p className="text-xs text-amber-900/80">
        Explore pre-populated citizen profiles, sample documents, Application Doctor checks, and the What-If Simulator immediately:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          disabled={loadingPersona !== null}
          onClick={() => void handleDemo('student')}
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#142D50] hover:bg-amber-100/60 transition-colors"
        >
          <GraduationCap className="h-4 w-4 text-[#2563EB] shrink-0" />
          <div>
            <div>Student Journey</div>
            <div className="text-[10px] font-normal text-[#64748B]">Aarav • Scholarship</div>
          </div>
        </button>

        <button
          type="button"
          disabled={loadingPersona !== null}
          onClick={() => void handleDemo('farmer')}
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#142D50] hover:bg-amber-100/60 transition-colors"
        >
          <Sprout className="h-4 w-4 text-[#16A34A] shrink-0" />
          <div>
            <div>Farmer Persona</div>
            <div className="text-[10px] font-normal text-[#64748B]">Ramesh • PM-KISAN</div>
          </div>
        </button>

        <button
          type="button"
          disabled={loadingPersona !== null}
          onClick={() => void handleDemo('professional')}
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#142D50] hover:bg-amber-100/60 transition-colors"
        >
          <Briefcase className="h-4 w-4 text-[#F59E0B] shrink-0" />
          <div>
            <div>Professional</div>
            <div className="text-[10px] font-normal text-[#64748B]">Priya • PMAY-U</div>
          </div>
        </button>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="w-full max-w-md card-surface p-6 sm:p-8">
        <div className="flex justify-center mb-6">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>

        <h1 className="text-xl font-extrabold text-[#142D50] text-center">Sign in to CIVIXA AI</h1>
        <p className="mt-1 text-xs text-[#64748B] text-center">
          Access your Document Vault, Digital Journey, and AI Assistant.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#142D50] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="citizen@example.com"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142D50] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <DemoPersonaPanel />

        <p className="mt-5 text-center text-xs text-[#64748B]">
          New to CIVIXA AI?{' '}
          <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
            Create Citizen Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [occupation, setOccupation] = useState('Student');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        full_name: fullName,
        email,
        password,
        state,
        occupation,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="w-full max-w-md card-surface p-6 sm:p-8">
        <div className="flex justify-center mb-6">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>

        <h1 className="text-xl font-extrabold text-[#142D50] text-center">Create Your Citizen Account</h1>
        <p className="mt-1 text-xs text-[#64748B] text-center">
          Start your guided government-service journey in under a minute.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#142D50] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Ananya Verma"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142D50] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ananya@example.com"
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#142D50] mb-1">State</label>
              <select value={state} onChange={(e) => setState(e.target.value)} className="input-field">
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
              <label className="block text-xs font-semibold text-[#142D50] mb-1">Occupation</label>
              <select value={occupation} onChange={(e) => setOccupation(e.target.value)} className="input-field">
                {['Student', 'Farmer', 'Working Professional', 'Self-Employed', 'Business Owner', 'Unemployed'].map(
                  (occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142D50] mb-1">Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a secure password"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Creating account...' : 'Create Account'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <DemoPersonaPanel />

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
