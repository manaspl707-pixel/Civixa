import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { VERIFIED_SCHEMES } from '../data/verifiedSchemes.js';
import { hashPassword } from '../utils/crypto.js';
import { db } from './database.js';

function createMinimalPdfBuffer(lines: string[]): Buffer {
  const escapedLines = lines.map((l) =>
    l.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  );
  const textOps = escapedLines
    .map((line, i) => `${i === 0 ? 'BT /F1 13 Tf 50 740 Td' : '0 -22 Td'} (${line}) Tj`)
    .join('\n')
    .concat('\nET');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
    `4 0 obj << /Length ${Buffer.byteLength(textOps, 'utf8')} >> stream\n${textOps}\nendstream endobj\n`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

function writeSamplePdf(filename: string, lines: string[]): { size: number; hash: string } {
  const fullPath = path.join(config.uploadDir, filename);
  const buf = createMinimalPdfBuffer(lines);
  fs.writeFileSync(fullPath, buf);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  return { size: buf.length, hash };
}

export function seedDatabase(): void {
  const now = new Date().toISOString();

  // 1. Seed / upsert verified schemes
  const upsertScheme = db.prepare(`
    INSERT INTO government_schemes (
      id, slug, name, name_hi, ministry, category, state_scope, summary, summary_hi,
      benefits_json, eligibility_rules_json, required_documents_json, application_steps_json,
      official_url, source_name, last_verified_at, deadline_text, popularity_score
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      name_hi = excluded.name_hi,
      summary = excluded.summary,
      summary_hi = excluded.summary_hi,
      benefits_json = excluded.benefits_json,
      eligibility_rules_json = excluded.eligibility_rules_json,
      required_documents_json = excluded.required_documents_json,
      application_steps_json = excluded.application_steps_json,
      official_url = excluded.official_url,
      last_verified_at = excluded.last_verified_at
  `);

  for (const s of VERIFIED_SCHEMES) {
    upsertScheme.run(
      s.id,
      s.slug,
      s.name,
      s.name_hi,
      s.ministry,
      s.category,
      s.state_scope,
      s.summary,
      s.summary_hi,
      JSON.stringify(s.benefits),
      JSON.stringify(s.eligibility_rules),
      JSON.stringify(s.required_documents),
      JSON.stringify(s.application_steps),
      s.official_url,
      s.source_name,
      s.last_verified_at,
      s.deadline_text,
      s.popularity_score
    );
  }

  // 2. Seed Demo Personas if not already present
  const existingStudent = db.prepare('SELECT id FROM users WHERE id = ?').get('demo-student');
  if (existingStudent) return;

  const demoPasswordHash = hashPassword('DemoPass@2026');

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role, is_demo, demo_persona, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'citizen', 1, ?, ?, ?)
  `);

  const insertProfile = db.prepare(`
    INSERT INTO citizen_profiles (
      id, user_id, age, gender, state, district, occupation, education_level,
      annual_income, category, marital_status, disability_status, family_size, language, consent_memory, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const insertPrefs = db.prepare(`
    INSERT INTO user_preferences (id, user_id, language, email_alerts, deadline_reminders, ai_memory_enabled, share_analytics, voice_auto_speak, updated_at)
    VALUES (?, ?, 'en', 1, 1, 1, 0, 1, ?)
  `);

  const insertDoc = db.prepare(`
    INSERT INTO uploaded_documents (
      id, user_id, doc_type, title, original_filename, stored_filename, mime_type,
      file_size, file_hash, issue_date, expiry_date, status, is_sample, ocr_text, readability_score, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'application/pdf', ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
  `);

  // --- Persona 1: College Student (Aarav Sharma) ---
  insertUser.run('demo-student', 'aarav.student@demo.civixa.in', demoPasswordHash, 'Aarav Sharma', 'student', now, now);
  insertProfile.run(
    'prof-student',
    'demo-student',
    20,
    'Male',
    'Maharashtra',
    'Pune',
    'Student',
    'Undergraduate',
    180000,
    'OBC',
    'Single',
    'No',
    4,
    'en',
    now,
    now
  );
  insertPrefs.run('pref-student', 'demo-student', now);

  const sIncome = writeSamplePdf('demo-student-income.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    'GOVERNMENT OF MAHARASHTRA - REVENUE DEPARTMENT (SAMPLE)',
    'INCOME CERTIFICATE',
    'Applicant Name: Aarav Sharma',
    'District: Pune, State: Maharashtra',
    'Annual Family Income: Rs. 1,80,000',
    'Date of Issue: 2024-09-10',
    'Valid Upto: 2025-09-10 (EXPIRED)',
  ]);
  insertDoc.run(
    'doc-student-income',
    'demo-student',
    'income_certificate',
    'Family Income Certificate (Sample - Expired)',
    'income_certificate_2024_sample.pdf',
    'demo-student-income.pdf',
    sIncome.size,
    sIncome.hash,
    '2024-09-10',
    '2025-09-10',
    'expired',
    'INCOME CERTIFICATE Applicant Name: Aarav Sharma Pune Maharashtra Annual Family Income: Rs. 1,80,000 Date of Issue: 2024-09-10 Valid Upto: 2025-09-10',
    89,
    now,
    now
  );

  const sMarksheet = writeSamplePdf('demo-student-marksheet.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    'MAHARASHTRA STATE BOARD OF HIGHER SECONDARY EDUCATION (SAMPLE)',
    'CLASS 12 / HSC MARK SHEET',
    'Student Name: Aarav Sharma',
    'Percentage: 86.4% | Result: PASS WITH DISTINCTION',
    'Date of Issue: 2025-06-15',
  ]);
  insertDoc.run(
    'doc-student-marksheet',
    'demo-student',
    'education_marksheet',
    'Class 12th Qualifying Mark Sheet (Sample)',
    'class12_marksheet_sample.pdf',
    'demo-student-marksheet.pdf',
    sMarksheet.size,
    sMarksheet.hash,
    '2025-06-15',
    null,
    'valid',
    'CLASS 12 MARK SHEET Student Name: Aarav Sharma Percentage: 86.4% PASS',
    95,
    now,
    now
  );

  const sDomicile = writeSamplePdf('demo-student-domicile.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    'DOMICILE / RESIDENCE CERTIFICATE (SAMPLE)',
    'Name: Aarav Sharma',
    'Permanent Address: Kothrud, Pune, Maharashtra',
    'Date of Issue: 2025-04-02',
  ]);
  insertDoc.run(
    'doc-student-domicile',
    'demo-student',
    'residence_certificate',
    'Maharashtra Domicile Certificate (Sample)',
    'domicile_pune_sample.pdf',
    'demo-student-domicile.pdf',
    sDomicile.size,
    sDomicile.hash,
    '2025-04-02',
    null,
    'valid',
    'DOMICILE RESIDENCE CERTIFICATE Name: Aarav Sharma Pune Maharashtra',
    92,
    now,
    now
  );

  const sAadhaar = writeSamplePdf('demo-student-aadhaar.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    'IDENTITY RECORD (SAMPLE - MASKED)',
    'Name: Aarav Sharma',
    'Year of Birth: 2006 | Address: Pune, Maharashtra',
    'Aadhaar Masked ID: XXXX-XXXX-4821',
  ]);
  insertDoc.run(
    'doc-student-aadhaar',
    'demo-student',
    'identity_aadhaar',
    'Aadhaar Identity Proof (Masked Sample)',
    'aadhaar_masked_sample.pdf',
    'demo-student-aadhaar.pdf',
    sAadhaar.size,
    sAadhaar.hash,
    '2023-01-12',
    null,
    'valid',
    'AADHAAR IDENTITY Name: Aarav Sharma Pune Maharashtra',
    96,
    now,
    now
  );

  // Saved schemes for Student
  db.prepare('INSERT INTO saved_schemes (id, user_id, scheme_id, notes, created_at) VALUES (?, ?, ?, ?, ?)').run(
    'saved-s1',
    'demo-student',
    'scheme-pm-yasasvi',
    'Primary scholarship target for B.Tech 2nd year',
    now
  );
  db.prepare('INSERT INTO saved_schemes (id, user_id, scheme_id, notes, created_at) VALUES (?, ?, ?, ?, ?)').run(
    'saved-s2',
    'demo-student',
    'scheme-central-sector',
    'Backup merit scholarship option',
    now
  );

  // Eligibility Result for Student
  db.prepare(`
    INSERT INTO eligibility_results (
      id, user_id, scheme_id, status, confidence_score, answers_json,
      matching_criteria_json, missing_requirements_json, required_documents_json, next_steps_json, explanation, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'elig-student-1',
    'demo-student',
    'scheme-pm-yasasvi',
    'Likely Eligible',
    94,
    JSON.stringify({ age: 20, occupation: 'Student', category: 'OBC', annual_income: 180000, education_level: 'Undergraduate', state: 'Maharashtra' }),
    JSON.stringify([
      'Age (20 yrs) falls within the scheme range (15–35 yrs).',
      'Annual family income (₹1,80,000) is within the ₹2,50,000 ceiling.',
      'Occupation (Student) matches the target beneficiary group.',
      'Category (OBC) is covered under this scheme.',
      'Education level (Undergraduate) qualifies for this scheme.',
    ]),
    JSON.stringify([]),
    JSON.stringify(VERIFIED_SCHEMES[0].required_documents),
    JSON.stringify([
      'Renew your expired Income Certificate before portal upload.',
      'Upload your OBC Caste Certificate in Document Vault.',
      'Confirm academic cycle dates on scholarships.gov.in.',
    ]),
    'Based on the information you provided, you meet 5 key published criteria for PM-YASASVI Post-Matric Scholarship. Final eligibility is determined by scholarships.gov.in.',
    now
  );

  // Application Record & Tasks for Student
  db.prepare(`
    INSERT INTO application_records (
      id, user_id, scheme_id, scheme_name, reference_number, status, is_official_sync,
      journey_stage, progress_percent, notes, target_deadline, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
  `).run(
    'app-student-1',
    'demo-student',
    'scheme-pm-yasasvi',
    'PM-YASASVI Post-Matric Scholarship for OBC, EBC & DNT Students',
    'DEMO-NSP-2026-8412',
    'Preparation',
    'DOCUMENTS_PREPARED',
    42,
    'Sample student scholarship journey: Income certificate expired and OBC caste certificate pending upload.',
    '2026-12-30',
    now,
    now
  );

  const insertTask = db.prepare(`
    INSERT INTO application_tasks (id, user_id, application_id, title, title_hi, category, status, due_date, priority, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTask.run(
    'task-s1',
    'demo-student',
    'app-student-1',
    'Renew expired Family Income Certificate at Tehsil / MahaOnline',
    'समाप्त पारिवारिक आय प्रमाण पत्र का नवीनीकरण करें',
    'document',
    'pending',
    '2026-12-20',
    'high',
    now
  );
  insertTask.run(
    'task-s2',
    'demo-student',
    'app-student-1',
    'Upload OBC Caste Certificate to Document Vault',
    'डॉक्यूमेंट वॉल्ट में OBC जाति प्रमाण पत्र अपलोड करें',
    'document',
    'pending',
    '2026-12-22',
    'high',
    now
  );
  insertTask.run(
    'task-s3',
    'demo-student',
    'app-student-1',
    'Complete One-Time Registration (OTR) on NSP Portal',
    'NSP पोर्टल पर वन-टाइम रजिस्ट्रेशन (OTR) पूरा करें',
    'portal',
    'completed',
    '2026-12-10',
    'medium',
    now
  );

  // Pre-seed Document Analysis for Student
  db.prepare(`
    INSERT INTO document_analyses (
      id, user_id, scheme_id, readiness_score, readiness_status,
      documents_checked_json, missing_documents_json, attention_documents_json,
      inconsistencies_json, suggestions_json, disclaimer, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'analysis-student-1',
    'demo-student',
    'scheme-pm-yasasvi',
    69,
    'Needs Attention',
    JSON.stringify([
      { id: 'doc-student-income', title: 'Family Income Certificate (Sample - Expired)', doc_type: 'income_certificate', status: 'expired', readability_score: 89, note: 'Expired on 2025-09-10. Renewal required.' },
      { id: 'doc-student-domicile', title: 'Maharashtra Domicile Certificate (Sample)', doc_type: 'residence_certificate', status: 'ready', readability_score: 92, note: 'Document text and validity checks passed.' },
      { id: 'doc-student-marksheet', title: 'Class 12th Qualifying Mark Sheet (Sample)', doc_type: 'education_marksheet', status: 'ready', readability_score: 95, note: 'Document text and validity checks passed.' },
      { id: 'doc-student-aadhaar', title: 'Aadhaar Identity Proof (Masked Sample)', doc_type: 'identity_aadhaar', status: 'ready', readability_score: 96, note: 'Document text and validity checks passed.' },
    ]),
    JSON.stringify([
      { docType: 'caste_certificate', label: 'OBC / EBC / DNT Caste Certificate', mandatory: true, notes: 'Must match the state/central notified list.' },
    ]),
    JSON.stringify([
      { id: 'doc-student-income', title: 'Family Income Certificate (Sample - Expired)', doc_type: 'income_certificate', reason: 'Your valid family income certificate appears to be expired (2025-09-10). Please renew it before applying.' },
    ]),
    JSON.stringify([]),
    JSON.stringify([
      'Renew and re-upload your Valid Family Income Certificate before submitting on the official portal.',
      'Upload your OBC / EBC / DNT Caste Certificate.',
    ]),
    'AI Readiness Check is an automated pre-submission aid. Official verification is performed solely by the respective government portal.',
    now
  );

  // Notifications for Student
  const insertNotif = db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, type, is_read, action_url, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?, ?)
  `);
  insertNotif.run(
    'notif-s1',
    'demo-student',
    'Income Certificate Expired',
    'Your Family Income Certificate expired on 2025-09-10. Renew it to unlock full readiness for PM-YASASVI.',
    'warning',
    '/doctor',
    now
  );
  insertNotif.run(
    'notif-s2',
    'demo-student',
    'Missing Caste Certificate',
    'PM-YASASVI Post-Matric Scholarship requires an OBC Caste Certificate. Upload it or simulate the impact.',
    'action',
    '/simulator',
    now
  );

  // --- Persona 2: Farmer (Ramesh Patel) ---
  insertUser.run('demo-farmer', 'ramesh.farmer@demo.civixa.in', demoPasswordHash, 'Ramesh Patel', 'farmer', now, now);
  insertProfile.run(
    'prof-farmer',
    'demo-farmer',
    44,
    'Male',
    'Maharashtra',
    'Nashik',
    'Farmer',
    'Secondary (10th)',
    140000,
    'OBC',
    'Married',
    'No',
    5,
    'en',
    now,
    now
  );
  insertPrefs.run('pref-farmer', 'demo-farmer', now);

  const fLand = writeSamplePdf('demo-farmer-land.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    '7/12 LAND OWNERSHIP RECORD (SAMPLE)',
    'Holder: Ramesh Patel | Village: Niphad, Nashik, Maharashtra',
    'Cultivable Area: 1.8 Hectares | Date of Issue: 2026-02-11',
  ]);
  insertDoc.run(
    'doc-farmer-land',
    'demo-farmer',
    'land_record',
    '7/12 Land Ownership Extract (Sample)',
    'land_record_7_12_sample.pdf',
    'demo-farmer-land.pdf',
    fLand.size,
    fLand.hash,
    '2026-02-11',
    null,
    'valid',
    '7/12 LAND RECORD Holder: Ramesh Patel Nashik Maharashtra 1.8 Hectares',
    91,
    now,
    now
  );

  const fAadhaar = writeSamplePdf('demo-farmer-aadhaar.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    'AADHAAR IDENTITY RECORD (MASKED SAMPLE)',
    'Name: Ramesh Patel | Nashik, Maharashtra',
  ]);
  insertDoc.run(
    'doc-farmer-aadhaar',
    'demo-farmer',
    'identity_aadhaar',
    'Aadhaar Card (Masked Sample)',
    'ramesh_aadhaar_sample.pdf',
    'demo-farmer-aadhaar.pdf',
    fAadhaar.size,
    fAadhaar.hash,
    '2022-08-05',
    null,
    'valid',
    'AADHAAR Name: Ramesh Patel Nashik Maharashtra',
    94,
    now,
    now
  );

  db.prepare('INSERT INTO saved_schemes (id, user_id, scheme_id, notes, created_at) VALUES (?, ?, ?, ?, ?)').run(
    'saved-f1',
    'demo-farmer',
    'scheme-pm-kisan',
    'Track annual ₹6,000 installment e-KYC',
    now
  );
  db.prepare(`
    INSERT INTO application_records (
      id, user_id, scheme_id, scheme_name, reference_number, status, is_official_sync,
      journey_stage, progress_percent, notes, target_deadline, submitted_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'app-farmer-1',
    'demo-farmer',
    'scheme-pm-kisan',
    'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    'DEMO-PMK-MH-9032',
    'Submitted by User',
    'STATUS_TRACKED',
    85,
    'User-reported submission via CSC Nashik. Bank passbook upload pending verification.',
    '2026-12-28',
    '2026-11-18',
    now,
    now
  );

  // --- Persona 3: Working Professional (Priya Nair) ---
  insertUser.run('demo-professional', 'priya.pro@demo.civixa.in', demoPasswordHash, 'Priya Nair', 'professional', now, now);
  insertProfile.run(
    'prof-professional',
    'demo-professional',
    29,
    'Female',
    'Kerala',
    'Ernakulam',
    'Working Professional',
    'Postgraduate',
    540000,
    'General',
    'Single',
    'No',
    3,
    'en',
    now,
    now
  );
  insertPrefs.run('pref-professional', 'demo-professional', now);

  const pAadhaar = writeSamplePdf('demo-pro-aadhaar.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    'AADHAAR IDENTITY RECORD (MASKED SAMPLE)',
    'Name: Priya Nair | Kochi, Ernakulam, Kerala',
  ]);
  insertDoc.run(
    'doc-pro-aadhaar',
    'demo-professional',
    'identity_aadhaar',
    'Aadhaar Card (Masked Sample)',
    'priya_aadhaar_sample.pdf',
    'demo-pro-aadhaar.pdf',
    pAadhaar.size,
    pAadhaar.hash,
    '2024-01-18',
    null,
    'valid',
    'AADHAAR Name: Priya Nair Ernakulam Kerala',
    96,
    now,
    now
  );

  const pIncome = writeSamplePdf('demo-pro-income.pdf', [
    'CIVIXA AI - SIMULATED SAMPLE DOCUMENT (FOR HACKATHON DEMO)',
    'SALARY & INCOME STATEMENT (SAMPLE)',
    'Name: Priya Nair | Ernakulam, Kerala',
    'Annual Family Income: Rs. 5,40,000',
    'Date of Issue: 2026-08-01',
    'Valid Upto: 2027-07-31',
  ]);
  insertDoc.run(
    'doc-pro-income',
    'demo-professional',
    'income_certificate',
    'Annual Income & Salary Statement (Sample)',
    'priya_income_2026_sample.pdf',
    'demo-pro-income.pdf',
    pIncome.size,
    pIncome.hash,
    '2026-08-01',
    '2027-07-31',
    'valid',
    'INCOME STATEMENT Name: Priya Nair Annual Family Income: Rs. 5,40,000 Date of Issue: 2026-08-01 Valid Upto: 2027-07-31',
    93,
    now,
    now
  );

  db.prepare('INSERT INTO saved_schemes (id, user_id, scheme_id, notes, created_at) VALUES (?, ?, ?, ?, ?)').run(
    'saved-p1',
    'demo-professional',
    'scheme-pmay-urban',
    'LIG/MIG urban homebuyer interest subsidy check',
    now
  );
  db.prepare(`
    INSERT INTO application_records (
      id, user_id, scheme_id, scheme_name, reference_number, status, is_official_sync,
      journey_stage, progress_percent, notes, target_deadline, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
  `).run(
    'app-pro-1',
    'demo-professional',
    'scheme-pmay-urban',
    'Pradhan Mantri Awas Yojana – Urban (PMAY-U 2.0)',
    'DEMO-PMAY-KL-2019',
    'Preparation',
    'ELIGIBILITY_CHECKED',
    30,
    'Checking urban residence proof and bank passbook readiness.',
    '2027-01-15',
    now,
    now
  );
}
