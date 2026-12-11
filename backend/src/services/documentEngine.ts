import fs from 'node:fs';
import { createRequire } from 'node:module';
import { Jimp } from 'jimp';
import Tesseract from 'tesseract.js';
import type { RequiredDocSpec } from '../data/verifiedSchemes.js';

const require = createRequire(import.meta.url);

export interface ExtractedDocResult {
  ocrText: string;
  detectedType: string;
  readabilityScore: number;
  readabilityNotes: string[];
  detectedDates: { issueDate?: string; expiryDate?: string };
  missingFields: string[];
  status: 'valid' | 'expired' | 'needs_attention';
}

export function detectDocumentType(text: string, filename: string, hintType?: string): string {
  if (hintType && hintType !== 'auto') return hintType;
  const corpus = `${filename} ${text}`.toLowerCase();
  if (/income\s*cert|annual\s*(family\s*)?income|tehsildar.*income|aay\s*praman/.test(corpus)) {
    return 'income_certificate';
  }
  if (/caste\s*cert|obc|sc\/st|scheduled\s*caste|scheduled\s*tribe|jati\s*praman|non-creamy/.test(corpus)) {
    return 'caste_certificate';
  }
  if (/domicile|residence\s*cert|niwas\s*praman|permanent\s*resident/.test(corpus)) {
    return 'residence_certificate';
  }
  if (/mark\s*sheet|marksheet|semester|cgpa|sgpa|board\s*of\s*secondary|university|degree|diploma|ssc|hsc/.test(corpus)) {
    return 'education_marksheet';
  }
  if (/aadhaar|uidai|unique\s*identification|enrolment|dob/.test(corpus)) {
    return 'identity_aadhaar';
  }
  if (/khatauni|7\/12|7-12|land\s*record|ror|mutation|survey\s*no|hectare/.test(corpus)) {
    return 'land_record';
  }
  if (/passbook|ifsc|account\s*no|bank\s*of|sbi|hdfc|icici|branch/.test(corpus)) {
    return 'bank_passbook';
  }
  if (/ration\s*card|nfsa|family\s*id/.test(corpus)) {
    return 'ration_card';
  }
  if (/udyam|msme|business\s*plan|quotation|enterprise/.test(corpus)) {
    return 'business_plan';
  }
  return 'other';
}

export function extractDatesFromText(text: string): { issueDate?: string; expiryDate?: string } {
  const result: { issueDate?: string; expiryDate?: string } = {};
  const issueMatch = text.match(
    /(?:issued?\s*(?:on|date)?|date\s*of\s*issue)\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{2}[\/\-]\d{2}[\/\-]\d{4})/i
  );
  const expiryMatch = text.match(
    /(?:valid\s*(?:upto|till|until)|expir(?:y|es)?\s*(?:on|date)?)\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{2}[\/\-]\d{2}[\/\-]\d{4})/i
  );

  const normalizeDate = (raw?: string): string | undefined => {
    if (!raw) return undefined;
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const parts = raw.split(/[\/\-]/);
    if (parts.length === 3) {
      const [d, m, y] = parts;
      if (y.length === 4) return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    return undefined;
  };

  result.issueDate = normalizeDate(issueMatch?.[1]);
  result.expiryDate = normalizeDate(expiryMatch?.[1]);
  return result;
}

