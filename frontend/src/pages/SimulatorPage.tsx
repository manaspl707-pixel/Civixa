import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Play, Sparkles } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiFetch } from '../lib/api';
import type { Scheme, SimulationOutput } from '../types';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ScoreGauge } from '../components/ScoreGauge';

const PRESET_SCENARIOS = [
  { id: 'current', title: 'Scenario A: Apply with current documents', desc: 'Test what happens if you submit right now without changes.' },
  { id: 'renew_expired', title: 'Scenario B: Update expired certificate first', desc: 'Simulate renewing your expired Income/Residence certificate.' },
  { id: 'upload_missing', title: 'Scenario C: Upload missing document(s)', desc: 'Simulate adding missing mandatory certificates (e.g., Caste Cert).' },
  { id: 'fix_all', title: 'Optimal Path: Fix all blockers', desc: 'Renew expired certificates and upload all missing documents.' },
];

export function SimulatorPage() {
  const [searchParams] = useSearchParams();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [schemeId, setSchemeId] = useState(searchParams.get('schemeId') || 'scheme-pm-yasasvi');
  const [scenarioId, setScenarioId] = useState<'current' | 'renew_expired' | 'upload_missing' | 'fix_all' | 'custom'>('current');
  const [assumeRenew, setAssumeRenew] = useState(true);
  const [assumeUpload, setAssumeUpload] = useState(false);
  const [hypotheticalIncome, setHypotheticalIncome] = useState('');
  const [result, setResult] = useState<SimulationOutput | null>(null);
  const [running, setRunning] = useState(false);

  const runSimulation = async (
    targetScheme = schemeId,
    targetScenario = scenarioId,
    customRenew = assumeRenew,
    customUpload = assumeUpload
  ) => {
    setRunning(true);
    try {
      const res = await apiFetch<SimulationOutput>('/api/simulator/run', {
        method: 'POST',
        body: JSON.stringify({
          schemeId: targetScheme,
          scenarioId: targetScenario,
          assumeRenewExpired: customRenew,
          assumeUploadMissing: customUpload,
          assumeFixInconsistencies: targetScenario === 'fix_all',
          hypotheticalIncome: hypotheticalIncome ? Number(hypotheticalIncome) : undefined,
        }),
      });
      setResult(res);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    apiFetch<{ schemes: Scheme[] }>('/api/schemes').then((res) => {
      setSchemes(res.schemes);
      void runSimulation(schemeId, 'current');
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-amber-900 mb-2">
          <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" /> Standout Innovation Engine
        </div>
        <h1 className="text-2xl font-extrabold text-[#142D50]">What-If Application Simulator</h1>
        <p className="text-xs sm:text-sm text-[#64748B]">
          Simulate possible application outcomes before submitting—compare current readiness vs fixing expired or missing documents.
        </p>
      </div>

      <DisclaimerBanner
        variant="demo"
        text="IMPORTANT: Simulated results are rule-based readiness estimates. Never treat simulated scores as guaranteed government decisions."
      />

      {/* Controls */}
      <div className="card-surface p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#142D50] mb-1">Select Government Scheme</label>
            <select
              value={schemeId}
              onChange={(e) => {
                setSchemeId(e.target.value);
                void runSimulation(e.target.value, scenarioId);
              }}
              className="input-field"
            >
              {schemes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142D50] mb-1">Hypothetical Annual Income (₹)</label>
            <input
              type="number"
              value={hypotheticalIncome}
              onChange={(e) => setHypotheticalIncome(e.target.value)}
              placeholder="Optional override (e.g. 260000)"
              className="input-field"
            />
          </div>
        </div>

        {/* Scenario Cards */}
        <div>
          <p className="text-xs font-bold text-[#142D50] mb-2.5">Choose a What-If Scenario</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PRESET_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  const id = sc.id as typeof scenarioId;
                  setScenarioId(id);
                  void runSimulation(schemeId, id);
                }}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  scenarioId === sc.id
                    ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-[#2563EB]/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-[#142D50]">{sc.title}</p>
                <p className="mt-1 text-[11px] text-[#64748B]">{sc.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Scenario Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-[#142D50] cursor-pointer">
              <input
                type="checkbox"
                checked={assumeRenew}
                onChange={(e) => setAssumeRenew(e.target.checked)}
                className="rounded border-slate-300 text-[#2563EB]"
              />
              Assume expired certificates renewed
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-[#142D50] cursor-pointer">
              <input
                type="checkbox"
                checked={assumeUpload}
                onChange={(e) => setAssumeUpload(e.target.checked)}
                className="rounded border-slate-300 text-[#2563EB]"
              />
              Assume missing documents uploaded
            </label>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={() => {
              setScenarioId('custom');
              void runSimulation(schemeId, 'custom', assumeRenew, assumeUpload);
            }}
            className="btn-primary"
          >
            <Play className="h-4 w-4" />
            {running ? 'Simulating...' : 'Run Custom Simulation'}
          </button>
        </div>
      </div>

      {/* Simulation Output */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Before vs After Gauges */}
          <div className="lg:col-span-5 card-surface p-6 space-y-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                Active Simulation
              </span>
              <h2 className="text-base font-extrabold text-[#142D50] mt-0.5">{result.scenario_label}</h2>
            </div>

            <div className="flex items-center justify-around py-2">
              <ScoreGauge score={result.current_score} label="Current Readiness" size={120} />
              <div className="flex flex-col items-center">
                <ArrowUpRight className={`h-6 w-6 ${result.score_delta > 0 ? 'text-[#16A34A]' : 'text-[#64748B]'}`} />
                <span className={`text-xs font-extrabold ${result.score_delta > 0 ? 'text-[#16A34A]' : 'text-[#64748B]'}`}>
                  {result.score_delta >= 0 ? `+${result.score_delta}` : result.score_delta} pts
                </span>
              </div>
              <ScoreGauge score={result.projected_score} label="Simulated Outcome" size={120} />
            </div>

            <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 p-4 text-xs text-[#142D50] leading-relaxed">
              <strong>AI Plain-Language Explanation:</strong> {result.ai_explanation}
            </div>
          </div>

          {/* Scenario Comparison Chart & Blockers */}
          <div className="lg:col-span-7 space-y-6">
            <div className="card-surface p-6">
              <h2 className="text-sm font-bold text-[#142D50] mb-4">Scenario Readiness Comparison</h2>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.comparison_scenarios}>
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} interval={0} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="projected_score" radius={[8, 8, 0, 0]}>
                      {result.comparison_scenarios.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={
                            entry.projected_score >= 90
                              ? '#16A34A'
                              : entry.projected_score >= 75
                              ? '#2563EB'
                              : '#F59E0B'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="card-surface p-5 space-y-2.5">
                <h3 className="text-xs font-bold text-[#142D50] flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-[#F59E0B]" /> Potential Blockers in This Scenario
                </h3>
                {result.blocking_items.length === 0 ? (
                  <p className="text-xs text-[#16A34A] flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> Zero document blockers remaining!
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-[#475569]">
                    {result.blocking_items.map((b, i) => (
                      <li key={i}>• {b}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="card-surface p-5 space-y-2.5">
                <h3 className="text-xs font-bold text-[#142D50] flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-[#2563EB]" /> Recommended Actions
                </h3>
                <ul className="space-y-1.5 text-xs text-[#475569]">
                  {result.recommendations.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
