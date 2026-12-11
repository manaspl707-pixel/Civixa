import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import type { RequiredDocSpec, SchemeRuleSet } from '../data/verifiedSchemes.js';
import type { DoctorDocumentRow } from '../services/documentEngine.js';
import { runWhatIfSimulation, type SimulationScenarioInput } from '../services/simulatorEngine.js';

export const simulatorRouter = Router();

simulatorRouter.post('/run', requireAuth, (req, res) => {
  const body = req.body || {};
  const schemeId = typeof body.schemeId === 'string' ? body.schemeId : 'scheme-pm-yasasvi';

  const scheme = db.prepare('SELECT * FROM government_schemes WHERE id = ?').get(schemeId) as
    | {
        id: string;
        name: string;
        eligibility_rules_json: string;
        required_documents_json: string;
      }
    | undefined;

  if (!scheme) {
    res.status(404).json({ error: 'Selected scheme not found.' });
    return;
  }

  const docs = db
    .prepare(
      `SELECT id, doc_type, title, status, issue_date, expiry_date, readability_score, ocr_text
       FROM uploaded_documents WHERE user_id = ?`
    )
    .all(req.user!.id) as unknown as DoctorDocumentRow[];

  const profile = db
    .prepare('SELECT state, annual_income FROM citizen_profiles WHERE user_id = ?')
    .get(req.user!.id) as { state: string | null; annual_income: number | null } | undefined;

  const rules = JSON.parse(scheme.eligibility_rules_json) as SchemeRuleSet;
  const requiredDocs = JSON.parse(scheme.required_documents_json) as RequiredDocSpec[];

  const input: SimulationScenarioInput = {
    scenarioId: body.scenarioId || 'current',
    scenarioLabel: typeof body.scenarioLabel === 'string' ? body.scenarioLabel : undefined,
    assumeRenewExpired: Boolean(body.assumeRenewExpired),
    assumeUploadMissing: Boolean(body.assumeUploadMissing),
    assumeFixInconsistencies: Boolean(body.assumeFixInconsistencies),
    hypotheticalIncome:
      body.hypotheticalIncome !== undefined && body.hypotheticalIncome !== '' && body.hypotheticalIncome !== null
        ? Number(body.hypotheticalIncome)
        : undefined,
  };

  const sim = runWhatIfSimulation(
    scheme.name,
    rules,
    requiredDocs,
    docs,
    {
      full_name: req.user!.full_name,
      state: profile?.state || null,
      annual_income: profile?.annual_income || null,
    },
    input
  );

  const simId = `sim-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO simulation_results (
      id, user_id, scheme_id, scenario_id, scenario_label, current_score, projected_score,
      blocking_items_json, missing_requirements_json, recommendations_json, ai_explanation, parameters_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    simId,
    req.user!.id,
    scheme.id,
    sim.scenario_id,
    sim.scenario_label,
    sim.current_score,
    sim.projected_score,
    JSON.stringify(sim.blocking_items),
    JSON.stringify(sim.missing_requirements),
    JSON.stringify(sim.recommendations),
    sim.ai_explanation,
    JSON.stringify(input),
    now
  );

  res.json({
    id: simId,
    scheme_id: scheme.id,
    scheme_name: scheme.name,
    ...sim,
    created_at: now,
  });
});

simulatorRouter.get('/history', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT sr.*, gs.name as scheme_name
       FROM simulation_results sr
       JOIN government_schemes gs ON gs.id = sr.scheme_id
       WHERE sr.user_id = ?
       ORDER BY sr.created_at DESC
       LIMIT 15`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  res.json({
    simulations: rows.map((r) => ({
      id: r.id,
      scheme_id: r.scheme_id,
      scheme_name: r.scheme_name,
      scenario_id: r.scenario_id,
      scenario_label: r.scenario_label,
      current_score: r.current_score,
      projected_score: r.projected_score,
      blocking_items: JSON.parse(String(r.blocking_items_json)),
      missing_requirements: JSON.parse(String(r.missing_requirements_json)),
      recommendations: JSON.parse(String(r.recommendations_json)),
      ai_explanation: r.ai_explanation,
      created_at: r.created_at,
    })),
  });
});
