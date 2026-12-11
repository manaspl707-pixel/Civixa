import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import type { RequiredDocSpec, SchemeRuleSet } from '../data/verifiedSchemes.js';
import { evaluateEligibility } from '../services/eligibilityEngine.js';

export const eligibilityRouter = Router();

eligibilityRouter.post('/check', requireAuth, (req, res) => {
  const body = req.body || {};
  const schemeId = typeof body.schemeId === 'string' ? body.schemeId : '';
  if (!schemeId) {
    res.status(400).json({ error: 'Please select a government scheme to check eligibility.' });
    return;
  }

  const scheme = db.prepare('SELECT * FROM government_schemes WHERE id = ?').get(schemeId) as
    | {
        id: string;
        name: string;
        eligibility_rules_json: string;
        required_documents_json: string;
        official_url: string;
      }
    | undefined;

  if (!scheme) {
    res.status(404).json({ error: 'Selected scheme not found.' });
    return;
  }

  const rules = JSON.parse(scheme.eligibility_rules_json) as SchemeRuleSet;
  const requiredDocs = JSON.parse(scheme.required_documents_json) as RequiredDocSpec[];

  const answers = {
    age: body.age !== undefined && body.age !== '' && body.age !== null ? Number(body.age) : null,
    gender: typeof body.gender === 'string' && body.gender ? body.gender : null,
    state: typeof body.state === 'string' && body.state ? body.state : null,
    occupation: typeof body.occupation === 'string' && body.occupation ? body.occupation : null,
    education_level:
      typeof body.education_level === 'string' && body.education_level ? body.education_level : null,
    annual_income:
      body.annual_income !== undefined && body.annual_income !== '' && body.annual_income !== null
        ? Number(body.annual_income)
        : null,
    category: typeof body.category === 'string' && body.category ? body.category : null,
    disability_status: typeof body.disability_status === 'string' ? body.disability_status : 'No',
    owns_pucca_house: body.owns_pucca_house === true,
    is_taxpayer: body.is_taxpayer === true,
  };

  const result = evaluateEligibility(scheme.name, rules, requiredDocs, scheme.official_url, answers);

  const shouldSave = body.saveResult !== false;
  let savedId: string | null = null;

  if (shouldSave) {
    savedId = `elig-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO eligibility_results (
        id, user_id, scheme_id, status, confidence_score, answers_json,
        matching_criteria_json, missing_requirements_json, required_documents_json,
        next_steps_json, explanation, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      savedId,
      req.user!.id,
      scheme.id,
      result.status,
      result.confidence_score,
      JSON.stringify(answers),
      JSON.stringify(result.matching_criteria),
      JSON.stringify(result.missing_requirements),
      JSON.stringify(result.required_documents),
      JSON.stringify(result.next_steps),
      result.explanation,
      now
    );
  }

  res.json({
    id: savedId,
    scheme_id: scheme.id,
    scheme_name: scheme.name,
    official_url: scheme.official_url,
    ...result,
    disclaimer:
      'Eligibility results are rule-based guidance based on published scheme criteria and your inputs. Official eligibility is verified only by the respective government authority.',
  });
});

eligibilityRouter.get('/history', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT er.*, gs.name as scheme_name, gs.official_url, gs.category
       FROM eligibility_results er
       JOIN government_schemes gs ON gs.id = er.scheme_id
       WHERE er.user_id = ?
       ORDER BY er.created_at DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  res.json({
    results: rows.map((r) => ({
      id: r.id,
      scheme_id: r.scheme_id,
      scheme_name: r.scheme_name,
      official_url: r.official_url,
      category: r.category,
      status: r.status,
      confidence_score: r.confidence_score,
      answers: JSON.parse(String(r.answers_json)),
      matching_criteria: JSON.parse(String(r.matching_criteria_json)),
      missing_requirements: JSON.parse(String(r.missing_requirements_json)),
      required_documents: JSON.parse(String(r.required_documents_json)),
      next_steps: JSON.parse(String(r.next_steps_json)),
      explanation: r.explanation,
      created_at: r.created_at,
    })),
  });
});
