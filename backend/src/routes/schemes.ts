import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import type { SchemeRuleSet } from '../data/verifiedSchemes.js';

export const schemesRouter = Router();

interface RawSchemeRow {
  id: string;
  slug: string;
  name: string;
  name_hi: string;
  ministry: string;
  category: string;
  state_scope: string;
  summary: string;
  summary_hi: string;
  benefits_json: string;
  eligibility_rules_json: string;
  required_documents_json: string;
  application_steps_json: string;
  official_url: string;
  source_name: string;
  last_verified_at: string;
  deadline_text: string;
  popularity_score: number;
}

function formatScheme(row: RawSchemeRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    name_hi: row.name_hi,
    ministry: row.ministry,
    category: row.category,
    state_scope: row.state_scope,
    summary: row.summary,
    summary_hi: row.summary_hi,
    benefits: JSON.parse(row.benefits_json),
    eligibility_rules: JSON.parse(row.eligibility_rules_json) as SchemeRuleSet,
    required_documents: JSON.parse(row.required_documents_json),
    application_steps: JSON.parse(row.application_steps_json),
    official_url: row.official_url,
    source_name: row.source_name,
    last_verified_at: row.last_verified_at,
    deadline_text: row.deadline_text,
    popularity_score: row.popularity_score,
  };
}

schemesRouter.get('/', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
  const occupation = typeof req.query.occupation === 'string' ? req.query.occupation.trim() : '';
  const education = typeof req.query.education === 'string' ? req.query.education.trim() : '';
  const maxIncome = req.query.maxIncome ? Number(req.query.maxIncome) : null;
  const age = req.query.age ? Number(req.query.age) : null;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popular';

  const rows = db.prepare('SELECT * FROM government_schemes').all() as unknown as RawSchemeRow[];
  let formatted = rows.map(formatScheme);

  if (q) {
    formatted = formatted.filter((s) =>
      `${s.name} ${s.name_hi} ${s.ministry} ${s.category} ${s.summary}`.toLowerCase().includes(q)
    );
  }
  if (category && category !== 'All') {
    formatted = formatted.filter((s) => s.category.toLowerCase() === category.toLowerCase());
  }
  if (state && state !== 'All India') {
    formatted = formatted.filter(
      (s) => s.state_scope === 'All India' || s.state_scope.toLowerCase().includes(state.toLowerCase())
    );
  }
  if (occupation && occupation !== 'All') {
    formatted = formatted.filter((s) => {
      const occs = s.eligibility_rules.allowedOccupations;
      return !occs || occs.length === 0 || occs.some((o) => o.toLowerCase() === occupation.toLowerCase());
    });
  }
  if (education && education !== 'All') {
    formatted = formatted.filter((s) => {
      const edus = s.eligibility_rules.educationLevels;
      return !edus || edus.length === 0 || edus.some((e) => e.toLowerCase() === education.toLowerCase());
    });
  }
  if (maxIncome !== null && !Number.isNaN(maxIncome)) {
    formatted = formatted.filter(
      (s) => s.eligibility_rules.maxIncome === undefined || maxIncome <= s.eligibility_rules.maxIncome
    );
  }
  if (age !== null && !Number.isNaN(age)) {
    formatted = formatted.filter((s) => {
      const minOk = s.eligibility_rules.minAge === undefined || age >= s.eligibility_rules.minAge;
      const maxOk = s.eligibility_rules.maxAge === undefined || age <= s.eligibility_rules.maxAge;
      return minOk && maxOk;
    });
  }

  if (sort === 'name') {
    formatted.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === 'verified') {
    formatted.sort((a, b) => b.last_verified_at.localeCompare(a.last_verified_at));
  } else {
    formatted.sort((a, b) => b.popularity_score - a.popularity_score);
  }

  res.json({ schemes: formatted, total: formatted.length });
});

schemesRouter.get('/saved/list', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT ss.id as saved_id, ss.notes as saved_notes, ss.created_at as saved_at, gs.*
       FROM saved_schemes ss
       JOIN government_schemes gs ON gs.id = ss.scheme_id
       WHERE ss.user_id = ?
       ORDER BY ss.created_at DESC`
    )
    .all(req.user!.id) as unknown as Array<RawSchemeRow & { saved_id: string; saved_notes: string | null; saved_at: string }>;

  res.json({
    saved: rows.map((r) => ({
      ...formatScheme(r),
      saved_id: r.saved_id,
      saved_notes: r.saved_notes,
      saved_at: r.saved_at,
    })),
  });
});

schemesRouter.get('/:id', (req, res) => {
  const id = String(req.params.id);
  const row = db
    .prepare('SELECT * FROM government_schemes WHERE id = ? OR slug = ?')
    .get(id, id) as unknown as RawSchemeRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Government scheme not found.' });
    return;
  }
  res.json({ scheme: formatScheme(row) });
});

schemesRouter.post('/:id/save', requireAuth, (req, res) => {
  const id = String(req.params.id);
  const scheme = db.prepare('SELECT id FROM government_schemes WHERE id = ?').get(id);
  if (!scheme) {
    res.status(404).json({ error: 'Scheme not found.' });
    return;
  }
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 300) : null;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO saved_schemes (id, user_id, scheme_id, notes, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, scheme_id) DO UPDATE SET notes = excluded.notes`
  ).run(`saved-${crypto.randomUUID()}`, req.user!.id, id, notes, now);

  res.json({ saved: true, scheme_id: id });
});

schemesRouter.delete('/:id/save', requireAuth, (req, res) => {
  const id = String(req.params.id);
  db.prepare('DELETE FROM saved_schemes WHERE user_id = ? AND scheme_id = ?').run(
    req.user!.id,
    id
  );
  res.json({ saved: false, scheme_id: id });
});