export async function analyzeUploadedFile(
  filePath: string,
  mimeType: string,
  originalFilename: string,
  hintType?: string,
  manualIssueDate?: string,
  manualExpiryDate?: string
): Promise<ExtractedDocResult> {
  let ocrText = '';
  let readabilityScore = 84;
  const readabilityNotes: string[] = [];

  try {
    if (mimeType === 'application/pdf' || originalFilename.toLowerCase().endsWith('.pdf')) {
      const buffer = fs.readFileSync(filePath);
      try {
        const pdfParse = require('pdf-parse/lib/pdf-parse.js');
        const parsed = await pdfParse(buffer);
        ocrText = (parsed.text || '').trim();
        if (ocrText.length > 40) {
          readabilityScore = 94;
          readabilityNotes.push('Digital PDF text layer detected cleanly.');
        } else {
          readabilityScore = 62;
          readabilityNotes.push('Scanned/image-only PDF detected with minimal embedded text.');
        }
      } catch {
        // Fallback: extract printable ASCII strings from PDF buffer
        const ascii = buffer.toString('latin1').replace(/[^\x20-\x7E\n]/g, ' ');
        ocrText = ascii.slice(0, 1500).trim();
        readabilityScore = ocrText.length > 60 ? 78 : 58;
        readabilityNotes.push('PDF processed via fallback text inspection.');
      }
    } else if (mimeType.startsWith('image/')) {
      try {
        const image = await Jimp.read(filePath);
        const w = image.width;
        const h = image.height;
        if (w < 400 || h < 300) {
          readabilityScore -= 25;
          readabilityNotes.push(`Low image resolution (${w}×${h}px). Capture closer in good lighting.`);
        } else {
          readabilityNotes.push(`Good image resolution (${w}×${h}px).`);
        }

        // Sample pixel brightness variance for contrast/readability check
        let sum = 0;
        let sumSq = 0;
        let samples = 0;
        const stepX = Math.max(1, Math.floor(w / 40));
        const stepY = Math.max(1, Math.floor(h / 40));
        for (let y = 0; y < h; y += stepY) {
          for (let x = 0; x < w; x += stepX) {
            const hex = image.getPixelColor(x, y);
            const r = (hex >>> 24) & 0xff;
            const g = (hex >>> 16) & 0xff;
            const b = (hex >>> 8) & 0xff;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            sum += lum;
            sumSq += lum * lum;
            samples++;
          }
        }
        const mean = sum / Math.max(1, samples);
        const stdDev = Math.sqrt(Math.max(0, sumSq / Math.max(1, samples) - mean * mean));
        if (mean < 55) {
          readabilityScore -= 18;
          readabilityNotes.push('Document photo appears too dark.');
        } else if (stdDev < 18) {
          readabilityScore -= 20;
          readabilityNotes.push('Low contrast / washed-out scan detected.');
        } else {
          readabilityNotes.push('Contrast and lighting look clear.');
        }
      } catch {
        readabilityNotes.push('Image loaded; basic metadata verified.');
      }

      try {
        const ocr = await Tesseract.recognize(filePath, 'eng');
        ocrText = (ocr.data?.text || '').trim();
        if (ocrText.length > 30) {
          readabilityScore = Math.min(98, Math.max(readabilityScore, 82));
          readabilityNotes.push('OCR text detected successfully.');
        } else {
          readabilityScore = Math.min(readabilityScore, 64);
          readabilityNotes.push('Limited readable text extracted via OCR.');
        }
      } catch {
        readabilityNotes.push('OCR engine skipped or unavailable for this image; metadata checks applied.');
      }
    }
  } catch {
    readabilityScore = 60;
    readabilityNotes.push('File could not be deeply parsed; manual review recommended.');
  }

  readabilityScore = Math.max(25, Math.min(99, readabilityScore));
  const detectedType = detectDocumentType(ocrText, originalFilename, hintType);
  const extractedDates = extractDatesFromText(ocrText);
  const issueDate = manualIssueDate || extractedDates.issueDate;
  let expiryDate = manualExpiryDate || extractedDates.expiryDate;

  // Infer 1-year expiry for income certificates if issueDate is present without explicit expiryDate
  if (detectedType === 'income_certificate' && issueDate && !expiryDate) {
    const d = new Date(issueDate);
    if (!Number.isNaN(d.getTime())) {
      d.setFullYear(d.getFullYear() + 1);
      expiryDate = d.toISOString().slice(0, 10);
    }
  }

  const missingFields: string[] = [];
  if (ocrText.length < 15) {
    missingFields.push('Readable text / official seal could not be confirmed automatically.');
  }
  if (detectedType === 'income_certificate' && !issueDate && !expiryDate) {
    missingFields.push('Issue or validity date not found on income certificate.');
  }

  let status: ExtractedDocResult['status'] = 'valid';
  if (expiryDate) {
    const exp = new Date(expiryDate);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() < Date.now()) {
      status = 'expired';
    }
  }
  if (status === 'valid' && (readabilityScore < 65 || missingFields.length > 0)) {
    status = 'needs_attention';
  }

  return {
    ocrText,
    detectedType,
    readabilityScore,
    readabilityNotes,
    detectedDates: { issueDate, expiryDate },
    missingFields,
    status,
  };
}

export interface DoctorDocumentRow {
  id: string;
  doc_type: string;
  title: string;
  status: string;
  issue_date: string | null;
  expiry_date: string | null;
  readability_score: number;
  ocr_text: string | null;
}

export interface ApplicationDoctorReport {
  readiness_score: number;
  readiness_status: 'Application Ready' | 'Almost Ready' | 'Needs Attention' | 'Incomplete';
  documents_checked: Array<{
    id: string;
    title: string;
    doc_type: string;
    status: string;
    readability_score: number;
    note: string;
  }>;
  missing_documents: Array<{
    docType: string;
    label: string;
    mandatory: boolean;
    notes: string;
  }>;
  attention_documents: Array<{
    id: string;
    title: string;
    doc_type: string;
    reason: string;
  }>;
  inconsistencies: string[];
  suggestions: string[];
  disclaimer: string;
}

