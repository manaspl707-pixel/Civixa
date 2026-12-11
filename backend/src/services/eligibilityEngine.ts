import type { SchemeRuleSet, RequiredDocSpec } from '../data/verifiedSchemes.js';

export interface EligibilityInput {
  age?: number | null;
  gender?: string | null;
  state?: string | null;
  occupation?: string | null;
  education_level?: string | null;
  annual_income?: number | null;
  category?: string | null;
  disability_status?: string | null;
  has_land?: boolean;
  owns_pucca_house?: boolean;
  is_shg_member?: boolean;
  is_taxpayer?: boolean;
}

export interface EligibilityEvaluation {
  status:
    | 'Likely Eligible'
    | 'Possibly Eligible'
    | 'Not Eligible Based on Available Information'
    | 'More Information Required';
  confidence_score: number;
  matching_criteria: string[];
  missing_requirements: string[];
  unknown_fields: string[];
  required_documents: RequiredDocSpec[];
  next_steps: string[];
  explanation: string;
}

export function evaluateEligibility(
  schemeName: string,
  rules: SchemeRuleSet,
  requiredDocs: RequiredDocSpec[],
  officialUrl: string,
  input: EligibilityInput
): EligibilityEvaluation {
  const matching: string[] = [];
  const failing: string[] = [];
  const unknown: string[] = [];

  if (rules.minAge !== undefined || rules.maxAge !== undefined) {
    if (input.age === undefined || input.age === null) {
      unknown.push('Applicant age is required to verify age eligibility.');
    } else {
      const minOk = rules.minAge === undefined || input.age >= rules.minAge;
      const maxOk = rules.maxAge === undefined || input.age <= rules.maxAge;
      if (minOk && maxOk) {
        matching.push(
          `Age (${input.age} yrs) falls within the scheme range (${rules.minAge ?? 0}–${rules.maxAge ?? 'no upper'} yrs).`
        );
      } else {
        failing.push(
          `Age (${input.age} yrs) is outside the required range (${rules.minAge ?? 0}–${rules.maxAge ?? 'any'} yrs).`
        );
      }
    }
  }

  if (rules.maxIncome !== undefined) {
    if (input.annual_income === undefined || input.annual_income === null) {
      unknown.push(`Annual family income is needed (ceiling: ₹${rules.maxIncome.toLocaleString('en-IN')}).`);
    } else if (input.annual_income <= rules.maxIncome) {
      matching.push(
        `Annual family income (₹${input.annual_income.toLocaleString('en-IN')}) is within the ₹${rules.maxIncome.toLocaleString('en-IN')} ceiling.`
      );
    } else {
      failing.push(
        `Annual family income (₹${input.annual_income.toLocaleString('en-IN')}) exceeds the ₹${rules.maxIncome.toLocaleString('en-IN')} limit.`
      );
    }
  }

  if (rules.allowedOccupations && rules.allowedOccupations.length > 0) {
    if (!input.occupation) {
      unknown.push(`Occupation is needed (eligible: ${rules.allowedOccupations.join(', ')}).`);
    } else if (
      rules.allowedOccupations.some((occ) => occ.toLowerCase() === input.occupation!.toLowerCase())
    ) {
      matching.push(`Occupation (${input.occupation}) matches the target beneficiary group.`);
    } else {
      failing.push(
        `Occupation (${input.occupation}) does not match eligible groups (${rules.allowedOccupations.join(', ')}).`
      );
    }
  }

  if (rules.allowedCategories && rules.allowedCategories.length > 0) {
    if (!input.category) {
      unknown.push(`Social category is needed (eligible: ${rules.allowedCategories.join(', ')}).`);
    } else if (
      rules.allowedCategories.some((c) => c.toLowerCase() === input.category!.toLowerCase())
    ) {
      matching.push(`Category (${input.category}) is covered under this scheme.`);
    } else {
      failing.push(
        `Category (${input.category}) is not in the scheme's notified categories (${rules.allowedCategories.join(', ')}).`
      );
    }
  }

  if (rules.allowedGenders && rules.allowedGenders.length > 0) {
    if (!input.gender) {
      unknown.push(`Gender is needed (scheme restricted to: ${rules.allowedGenders.join(', ')}).`);
    } else if (rules.allowedGenders.some((g) => g.toLowerCase() === input.gender!.toLowerCase())) {
      matching.push(`Gender (${input.gender}) matches scheme requirement.`);
    } else {
      failing.push(`Scheme is restricted to ${rules.allowedGenders.join(', ')} applicants.`);
    }
  }

  if (rules.educationLevels && rules.educationLevels.length > 0) {
    if (!input.education_level) {
      unknown.push(`Current education level is needed (${rules.educationLevels.join(', ')}).`);
    } else if (
      rules.educationLevels.some((e) => e.toLowerCase() === input.education_level!.toLowerCase())
    ) {
      matching.push(`Education level (${input.education_level}) qualifies for this scheme.`);
    } else {
      failing.push(
        `Education level (${input.education_level}) is outside supported levels (${rules.educationLevels.join(', ')}).`
      );
    }
  }

  // Scheme-specific optional checks
  if (input.owns_pucca_house === true && schemeName.includes('Awas')) {
    failing.push('Applicant indicated owning a pucca house, which typically disqualifies PMAY-U applicants.');
  } else if (input.owns_pucca_house === false && schemeName.includes('Awas')) {
    matching.push('Confirmed no pucca house owned by the family.');
  }

  if (input.is_taxpayer === true && (schemeName.includes('Atal Pension') || schemeName.includes('PM-KISAN'))) {
    failing.push('Income tax payers are excluded under current published scheme guidelines.');
  }

  let status: EligibilityEvaluation['status'];
  let confidence = 50;

  if (failing.length > 0) {
    status = 'Not Eligible Based on Available Information';
    confidence = Math.max(15, 85 - failing.length * 25);
  } else if (unknown.length >= 2 || (matching.length === 0 && unknown.length > 0)) {
    status = 'More Information Required';
    confidence = 45;
  } else if (unknown.length === 1) {
    status = 'Possibly Eligible';
    confidence = 72;
  } else {
    status = 'Likely Eligible';
    confidence = Math.min(95, 78 + matching.length * 4);
  }

  const next_steps =
    status === 'Not Eligible Based on Available Information'
      ? [
          'Review the unmet criteria above and verify if your profile details are up to date.',
          'Explore alternative schemes in CIVIXA AI matching your occupation and income bracket.',
          `Verify official exclusion rules on ${officialUrl}.`,
        ]
      : [
          'Run AI Application Doctor to verify you have all mandatory documents ready and unexpired.',
          'Use the What-If Application Simulator to check how missing or expired records impact readiness.',
          `Confirm final official rules and submission deadlines directly on ${officialUrl}.`,
        ];

  const explanation =
    status === 'Likely Eligible'
      ? `Based on the information you provided, you meet ${matching.length} key published criteria for ${schemeName}. Final eligibility is always determined by the official portal (${officialUrl}) upon document verification.`
      : status === 'Possibly Eligible'
      ? `You meet ${matching.length} criteria for ${schemeName}, but ${unknown.length} detail still needs confirmation before applying.`
      : status === 'More Information Required'
      ? `Additional profile details (${unknown.length} missing fields) are needed to evaluate your eligibility for ${schemeName}.`
      : `Based on available scheme rules, ${failing.length} requirement(s) do not match your current inputs for ${schemeName}.`;

  return {
    status,
    confidence_score: confidence,
    matching_criteria: matching,
    missing_requirements: [...failing, ...unknown],
    unknown_fields: unknown,
    required_documents: requiredDocs,
    next_steps,
    explanation,
  };
}
