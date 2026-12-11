import type { RequiredDocSpec, SchemeRuleSet } from '../data/verifiedSchemes.js';
import { runApplicationDoctor, type DoctorDocumentRow } from './documentEngine.js';

export interface SimulationScenarioInput {
  scenarioId: 'current' | 'renew_expired' | 'upload_missing' | 'fix_all' | 'custom';
  scenarioLabel?: string;
  assumeRenewExpired?: boolean;
  assumeUploadMissing?: boolean;
  assumeFixInconsistencies?: boolean;
  hypotheticalIncome?: number;
}

export interface SimulationOutput {
  scenario_id: string;
  scenario_label: string;
  current_score: number;
  projected_score: number;
  score_delta: number;
  blocking_items: string[];
  missing_requirements: string[];
  recommendations: string[];
  ai_explanation: string;
  comparison_scenarios: Array<{
    id: string;
    label: string;
    projected_score: number;
    status: string;
    blocking_count: number;
    summary: string;
  }>;
  disclaimer: string;
}

export function runWhatIfSimulation(
  schemeName: string,
  rules: SchemeRuleSet,
  requiredDocs: RequiredDocSpec[],
  docs: DoctorDocumentRow[],
  profile: { full_name?: string; state?: string | null; annual_income?: number | null },
  input: SimulationScenarioInput
): SimulationOutput {
  const baseline = runApplicationDoctor(docs, requiredDocs, profile);

  const simulateWith = (
    renewExpired: boolean,
    uploadMissing: boolean,
    fixInconsistencies: boolean,
    hypotheticalIncome?: number
  ) => {
    let simulatedDocs: DoctorDocumentRow[] = docs.map((d) => ({ ...d }));

    if (renewExpired) {
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      simulatedDocs = simulatedDocs.map((d) =>
        d.status === 'expired' || (d.expiry_date && new Date(d.expiry_date).getTime() < Date.now())
          ? {
              ...d,
              status: 'valid',
              expiry_date: nextYear.toISOString().slice(0, 10),
              readability_score: Math.max(88, d.readability_score),
            }
          : d
      );
    }

    if (uploadMissing) {
      for (const reqDoc of requiredDocs) {
        if (!simulatedDocs.some((d) => d.doc_type === reqDoc.docType)) {
          simulatedDocs.push({
            id: `sim-${reqDoc.docType}`,
            doc_type: reqDoc.docType,
            title: `${reqDoc.label} (Simulated Upload)`,
            status: 'valid',
            issue_date: new Date().toISOString().slice(0, 10),
            expiry_date: null,
            readability_score: 92,
            ocr_text: profile.full_name || null,
          });
        }
      }
    }

    const effectiveProfile = {
      ...profile,
      annual_income: hypotheticalIncome ?? profile.annual_income,
    };

    const report = runApplicationDoctor(simulatedDocs, requiredDocs, effectiveProfile);
    let score = report.readiness_score;
    const blocking: string[] = [];

    for (const att of report.attention_documents) {
      blocking.push(att.reason);
    }
    for (const miss of report.missing_documents) {
      if (miss.mandatory) {
        blocking.push(`Missing mandatory document: ${miss.label}`);
      }
    }
    if (rules.maxIncome && effectiveProfile.annual_income && effectiveProfile.annual_income > rules.maxIncome) {
      blocking.push(
        `Income ₹${effectiveProfile.annual_income.toLocaleString('en-IN')} exceeds scheme ceiling ₹${rules.maxIncome.toLocaleString('en-IN')}.`
      );
      score = Math.min(score, 35);
    }
    if (!fixInconsistencies && report.inconsistencies.length > 0) {
      blocking.push(...report.inconsistencies);
    } else if (fixInconsistencies && report.inconsistencies.length > 0) {
      score = Math.min(100, score + report.inconsistencies.length * 6);
    }

    return {
      score: Math.max(0, Math.min(100, score)),
      status: report.readiness_status,
      blocking,
      missing: report.missing_documents.map((m) => m.label),
      suggestions: report.suggestions,
    };
  };

  const scenarioA = simulateWith(false, false, false, input.hypotheticalIncome);
  const scenarioB = simulateWith(true, false, false, input.hypotheticalIncome);
  const scenarioC = simulateWith(false, true, false, input.hypotheticalIncome);
  const scenarioD = simulateWith(true, true, true, input.hypotheticalIncome);

  const active =
    input.scenarioId === 'renew_expired'
      ? scenarioB
      : input.scenarioId === 'upload_missing'
      ? scenarioC
      : input.scenarioId === 'fix_all'
      ? scenarioD
      : input.scenarioId === 'custom'
      ? simulateWith(
          Boolean(input.assumeRenewExpired),
          Boolean(input.assumeUploadMissing),
          Boolean(input.assumeFixInconsistencies),
          input.hypotheticalIncome
        )
      : scenarioA;

  const labelMap: Record<string, string> = {
    current: 'Scenario A: Apply with currently available documents',
    renew_expired: 'Scenario B: Update expired certificate(s) first',
    upload_missing: 'Scenario C: Upload missing document(s)',
    fix_all: 'Optimal Path: Renew expired & upload all missing documents',
    custom: input.scenarioLabel || 'Custom Hypothetical Simulation',
  };

  const label = labelMap[input.scenarioId] || 'Application Simulation';
  const delta = active.score - baseline.readiness_score;

  const ai_explanation =
    delta > 0
      ? `Under "${label}", your estimated readiness for ${schemeName} improves by +${delta} points (from ${baseline.readiness_score}/100 to ${active.score}/100). ${
          active.blocking.length > 0
            ? `Remaining blocker(s): ${active.blocking[0]}`
            : 'All major document blockers are resolved in this scenario.'
        }`
      : `Applying for ${schemeName} with your current documents yields an estimated readiness of ${active.score}/100. ${
          active.blocking.length > 0
            ? `Key blocker identified: ${active.blocking[0]}`
            : 'Your document set looks strong—double-check official portal dates before submitting.'
        }`;

  return {
    scenario_id: input.scenarioId,
    scenario_label: label,
    current_score: baseline.readiness_score,
    projected_score: active.score,
    score_delta: delta,
    blocking_items: active.blocking,
    missing_requirements: active.missing,
    recommendations:
      active.blocking.length > 0
        ? active.suggestions
        : ['Proceed to prepare your official portal application with verified documents in your Vault.'],
    ai_explanation,
    comparison_scenarios: [
      {
        id: 'current',
        label: 'Scenario A: Current Documents',
        projected_score: scenarioA.score,
        status: scenarioA.status,
        blocking_count: scenarioA.blocking.length,
        summary:
          scenarioA.blocking.length > 0
            ? `${scenarioA.blocking.length} blocker(s) present`
            : 'Ready based on current uploads',
      },
      {
        id: 'renew_expired',
        label: 'Scenario B: Renew Expired First',
        projected_score: scenarioB.score,
        status: scenarioB.status,
        blocking_count: scenarioB.blocking.length,
        summary:
          scenarioB.score > scenarioA.score
            ? `+${scenarioB.score - scenarioA.score} pts readiness gain`
            : 'No expired documents found',
      },
      {
        id: 'upload_missing',
        label: 'Scenario C: Upload Missing Docs',
        projected_score: scenarioC.score,
        status: scenarioC.status,
        blocking_count: scenarioC.blocking.length,
        summary:
          scenarioC.score > scenarioA.score
            ? `+${scenarioC.score - scenarioA.score} pts readiness gain`
            : 'All required types already uploaded',
      },
      {
        id: 'fix_all',
        label: 'Recommended Optimal Path',
        projected_score: scenarioD.score,
        status: scenarioD.status,
        blocking_count: scenarioD.blocking.length,
        summary: 'All expired renewed + missing uploaded',
      },
    ],
    disclaimer:
      'Simulated outcomes are rule-based readiness estimates designed to help you prepare. They do not represent official government approvals or guaranteed outcomes.',
  };
}
