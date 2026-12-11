import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { config } from '../config.js';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import type { RequiredDocSpec } from '../data/verifiedSchemes.js';
import { analyzeUploadedFile, runApplicationDoctor, type DoctorDocumentRow } from '../services/documentEngine.js';
import { sanitizeText } from '../utils/crypto.js';

export const documentsRouter = Router();

const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);
const ALLOWED_EXT = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXT.has(ext) ? ext : '.bin';
    cb(null, `doc-${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxFileSizeBytes },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME.has(file.mimetype) && !ALLOWED_EXT.has(ext)) {
      cb(new Error('Unsupported file format. Only PDF, JPG, JPEG, and PNG files are allowed.'));
      return;
    }
    cb(null, true);
  },
});

documentsRouter.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, doc_type, title, original_filename, mime_type, file_size, issue_date,
              expiry_date, status, is_sample, ocr_text, readability_score, created_at, updated_at
       FROM uploaded_documents
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  res.json({
    documents: rows.map((d) => ({ ...d, is_sample: Boolean(d.is_sample) })),
  });
});

documentsRouter.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Please select a PDF, JPG, JPEG, or PNG file to upload.' });
    return;
  }

  try {
    const fullPath = path.join(config.uploadDir, req.file.filename);
    const fileBuf = fs.readFileSync(fullPath);
    const fileHash = crypto.createHash('sha256').update(fileBuf).digest('hex');

    const hintType = typeof req.body?.doc_type === 'string' ? req.body.doc_type : 'auto';
    const manualIssueDate =
      typeof req.body?.issue_date === 'string' && req.body.issue_date ? req.body.issue_date : undefined;
    const manualExpiryDate =
      typeof req.body?.expiry_date === 'string' && req.body.expiry_date ? req.body.expiry_date : undefined;

    const analysis = await analyzeUploadedFile(
      fullPath,
      req.file.mimetype,
      req.file.originalname,
      hintType,
      manualIssueDate,
      manualExpiryDate
    );

    const now = new Date().toISOString();
    const docId = `doc-${crypto.randomUUID()}`;
    const title =
      sanitizeText(req.body?.title || '', 120) ||
      req.file.originalname.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');

    db.prepare(
      `INSERT INTO uploaded_documents (
        id, user_id, doc_type, title, original_filename, stored_filename, mime_type,
        file_size, file_hash, issue_date, expiry_date, status, is_sample, ocr_text,
        readability_score, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
    ).run(
      docId,
      req.user!.id,
      analysis.detectedType,
      title,
      req.file.originalname,
      req.file.filename,
      req.file.mimetype,
      req.file.size,
      fileHash,
      analysis.detectedDates.issueDate || null,
      analysis.detectedDates.expiryDate || null,
      analysis.status,
      analysis.ocrText,
      analysis.readabilityScore,
      now,
      now
    );

    const savedDoc = db
      .prepare(
        `SELECT id, doc_type, title, original_filename, mime_type, file_size, issue_date,
                expiry_date, status, is_sample, ocr_text, readability_score, created_at, updated_at
         FROM uploaded_documents WHERE id = ?`
      )
      .get(docId);

    res.status(201).json({
      document: savedDoc,
      extraction: {
        detectedType: analysis.detectedType,
        readabilityScore: analysis.readabilityScore,
        readabilityNotes: analysis.readabilityNotes,
        missingFields: analysis.missingFields,
        detectedDates: analysis.detectedDates,
        status: analysis.status,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to process uploaded document.',
    });
  }
});

documentsRouter.post('/ocr-preview', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image or PDF provided for OCR scan.' });
    return;
  }
  const fullPath = path.join(config.uploadDir, req.file.filename);
  try {
    const analysis = await analyzeUploadedFile(
      fullPath,
      req.file.mimetype,
      req.file.originalname,
      typeof req.body?.doc_type === 'string' ? req.body.doc_type : 'auto'
    );
    res.json({
      detectedType: analysis.detectedType,
      ocrText: analysis.ocrText,
      readabilityScore: analysis.readabilityScore,
      readabilityNotes: analysis.readabilityNotes,
      detectedDates: analysis.detectedDates,
      missingFields: analysis.missingFields,
      status: analysis.status,
    });
  } finally {
    // Clean up temporary preview file
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  }
});

