import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import type { SchemeRuleSet } from '../data/verifiedSchemes.js';
import { sanitizeText } from '../utils/crypto.js';

export const applicationsRouter = Router();

const JOURNEY_STAGE_PROGRESS: Record<string, number> = {
  GOAL_SELECTED: 12,
  ELIGIBILITY_CHECKED: 25,
  DOCUMENTS_PREPARED: 42,
  READINESS_CHECKED: 58,
  APPLICATION_PREPARED: 72,
  APPLICATION_SUBMITTED: 84,
  STATUS_TRACKED: 92,
  JOURNEY_COMPLETED: 100,
};

applicationsRouter.get('/', requireAuth, (req, res) => {
  const apps = db
    .prepare('SELECT * FROM application_records WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user!.id) as Array<Record<string, unknown>>;

  const tasks = db
    .prepare('SELECT * FROM application_tasks WHERE user_id = ? ORDER BY created_at ASC')
    .all(req.user!.id) as Array<Record<string, unknown>>;

  res.json({
    applications: apps.map((a) => ({
      ...a,
      is_official_sync: Boolean(a.is_official_sync),
      tasks: tasks.filter((t) => t.application_id === a.id),
    })),
    standaloneTasks: tasks.filter((t) => !t.application_id),
  });
});

applicationsRouter.post('/', requireAuth, (req, res) => {
  const body = req.body || {};
  const schemeId = typeof body.scheme_id === 'string' && body.scheme_id ? body.scheme_id : null;
  let schemeName = sanitizeText(body.scheme_name || '', 180);

  if (schemeId && !schemeName) {
    const scheme = db.prepare('SELECT name FROM government_schemes WHERE id = ?').get(schemeId) as
      | { name: string }
      | undefined;
    if (scheme) schemeName = scheme.name;
  }

  if (!schemeName) {
    res.status(400).json({ error: 'Please specify a scheme name.' });
    return;
  }

  const stage =
    typeof body.journey_stage === 'string' && JOURNEY_STAGE_PROGRESS[body.journey_stage]
      ? body.journey_stage
      : 'GOAL_SELECTED';

  const progress =
    typeof body.progress_percent === 'number'
      ? Math.max(0, Math.min(100, body.progress_percent))
      : JOURNEY_STAGE_PROGRESS[stage];

  const appId = `app-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO application_records (
      id, user_id, scheme_id, scheme_name, reference_number, status, is_official_sync,
      journey_stage, progress_percent, notes, target_deadline, submitted_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    appId,
    req.user!.id,
    schemeId,
    schemeName,
    sanitizeText(body.reference_number || '', 80) || null,
    sanitizeText(body.status || 'Preparation', 40),
    stage,
    progress,
    sanitizeText(body.notes || '', 800) || null,
    typeof body.target_deadline === 'string' && body.target_deadline ? body.target_deadline : null,
    body.status === 'Submitted by User' ? now.slice(0, 10) : null,
    now,
    now
  );

  const created = db.prepare('SELECT * FROM application_records WHERE id = ?').get(appId) as Record<string, unknown>;
  res.status(201).json({ application: { ...created, is_official_sync: false, tasks: [] } });
});

applicationsRouter.patch('/:id', requireAuth, (req, res) => {
  const appId = String(req.params.id);
  const existing = db
    .prepare('SELECT * FROM application_records WHERE id = ? AND user_id = ?')
    .get(appId, req.user!.id) as Record<string, string | number | null> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Application record not found.' });
    return;
  }

  const body = req.body || {};
  const nextStage =
    typeof body.journey_stage === 'string' && JOURNEY_STAGE_PROGRESS[body.journey_stage]
      ? body.journey_stage
      : String(existing.journey_stage);

  const nextProgress =
    typeof body.progress_percent === 'number'
      ? Math.max(0, Math.min(100, body.progress_percent))
      : body.journey_stage
      ? JOURNEY_STAGE_PROGRESS[nextStage]
      : Number(existing.progress_percent);

  const nextStatus = body.status !== undefined ? sanitizeText(body.status, 40) : String(existing.status);
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE application_records SET
      reference_number = ?, status = ?, journey_stage = ?, progress_percent = ?,
      notes = ?, target_deadline = ?, submitted_at = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    body.reference_number !== undefined ? sanitizeText(body.reference_number, 80) || null : existing.reference_number,
    nextStatus,
    nextStage,
    nextProgress,
    body.notes !== undefined ? sanitizeText(body.notes, 800) || null : existing.notes,
    body.target_deadline !== undefined ? (typeof body.target_deadline === 'string' ? body.target_deadline : null) : existing.target_deadline,
    nextStatus === 'Submitted by User' && !existing.submitted_at ? now.slice(0, 10) : existing.submitted_at,
    now,
    appId,
    req.user!.id
  );

  const updated = db.prepare('SELECT * FROM application_records WHERE id = ?').get(appId) as Record<
    string,
    string | number | null
  >;
  const tasks = db
    .prepare('SELECT * FROM application_tasks WHERE application_id = ?')
    .all(appId);

  res.json({ application: { ...updated, is_official_sync: Boolean(updated.is_official_sync), tasks } });
});

applicationsRouter.delete('/:id', requireAuth, (req, res) => {
  const appId = String(req.params.id);
  const result = db
    .prepare('DELETE FROM application_records WHERE id = ? AND user_id = ?')
    .run(appId, req.user!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Application record not found.' });
    return;
  }
  res.json({ deleted: true });
});

applicationsRouter.post('/:id/tasks', requireAuth, (req, res) => {
  const appId = String(req.params.id);
  const app = db
    .prepare('SELECT id FROM application_records WHERE id = ? AND user_id = ?')
    .get(appId, req.user!.id);
  if (!app) {
    res.status(404).json({ error: 'Application record not found.' });
    return;
  }
  const title = sanitizeText(req.body?.title || '', 180);
  if (!title) {
    res.status(400).json({ error: 'Task title is required.' });
    return;
  }
  const taskId = `task-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO application_tasks (id, user_id, application_id, title, category, status, due_date, priority, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)`
  ).run(
    taskId,
    req.user!.id,
    appId,
    title,
    sanitizeText(req.body?.category || 'document', 30),
    typeof req.body?.due_date === 'string' && req.body.due_date ? req.body.due_date : null,
    sanitizeText(req.body?.priority || 'medium', 20),
    now
  );
  const task = db.prepare('SELECT * FROM application_tasks WHERE id = ?').get(taskId);
  res.status(201).json({ task });
});

applicationsRouter.patch('/tasks/:taskId', requireAuth, (req, res) => {
  const taskId = String(req.params.taskId);
  const existing = db
    .prepare('SELECT * FROM application_tasks WHERE id = ? AND user_id = ?')
    .get(taskId, req.user!.id) as Record<string, string | number | null> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  const status = req.body?.status === 'completed' ? 'completed' : 'pending';
  db.prepare('UPDATE application_tasks SET status = ? WHERE id = ? AND user_id = ?').run(
    status,
    taskId,
    req.user!.id
  );
  const updated = db.prepare('SELECT * FROM application_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

applicationsRouter.delete('/tasks/:taskId', requireAuth, (req, res) => {
  const taskId = String(req.params.taskId);
  db.prepare('DELETE FROM application_tasks WHERE id = ? AND user_id = ?').run(
    taskId,
    req.user!.id
  );
  res.json({ deleted: true });
});

export const dashboardRouter = Router();

dashboardRouter.get('/summary', requireAuth, (req, res) => {
  const userId = req.user!.id;
  const profile = db
    .prepare('SELECT * FROM citizen_profiles WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;

  const schemes = db.prepare('SELECT * FROM government_schemes ORDER BY popularity_score DESC').all() as Array<
    Record<string, unknown>
  >;

  const recommended = schemes.filter((s) => {
    const rules = JSON.parse(String(s.eligibility_rules_json)) as SchemeRuleSet;
    let score = 0;
    if (profile?.occupation && rules.allowedOccupations) {
      if (rules.allowedOccupations.some((o) => o.toLowerCase() === String(profile.occupation).toLowerCase())) {
        score += 2;
      } else {
        return false;
      }
    }
    if (profile?.annual_income !== null && profile?.annual_income !== undefined && rules.maxIncome) {
      if (Number(profile.annual_income) <= rules.maxIncome) score += 2;
      else return false;
    }
    if (profile?.gender && rules.allowedGenders) {
      if (!rules.allowedGenders.includes(String(profile.gender))) return false;
    }
    return score >= 0;
  });

  const apps = db
    .prepare('SELECT * FROM application_records WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId) as Array<Record<string, unknown>>;

  const docs = db
    .prepare('SELECT id, doc_type, title, status, expiry_date, readability_score, created_at FROM uploaded_documents WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<Record<string, unknown>>;

  const tasks = db
    .prepare('SELECT * FROM application_tasks WHERE user_id = ? ORDER BY created_at ASC')
    .all(userId) as Array<Record<string, unknown>>;

  const latestDoctor = db
    .prepare('SELECT readiness_score, readiness_status, created_at FROM document_analyses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(userId) as Record<string, unknown> | undefined;

  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
    .all(userId) as Array<Record<string, unknown>>;

  const eligibilityCount = (
    db.prepare('SELECT COUNT(*) as c FROM eligibility_results WHERE user_id = ?').get(userId) as { c: number }
  ).c;

  const pendingTasks = tasks.filter((t) => t.status !== 'completed');
  const expiredDocs = docs.filter((d) => d.status === 'expired');

  const aiRecommendations: Array<{ title: string; description: string; actionLabel: string; actionPath: string; priority: string }> = [];
  if (expiredDocs.length > 0) {
    aiRecommendations.push({
      title: `Renew ${expiredDocs[0].title}`,
      description: `Detected expired document (${expiredDocs[0].expiry_date}). Updating this prevents portal rejection.`,
      actionLabel: 'Inspect in Application Doctor',
      actionPath: '/doctor',
      priority: 'high',
    });
  }
  if (apps.length > 0 && latestDoctor && Number(latestDoctor.readiness_score) < 90) {
    aiRecommendations.push({
      title: 'Simulate Your Readiness Improvement',
      description: `Your current readiness is ${latestDoctor.readiness_score}/100. Run the What-If Simulator to preview fixing missing documents.`,
      actionLabel: 'Open Simulator',
      actionPath: '/simulator',
      priority: 'medium',
    });
  }
  if (aiRecommendations.length === 0) {
    aiRecommendations.push({
      title: 'Run an Eligibility Check',
      description: 'Compare your citizen profile against verified Central and State schemes.',
      actionLabel: 'Check Eligibility',
      actionPath: '/eligibility',
      priority: 'medium',
    });
  }

  res.json({
    stats: {
      eligibleSchemes: recommended.length,
      activeApplications: apps.length,
      documentsChecked: docs.length,
      pendingTasks: pendingTasks.length,
      eligibilityChecksRun: eligibilityCount,
      latestReadinessScore: latestDoctor ? Number(latestDoctor.readiness_score) : null,
    },
    applications: apps.map((a) => ({ ...a, is_official_sync: Boolean(a.is_official_sync) })),
    pendingTasks,
    recommendedSchemes: recommended.slice(0, 4).map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      name_hi: s.name_hi,
      category: s.category,
      ministry: s.ministry,
      summary: s.summary,
      summary_hi: s.summary_hi,
      official_url: s.official_url,
      deadline_text: s.deadline_text,
    })),
    recentDocuments: docs.slice(0, 5),
    aiRecommendations,
    notifications: notifications.map((n) => ({ ...n, is_read: Boolean(n.is_read) })),
  });
});

dashboardRouter.patch('/notifications/:id/read', requireAuth, (req, res) => {
  const notifId = String(req.params.id);
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    notifId,
    req.user!.id
  );
  res.json({ ok: true });
});

dashboardRouter.get('/memory', requireAuth, (req, res) => {
  const userId = req.user!.id;
  const profile = db.prepare('SELECT * FROM citizen_profiles WHERE user_id = ?').get(userId);
  const prefs = db.prepare('SELECT * FROM user_preferences WHERE user_id = ?').get(userId);
  const documents = db
    .prepare('SELECT id, doc_type, title, status, issue_date, expiry_date, readability_score, created_at FROM uploaded_documents WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId);
  const savedSchemes = db
    .prepare(
      `SELECT ss.id, ss.notes, ss.created_at, gs.id as scheme_id, gs.name, gs.category, gs.official_url
       FROM saved_schemes ss JOIN government_schemes gs ON gs.id = ss.scheme_id
       WHERE ss.user_id = ? ORDER BY ss.created_at DESC`
    )
    .all(userId);
  const eligibilityHistory = db
    .prepare(
      `SELECT er.id, er.scheme_id, er.status, er.confidence_score, er.created_at, gs.name as scheme_name
       FROM eligibility_results er JOIN government_schemes gs ON gs.id = er.scheme_id
       WHERE er.user_id = ? ORDER BY er.created_at DESC`
    )
    .all(userId);
  const applications = db
    .prepare('SELECT id, scheme_name, status, journey_stage, progress_percent, updated_at FROM application_records WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId);

  res.json({
    profile,
    preferences: prefs,
    documents,
    savedSchemes,
    eligibilityHistory,
    applications,
  });
});