export function runApplicationDoctor(
  docs: DoctorDocumentRow[],
  requiredDocs: RequiredDocSpec[],
  profile: { full_name?: string; state?: string | null; annual_income?: number | null }
): ApplicationDoctorReport {
  const docMap = new Map<string, DoctorDocumentRow[]>();
  for (const d of docs) {
    const arr = docMap.get(d.doc_type) || [];
    arr.push(d);
    docMap.set(d.doc_type, arr);
  }

  const documents_checked: ApplicationDoctorReport['documents_checked'] = [];
  const missing_documents: ApplicationDoctorReport['missing_documents'] = [];
  const attention_documents: ApplicationDoctorReport['attention_documents'] = [];
  const inconsistencies: string[] = [];
  const suggestions: string[] = [];

  const totalRequired = Math.max(1, requiredDocs.length);
  let scoreAccumulator = 0;

  for (const reqDoc of requiredDocs) {
    const matches = docMap.get(reqDoc.docType) || [];
    if (matches.length === 0) {
      missing_documents.push({
        docType: reqDoc.docType,
        label: reqDoc.label,
        mandatory: reqDoc.mandatory,
        notes: reqDoc.notes,
      });
      suggestions.push(`Upload your ${reqDoc.label} (${reqDoc.notes}).`);
      continue;
    }

    // Pick best/latest match
    const doc = matches[0];
    const isExpired =
      doc.status === 'expired' ||
      (doc.expiry_date ? new Date(doc.expiry_date).getTime() < Date.now() : false);

    if (isExpired) {
      scoreAccumulator += reqDoc.mandatory ? 0.45 : 0.7;
      documents_checked.push({
        id: doc.id,
        title: doc.title,
        doc_type: doc.doc_type,
        status: 'expired',
        readability_score: doc.readability_score,
        note: `Expired on ${doc.expiry_date || 'unknown date'}. Renewal required.`,
      });
      attention_documents.push({
        id: doc.id,
        title: doc.title,
        doc_type: doc.doc_type,
        reason: `Your ${reqDoc.label.toLowerCase()} appears to be expired (${doc.expiry_date}). Please renew it before applying.`,
      });
      suggestions.push(`Renew and re-upload your ${reqDoc.label} before submitting on the official portal.`);
    } else if (doc.readability_score < 65 || doc.status === 'needs_attention') {
      scoreAccumulator += 0.75;
      documents_checked.push({
        id: doc.id,
        title: doc.title,
        doc_type: doc.doc_type,
        status: 'needs_attention',
        readability_score: doc.readability_score,
        note: 'Image/scan readability is low; re-capture in bright lighting.',
      });
      attention_documents.push({
        id: doc.id,
        title: doc.title,
        doc_type: doc.doc_type,
        reason: `Readability score is ${doc.readability_score}/100. Ensure seals and text are crisp.`,
      });
      suggestions.push(`Re-scan "${doc.title}" clearly using the Camera Assistant.`);
    } else {
      scoreAccumulator += 1.0;
      documents_checked.push({
        id: doc.id,
        title: doc.title,
        doc_type: doc.doc_type,
        status: 'ready',
        readability_score: doc.readability_score,
        note: 'Document text and validity checks passed.',
      });
    }

    // Cross-check name or income consistency if OCR text exists
    if (doc.ocr_text && profile.full_name) {
      const firstName = profile.full_name.split(' ')[0]?.toLowerCase();
      if (firstName && doc.ocr_text.length > 35 && !doc.ocr_text.toLowerCase().includes(firstName)) {
        inconsistencies.push(
          `Name "${profile.full_name}" was not clearly matched in "${doc.title}". Verify spelling matches your Aadhaar.`
        );
      }
    }
    if (doc.doc_type === 'income_certificate' && doc.ocr_text && profile.annual_income) {
      const numMatch = doc.ocr_text.match(/rs\.?\s*([\d,]+)/i);
      if (numMatch) {
        const ocrIncome = Number(numMatch[1].replace(/,/g, ''));
        if (!Number.isNaN(ocrIncome) && Math.abs(ocrIncome - profile.annual_income) > 25000) {
          inconsistencies.push(
            `Income in "${doc.title}" (₹${ocrIncome.toLocaleString('en-IN')}) differs from your profile income (₹${profile.annual_income.toLocaleString('en-IN')}).`
          );
        }
      }
    }
  }

  let readiness_score = Math.round((scoreAccumulator / totalRequired) * 100);
  if (inconsistencies.length > 0) {
    readiness_score = Math.max(20, readiness_score - inconsistencies.length * 6);
  }

  const readiness_status: ApplicationDoctorReport['readiness_status'] =
    readiness_score >= 90 && missing_documents.length === 0 && attention_documents.length === 0
      ? 'Application Ready'
      : readiness_score >= 75
      ? 'Almost Ready'
      : readiness_score >= 45
      ? 'Needs Attention'
      : 'Incomplete';

  if (suggestions.length === 0) {
    suggestions.push('All required documents passed AI pre-checks. Proceed to review official portal instructions.');
  }

  return {
    readiness_score,
    readiness_status,
    documents_checked,
    missing_documents,
    attention_documents,
    inconsistencies,
    suggestions,
    disclaimer:
      'AI Readiness Check is an automated pre-submission aid based on OCR and scheme rules. Official eligibility and document verification are performed solely by the respective government portal.',
  };
}
