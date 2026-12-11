import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  FileSearch,
  Landmark,
  ListTodo,
  Search,
  Sparkles,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { tr } from '../i18n/translations';
import type { ApplicationRecord, ApplicationTask, NotificationItem, UploadedDocument } from '../types';

interface DashboardData {
  stats: {
    eligibleSchemes: number;
    activeApplications: number;
    documentsChecked: number;
    pendingTasks: number;
    eligibilityChecksRun: number;
    latestReadinessScore: number | null;
  };
  applications: ApplicationRecord[];
  pendingTasks: ApplicationTask[];
  recommendedSchemes: Array<{
    id: string;
    slug: string;
    name: string;
    name_hi: string;
    category: string;
    ministry: string;
    summary: string;
    summary_hi: string;
    official_url: string;
    deadline_text: string;
  }>;
  recentDocuments: UploadedDocument[];
  aiRecommendations: Array<{
    title: string;
    description: string;
    actionLabel: string;
    actionPath: string;
    priority: string;
  }>;
  notifications: NotificationItem[];
}

export function DashboardPage() {
  const { user, lang } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await apiFetch<DashboardData>('/api/dashboard/summary');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, [user?.id]);

  const toggleTask = async (task: ApplicationTask) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    await apiFetch(`/api/applications/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadDashboard();
  };

  const markRead = async (id: string) => {
    await apiFetch(`/api/dashboard/notifications/${id}/read`, { method: 'PATCH' });
    await loadDashboard();
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-white border border-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card-surface p-6 text-sm text-red-600">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  const primaryApp = data.applications[0];
  const chartData = [
    { name: 'Eligibility', score: data.stats.eligibilityChecksRun > 0 ? 92 : 40 },
    { name: 'Readiness', score: data.stats.latestReadinessScore ?? 55 },
    { name: 'Journey', score: primaryApp?.progress_percent ?? 20 },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-surface p-6 bg-gradient-to-r from-[#142D50] to-[#1D4073] text-white border-0"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {lang === 'hi' ? `नमस्ते, ${user?.full_name}!` : `Namaste, ${user?.full_name}!`}
            </h1>
            <p className="mt-1 text-sm text-slate-200">{tr('welcomeSub', lang)}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={() => navigate('/doctor')} className="btn-primary !bg-[#F59E0B] !text-[#142D50] hover:!bg-amber-400">
              <FileSearch className="h-4 w-4" />
              {tr('verifyDocs', lang)}
            </button>
            <button type="button" onClick={() => navigate('/simulator')} className="btn-secondary !bg-white/10 !border-white/20 !text-white hover:!bg-white/20">
              <Activity className="h-4 w-4" />
              {tr('simulateApp', lang)}
            </button>
          </div>
        </div>
      </motion.div>

      {/* 4 Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: tr('eligibleSchemes', lang),
            value: data.stats.eligibleSchemes,
            sub: 'Matched to your profile',
            icon: Landmark,
            color: 'text-[#2563EB] bg-blue-50',
            to: '/schemes',
          },
          {
            label: tr('activeApplications', lang),
            value: data.stats.activeApplications,
            sub: 'Tracked journeys',
            icon: ClipboardCheck,
            color: 'text-[#16A34A] bg-emerald-50',
            to: '/tracker',
          },
          {
            label: tr('documentsChecked', lang),
            value: data.stats.documentsChecked,
            sub:
              data.stats.latestReadinessScore !== null
                ? `Readiness: ${data.stats.latestReadinessScore}/100`
                : 'Run Application Doctor',
            icon: FileCheck2,
            color: 'text-[#142D50] bg-slate-100',
            to: '/vault',
          },
          {
            label: tr('pendingTasks', lang),
            value: data.stats.pendingTasks,
            sub: 'Action items remaining',
            icon: ListTodo,
            color: 'text-[#F59E0B] bg-amber-50',
            to: '/journey',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} to={stat.to} className="card-surface p-5 hover:shadow-elevated transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#64748B]">{stat.label}</p>
                  <p className="mt-1.5 text-3xl font-extrabold text-[#142D50]">{stat.value}</p>
                  <p className="mt-1 text-[11px] font-medium text-[#64748B]">{stat.sub}</p>
                </div>
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${stat.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="card-surface p-5">
        <h2 className="text-sm font-bold text-[#142D50] mb-3">{tr('quickActions', lang)}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {[
            { label: tr('findSchemes', lang), icon: Search, to: '/schemes' },
            { label: tr('checkEligibility', lang), icon: ClipboardCheck, to: '/eligibility' },
            { label: tr('verifyDocs', lang), icon: FileSearch, to: '/doctor' },
            { label: tr('simulateApp', lang), icon: Activity, to: '/simulator' },
            { label: tr('askCivi', lang), icon: Bot, to: '/assistant' },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.to}
                type="button"
                onClick={() => navigate(qa.to)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-left text-xs font-semibold text-[#142D50] hover:border-[#2563EB]/40 hover:bg-blue-50/60 transition-all"
              >
                <Icon className="h-4 w-4 text-[#2563EB] shrink-0" />
                <span className="leading-snug">{qa.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Your Government Journey */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#142D50]">{tr('yourGovJourney', lang)}</h2>
                <p className="text-xs text-[#64748B]">
                  {primaryApp ? primaryApp.scheme_name : 'Start a scheme journey from Explore Schemes'}
                </p>
              </div>
              <Link to="/journey" className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1 hover:underline">
                Open Digital Twin <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {primaryApp ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[#2563EB]">
                    Stage: {primaryApp.journey_stage.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[#142D50]">{primaryApp.progress_percent}% Complete</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-all duration-500"
                    style={{ width: `${primaryApp.progress_percent}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                  <span>Status: <strong className="text-[#142D50]">{primaryApp.status}</strong></span>
                  {primaryApp.target_deadline && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#F59E0B]" /> Target: {primaryApp.target_deadline}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-4 text-xs text-[#64748B]">
                No active journey yet. Pick a scheme to initialize your 8-stage Digital Government Journey.
              </div>
            )}
          </div>

          {/* Recommended Schemes */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#142D50]">{tr('recommendedForYou', lang)}</h2>
              <Link to="/schemes" className="text-xs font-semibold text-[#2563EB] hover:underline">
                View All Schemes
              </Link>
            </div>
            <div className="space-y-3">
              {data.recommendedSchemes.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200/80 p-4 hover:border-[#2563EB]/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                        {s.category}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-[#142D50]">
                        {lang === 'hi' ? s.name_hi : s.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#64748B] line-clamp-2">
                        {lang === 'hi' ? s.summary_hi : s.summary}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                    <Link to={`/eligibility?schemeId=${s.id}`} className="font-semibold text-[#2563EB] hover:underline">
                      Check Eligibility
                    </Link>
                    <Link to={`/schemes/${s.id}`} className="font-semibold text-[#142D50] hover:underline">
                      Details
                    </Link>
                    <a
                      href={s.official_url}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto inline-flex items-center gap-1 text-[#64748B] hover:text-[#142D50]"
                    >
                      Official Site <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Recommendations */}
          <div className="card-surface p-6">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-[#F59E0B]" />
              <h2 className="text-base font-bold text-[#142D50]">{tr('aiRecommendations', lang)}</h2>
            </div>
            <div className="space-y-3">
              {data.aiRecommendations.map((rec, i) => (
                <div key={i} className="rounded-xl bg-blue-50/70 border border-blue-200/70 p-3.5">
                  <p className="text-xs font-bold text-[#142D50]">{rec.title}</p>
                  <p className="mt-1 text-xs text-[#475569]">{rec.description}</p>
                  <button
                    type="button"
                    onClick={() => navigate(rec.actionPath)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    {rec.actionLabel} <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Application Progress Chart */}
          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-[#142D50] mb-3">Readiness & Progress Overview</h2>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#2563EB" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Upcoming Tasks */}
          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-[#142D50] mb-3">{tr('upcomingTasks', lang)}</h2>
            {data.pendingTasks.length === 0 ? (
              <p className="text-xs text-[#64748B]">All tasks completed! Great job.</p>
            ) : (
              <div className="space-y-2.5">
                {data.pendingTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => void toggleTask(task)}
                    className="w-full flex items-start gap-2.5 rounded-xl border border-slate-200/80 p-3 text-left hover:bg-slate-50 transition-colors"
                  >
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#142D50]">
                        {lang === 'hi' && task.title_hi ? task.title_hi : task.title}
                      </p>
                      {task.due_date && (
                        <p className="mt-0.5 text-[11px] text-[#64748B]">Due: {task.due_date}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Alerts / Activity */}
          {data.notifications.length > 0 && (
            <div className="card-surface p-6">
              <div className="flex items-center gap-2 mb-3">
                <Bell className="h-4 w-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#142D50]">Recent Activity & Alerts</h2>
              </div>
              <div className="space-y-2.5">
                {data.notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      void markRead(n.id);
                      if (n.action_url) navigate(n.action_url);
                    }}
                    className={`cursor-pointer rounded-xl border p-3 text-xs transition-colors ${
                      n.is_read ? 'border-slate-100 bg-slate-50/50 text-[#64748B]' : 'border-amber-200 bg-amber-50/60 text-[#142D50]'
                    }`}
                  >
                    <p className="font-bold">{n.title}</p>
                    <p className="mt-0.5 opacity-90">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
