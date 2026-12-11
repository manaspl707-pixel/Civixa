import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { hashPassword, sanitizeText, signToken, verifyPassword } from '../utils/crypto.js';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
  full_name: z.string().min(2).max(100),
  state: z.string().max(80).optional(),
  occupation: z.string().max(80).optional(),
  language: z.enum(['en', 'hi']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function buildUserBundle(userId: string) {
  const user = db
    .prepare('SELECT id, email, full_name, role, is_demo, demo_persona, created_at FROM users WHERE id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  const profile = db
    .prepare('SELECT * FROM citizen_profiles WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  const preferences = db
    .prepare('SELECT * FROM user_preferences WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  return {
    user: user ? { ...user, is_demo: Boolean(user.is_demo) } : null,
    profile: profile ? { ...profile, consent_memory: Boolean(profile.consent_memory) } : null,
    preferences: preferences
      ? {
          ...preferences,
          email_alerts: Boolean(preferences.email_alerts),
          deadline_reminders: Boolean(preferences.deadline_reminders),
          ai_memory_enabled: Boolean(preferences.ai_memory_enabled),
          share_analytics: Boolean(preferences.share_analytics),
          voice_auto_speak: Boolean(preferences.voice_auto_speak),
        }
      : null,
  };
}

authRouter.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details.', details: parsed.error.flatten() });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const userId = `user-${crypto.randomUUID()}`;
  const fullName = sanitizeText(parsed.data.full_name, 100);
  const lang = parsed.data.language || 'en';

  db.prepare(
    `INSERT INTO users (id, email, password_hash, full_name, role, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'citizen', 0, ?, ?)`
  ).run(userId, email, hashPassword(parsed.data.password), fullName, now, now);

  db.prepare(
    `INSERT INTO citizen_profiles (id, user_id, state, occupation, language, consent_memory, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(
    `prof-${crypto.randomUUID()}`,
    userId,
    sanitizeText(parsed.data.state || '', 80) || null,
    sanitizeText(parsed.data.occupation || '', 80) || null,
    lang,
    now,
    now
  );

  db.prepare(
    `INSERT INTO user_preferences (id, user_id, language, email_alerts, deadline_reminders, ai_memory_enabled, share_analytics, voice_auto_speak, updated_at)
     VALUES (?, ?, ?, 1, 1, 1, 0, 1, ?)`
  ).run(`pref-${crypto.randomUUID()}`, userId, lang, now);

  db.prepare(
    `INSERT INTO notifications (id, user_id, title, message, type, is_read, action_url, created_at)
     VALUES (?, ?, ?, ?, 'info', 0, '/eligibility', ?)`
  ).run(
    `notif-${crypto.randomUUID()}`,
    userId,
    'Welcome to CIVIXA AI',
    'Complete your citizen profile or run the Eligibility Checker to get personalized scheme recommendations.',
    now
  );

  const token = signToken({ sub: userId, email, isDemo: false });
  res.status(201).json({ token, ...buildUserBundle(userId) });
});

authRouter.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const user = db
    .prepare('SELECT id, email, password_hash, is_demo FROM users WHERE email = ?')
    .get(email) as { id: string; email: string; password_hash: string; is_demo: number } | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ sub: user.id, email: user.email, isDemo: Boolean(user.is_demo) });
  res.json({ token, ...buildUserBundle(user.id) });
});

authRouter.post('/demo-login', (req, res) => {
  const persona = typeof req.body?.persona === 'string' ? req.body.persona : 'student';
  const idMap: Record<string, string> = {
    student: 'demo-student',
    farmer: 'demo-farmer',
    professional: 'demo-professional',
  };
  const userId = idMap[persona] || 'demo-student';
  const user = db.prepare('SELECT id, email FROM users WHERE id = ?').get(userId) as
    | { id: string; email: string }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'Demo persona unavailable.' });
    return;
  }

  const token = signToken({ sub: user.id, email: user.email, isDemo: true });
  res.json({ token, ...buildUserBundle(user.id) });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json(buildUserBundle(req.user!.id));
});

const profileUpdateSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  age: z.number().int().min(1).max(120).nullable().optional(),
  gender: z.string().max(30).nullable().optional(),
  state: z.string().max(80).nullable().optional(),
  district: z.string().max(80).nullable().optional(),
  occupation: z.string().max(80).nullable().optional(),
  education_level: z.string().max(80).nullable().optional(),
  annual_income: z.number().int().min(0).max(100000000).nullable().optional(),
  category: z.string().max(40).nullable().optional(),
  marital_status: z.string().max(30).nullable().optional(),
  disability_status: z.string().max(30).nullable().optional(),
  family_size: z.number().int().min(1).max(30).nullable().optional(),
  language: z.enum(['en', 'hi']).optional(),
  consent_memory: z.boolean().optional(),
});

authRouter.put('/profile', requireAuth, (req, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile values.', details: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const now = new Date().toISOString();

  if (data.full_name) {
    db.prepare('UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?').run(
      sanitizeText(data.full_name, 100),
      now,
      req.user!.id
    );
  }

  const current = db
    .prepare('SELECT * FROM citizen_profiles WHERE user_id = ?')
    .get(req.user!.id) as Record<string, string | number | null>;

  db.prepare(
    `UPDATE citizen_profiles SET
      age = ?, gender = ?, state = ?, district = ?, occupation = ?, education_level = ?,
      annual_income = ?, category = ?, marital_status = ?, disability_status = ?,
      family_size = ?, language = ?, consent_memory = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    data.age !== undefined ? data.age : current.age,
    data.gender !== undefined ? data.gender : current.gender,
    data.state !== undefined ? data.state : current.state,
    data.district !== undefined ? data.district : current.district,
    data.occupation !== undefined ? data.occupation : current.occupation,
    data.education_level !== undefined ? data.education_level : current.education_level,
    data.annual_income !== undefined ? data.annual_income : current.annual_income,
    data.category !== undefined ? data.category : current.category,
    data.marital_status !== undefined ? data.marital_status : current.marital_status,
    data.disability_status !== undefined ? data.disability_status : current.disability_status,
    data.family_size !== undefined ? data.family_size : current.family_size,
    data.language !== undefined ? data.language : current.language,
    data.consent_memory !== undefined ? (data.consent_memory ? 1 : 0) : current.consent_memory,
    now,
    req.user!.id
  );

  if (data.language) {
    db.prepare('UPDATE user_preferences SET language = ?, updated_at = ? WHERE user_id = ?').run(
      data.language,
      now,
      req.user!.id
    );
  }

  res.json(buildUserBundle(req.user!.id));
});

authRouter.put('/preferences', requireAuth, (req, res) => {
  const now = new Date().toISOString();
  const body = req.body || {};
  const current = db
    .prepare('SELECT * FROM user_preferences WHERE user_id = ?')
    .get(req.user!.id) as Record<string, string | number | null>;

  const lang = body.language === 'hi' || body.language === 'en' ? body.language : String(current.language);

  db.prepare(
    `UPDATE user_preferences SET
      language = ?, email_alerts = ?, deadline_reminders = ?, ai_memory_enabled = ?,
      share_analytics = ?, voice_auto_speak = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    lang,
    body.email_alerts !== undefined ? (body.email_alerts ? 1 : 0) : current.email_alerts,
    body.deadline_reminders !== undefined ? (body.deadline_reminders ? 1 : 0) : current.deadline_reminders,
    body.ai_memory_enabled !== undefined ? (body.ai_memory_enabled ? 1 : 0) : current.ai_memory_enabled,
    body.share_analytics !== undefined ? (body.share_analytics ? 1 : 0) : current.share_analytics,
    body.voice_auto_speak !== undefined ? (body.voice_auto_speak ? 1 : 0) : current.voice_auto_speak,
    now,
    req.user!.id
  );

  if (body.language === 'hi' || body.language === 'en') {
    db.prepare('UPDATE citizen_profiles SET language = ?, updated_at = ? WHERE user_id = ?').run(
      lang,
      now,
      req.user!.id
    );
  }

  res.json(buildUserBundle(req.user!.id));
});
