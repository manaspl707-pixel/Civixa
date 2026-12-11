import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { ApplicationRecord, Scheme } from '../types';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

const STATUS_OPTIONS = [
  'Not Started',
  'Preparation',
  'Ready to Apply',
  'Submitted by User',
  'Under Review',
  'Approved',
  'Rejected',
  'Completed',
];

export function TrackerPage() {
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);

  const [newSchemeId, setNewSchemeId] = useState('scheme-pm-yasasvi');
  const [newRef, setNewRef] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [taskInputs, setTaskInputs] = useState<Record<string, string>>({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [appsRes, schRes] = await Promise.all([
        apiFetch<{ applications: ApplicationRecord[] }>('/api/applications'),
        apiFetch<{ schemes: Scheme[] }>('/api/schemes'),
      ]);
      setApplications(appsRes.applications);
      setSchemes(schRes.schemes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const createApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    const scheme = schemes.find((s) => s.id === newSchemeId);
    await apiFetch('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        scheme_id: newSchemeId,
        scheme_name: scheme?.name || 'Government Scheme Application',
        reference_number: newRef,
        target_deadline: newDeadline || null,
        notes: newNotes,
        status: 'Preparation',
      }),
    });
    setNewRef('');
    setNewDeadline('');
    setNewNotes('');
    await loadAll();
  };

  const updateApplication = async (id: string, patch: Record<string, unknown>) => {
    await apiFetch(`/api/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await loadAll();
  };

  const deleteApplication = async (id: string) => {
    await apiFetch(`/api/applications/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const addTask = async (appId: string) => {
    const title = (taskInputs[appId] || '').trim();
    if (!title) return;
    await apiFetch(`/api/applications/${appId}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    setTaskInputs((prev) => ({ ...prev, [appId]: '' }));
    await loadAll();
  };

  const toggleTask = async (taskId: string, current: string) => {
    await apiFetch(`/api/applications/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: current === 'completed' ? 'pending' : 'completed' }),
    });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#142D50]">Application Tracker</h1>
        <p className="text-xs sm:text-sm text-[#64748B]">
          Create and manage application records, reference numbers, deadlines, notes, and pending tasks.
        </p>
      </div>

      <DisclaimerBanner
        variant="demo"
        text="Statuses below are User-Reported Records stored in your CIVIXA AI database. They are NOT synced automatically with live government portals."
      />

      {/* Create Application Form */}
      <form onSubmit={createApplication} className="card-surface p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#142D50]">Add New Application Record</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select value={newSchemeId} onChange={(e) => setNewSchemeId(e.target.value)} className="input-field !text-xs">
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newRef}
            onChange={(e) => setNewRef(e.target.value)}
            placeholder="Reference No. (optional)"
            className="input-field !text-xs"
          />
          <input
            type="date"
            value={newDeadline}
            onChange={(e) => setNewDeadline(e.target.value)}
            className="input-field !text-xs"
          />
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Notes / Portal details"
            className="input-field !text-xs"
          />
        </div>
        <button type="submit" className="btn-primary !text-xs">
          <Plus className="h-4 w-4" /> Create Application Record
        </button>
      </form>

      {/* Applications List */}
      {loading ? (
        <div className="card-surface p-8 h-48 animate-pulse" />
      ) : applications.length === 0 ? (
        <div className="card-surface p-8 text-center text-xs text-[#64748B]">
          No application records yet. Add one above to start tracking.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="card-surface p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#64748B]">
                      User-Reported Status
                    </span>
                    {app.reference_number && (
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                        Ref: {app.reference_number}
                      </span>
                    )}
                    {app.target_deadline && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                        <Calendar className="h-3 w-3 text-[#F59E0B]" /> Deadline: {app.target_deadline}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-[#142D50]">{app.scheme_name}</h3>
                  {app.notes && <p className="mt-1 text-xs text-[#475569]">{app.notes}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={app.status}
                    onChange={(e) => void updateApplication(app.id, { status: e.target.value })}
                    className="input-field !w-auto !py-1.5 !text-xs font-semibold"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void deleteApplication(app.id)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete Application"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Tasks inside Application */}
              <div className="rounded-xl bg-slate-50/80 border border-slate-200/70 p-4 space-y-2.5">
                <p className="text-xs font-bold text-[#142D50]">Application Checklist & Pending Documents</p>
                {(app.tasks || []).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => void toggleTask(task.id, task.status)}
                    className="w-full flex items-center gap-2.5 text-left text-xs py-1"
                  >
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <span className={task.status === 'completed' ? 'line-through text-slate-400' : 'text-[#172B4D] font-medium'}>
                      {task.title}
                    </span>
                  </button>
                ))}

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={taskInputs[app.id] || ''}
                    onChange={(e) => setTaskInputs((prev) => ({ ...prev, [app.id]: e.target.value }))}
                    placeholder="Add a task or pending document..."
                    className="input-field !py-1.5 !text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void addTask(app.id)}
                    className="btn-secondary !py-1.5 !px-3 !text-xs shrink-0"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