documentsRouter.get('/:id/file', requireAuth, (req, res) => {
  const docId = String(req.params.id);
  const row = db
    .prepare('SELECT user_id, stored_filename, original_filename, mime_type FROM uploaded_documents WHERE id = ?')
    .get(docId) as
    | { user_id: string; stored_filename: string; original_filename: string; mime_type: string }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  if (row.user_id !== req.user!.id) {
    res.status(403).json({ error: 'Access denied to this document.' });
    return;
  }

  const fullPath = path.join(config.uploadDir, row.stored_filename);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Stored file missing on server.' });
    return;
  }

  res.setHeader('Content-Type', row.mime_type);
  res.setHeader('Content-Disposition', `inline; filename="${row.original_filename.replace(/"/g, '')}"`);
  fs.createReadStream(fullPath).pipe(res);
});

documentsRouter.delete('/:id', requireAuth, (req, res) => {
  const docId = String(req.params.id);
  const row = db
    .prepare('SELECT id, user_id, stored_filename FROM uploaded_documents WHERE id = ?')
    .get(docId) as { id: string; user_id: string; stored_filename: string } | undefined;

  if (!row) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  if (row.user_id !== req.user!.id) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  db.prepare('DELETE FROM uploaded_documents WHERE id = ?').run(row.id);
  const fullPath = path.join(config.uploadDir, row.stored_filename);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // Ignore cleanup failure
    }
  }
  res.json({ deleted: true, id: row.id });
});

documentsRouter.post('/doctor', requireAuth, (req, res) => {
  const schemeId = typeof req.body?.schemeId === 'string' ? req.body.schemeId : 'scheme-pm-yasasvi';
  const scheme = db.prepare('SELECT * FROM government_schemes WHERE id = ?').get(schemeId) as
    | { id: string; name: string; required_documents_json: string; official_url: string }
    | undefined;

  if (!scheme) {
    res.status(404).json({ error: 'Selected scheme not found.' });
    return;
  }

  const docs = db
    .prepare(
      `SELECT id, doc_type, title, status, issue_date, expiry_date, readability_score, ocr_text
       FROM uploaded_documents WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(req.user!.id) as unknown as DoctorDocumentRow[];

  const profile = db
    .prepare('SELECT state, annual_income FROM citizen_profiles WHERE user_id = ?')
    .get(req.user!.id) as { state: string | null; annual_income: number | null } | undefined;

  const requiredDocs = JSON.parse(scheme.required_documents_json) as RequiredDocSpec[];
  const report = runApplicationDoctor(docs, requiredDocs, {
    full_name: req.user!.full_name,
    state: profile?.state || null,
    annual_income: profile?.annual_income || null,
  });

  const analysisId = `analysis-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO document_analyses (
      id, user_id, scheme_id, readiness_score, readiness_status,
      documents_checked_json, missing_documents_json, attention_documents_json,
      inconsistencies_json, suggestions_json, disclaimer, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    analysisId,
    req.user!.id,
    scheme.id,
    report.readiness_score,
    report.readiness_status,
    JSON.stringify(report.documents_checked),
    JSON.stringify(report.missing_documents),
    JSON.stringify(report.attention_documents),
    JSON.stringify(report.inconsistencies),
    JSON.stringify(report.suggestions),
    report.disclaimer,
    now
  );

  res.json({
    id: analysisId,
    scheme_id: scheme.id,
    scheme_name: scheme.name,
    official_url: scheme.official_url,
    ...report,
    created_at: now,
  });
});

documentsRouter.get('/doctor/latest', requireAuth, (req, res) => {
  const row = db
    .prepare(
      `SELECT da.*, gs.name as scheme_name, gs.official_url
       FROM document_analyses da
       LEFT JOIN government_schemes gs ON gs.id = da.scheme_id
       WHERE da.user_id = ?
       ORDER BY da.created_at DESC
       LIMIT 1`
    )
    .get(req.user!.id) as Record<string, unknown> | undefined;

  if (!row) {
    res.json({ analysis: null });
    return;
  }

  res.json({
    analysis: {
      id: row.id,
      scheme_id: row.scheme_id,
      scheme_name: row.scheme_name,
      official_url: row.official_url,
      readiness_score: row.readiness_score,
      readiness_status: row.readiness_status,
      documents_checked: JSON.parse(String(row.documents_checked_json)),
      missing_documents: JSON.parse(String(row.missing_documents_json)),
      attention_documents: JSON.parse(String(row.attention_documents_json)),
      inconsistencies: JSON.parse(String(row.inconsistencies_json)),
      suggestions: JSON.parse(String(row.suggestions_json)),
      disclaimer: row.disclaimer,
      created_at: row.created_at,
    },
  });
});
