import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { DoctorReport, Scheme } from '../types';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ScoreGauge } from '../components/ScoreGauge';

const DOC_TYPES = [
  { value: 'auto', label: 'Auto-Detect via OCR' },
  { value: 'income_certificate', label: 'Income Certificate' },
  { value: 'caste_certificate', label: 'Caste Certificate' },
  { value: 'residence_certificate', label: 'Residence / Domicile Certificate' },
  { value: 'education_marksheet', label: 'Educational Mark Sheet / Certificate' },
  { value: 'identity_aadhaar', label: 'Aadhaar / Identity Proof' },
  { value: 'bank_passbook', label: 'Bank Passbook' },
  { value: 'land_record', label: 'Land Record (7/12 / Khatauni)' },
];

export function ApplicationDoctorPage() {
  const [searchParams] = useSearchParams();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [schemeId, setSchemeId] = useState(searchParams.get('schemeId') || 'scheme-pm-yasasvi');
  const [report, setReport] = useState<DoctorReport | null>(null);
  const [running, setRunning] = useState(false);

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState('auto');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

  const runDiagnosis = async (targetSchemeId = schemeId) => {
    setRunning(true);
    try {
      const res = await apiFetch<DoctorReport>('/api/documents/doctor', {
        method: 'POST',
        body: JSON.stringify({ schemeId: targetSchemeId }),
      });
      setReport(res);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    Promise.all([
      apiFetch<{ schemes: Scheme[] }>('/api/schemes'),
      apiFetch<{ analysis: DoctorReport | null }>('/api/documents/doctor/latest'),
    ]).then(([schRes, docRes]) => {
      setSchemes(schRes.schemes);
      if (docRes.analysis) {
        setReport(docRes.analysis);
        if (!searchParams.get('schemeId') && docRes.analysis.scheme_id) {
          setSchemeId(docRes.analysis.scheme_id);
        }
      } else {
        void runDiagnosis(schemeId);
      }
    });
  }, []);

  const handleUploadAndRevalidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setUploadMsg('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('doc_type', docType);
      if (issueDate) fd.append('issue_date', issueDate);
      if (expiryDate) fd.append('expiry_date', expiryDate);

      const res = await apiFetch<{
        document: { title: string; doc_type: string; status: string };
        extraction: { readabilityScore: number; detectedType: string };
      }>('/api/documents/upload', {
        method: 'POST',
        body: fd,
      });

      setUploadMsg(
        `Uploaded "${res.document.title}" (Detected: ${res.extraction.detectedType.replace(/_/g, ' ')}, Readability: ${res.extraction.readabilityScore}/100). Re-running diagnosis...`
      );
      setFile(null);
      await runDiagnosis(schemeId);
    } catch (err) {
      setUploadMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const statusColor = (status?: string) => {
    if (status === 'Application Ready') return 'bg-emerald-50 text-[#16A34A] border-emerald-200';
    if (status === 'Almost Ready') return 'bg-blue-50 text-[#2563EB] border-blue-200';
    if (status === 'Needs Attention') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142D50]">AI Application Doctor</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            OCR text extraction, readability check, expiry detection, and application readiness diagnosis.
          </p>
        </div>
        <Link to={`/simulator?schemeId=${schemeId}`} className="btn-navy">
          <Activity className="h-4 w-4 text-[#F59E0B]" /> Test in What-If Simulator
        </Link>
      </div>

      <DisclaimerBanner
        variant="ai"
        text="AI Application Doctor performs automated pre-submission OCR and rule checks on your Vault documents. It does NOT replace official government verification."
      />

      {/* Scheme Selector + Run Diagnosis */}
      <div className="card-surface p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
        <div className="flex-1">
          <label className="block text-xs font-semibold text-[#142D50] mb-1">Diagnose Readiness For Scheme</label>
          <select value={schemeId} onChange={(e) => setSchemeId(e.target.value)} className="input-field">
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <button type="button" onClick={() => void runDiagnosis(schemeId)} disabled={running} className="btn-primary">
          <RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Analyzing...' : 'Run Readiness Diagnosis'}
        </button>
      </div>

      {/* Results Dashboard */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Score Card */}
          <div className="lg:col-span-4 card-surface p-6 flex flex-col items-center justify-center text-center space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Application Readiness Score
            </p>
            <ScoreGauge score={report.readiness_score} label={report.scheme_name} size={150} />
            <span className={`rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${statusColor(report.readiness_status)}`}>
              Status: {report.readiness_status}
            </span>
            <p className="text-[11px] text-[#64748B] leading-relaxed">{report.disclaimer}</p>
          </div>

          {/* Diagnostics Breakdown */}
          <div className="lg:col-span-8 space-y-4">
            {/* Attention / Blockers */}
            {(report.attention_documents.length > 0 || report.missing_documents.length > 0 || report.inconsistencies.length > 0) && (
              <div className="card-surface p-5 border-amber-200 bg-amber-50/40 space-y-3">
                <h2 className="text-sm font-bold text-[#142D50] flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#F59E0B]" /> Issues Requiring Attention
                </h2>
                {report.attention_documents.map((att) => (
                  <div key={att.id} className="rounded-xl bg-white border border-amber-200 p-3 text-xs">
                    <p className="font-bold text-[#142D50]">{att.title}</p>
                    <p className="mt-0.5 text-amber-900">{att.reason}</p>
                  </div>
                ))}
                {report.missing_documents.map((miss) => (
                  <div key={miss.docType} className="rounded-xl bg-white border border-rose-200 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-rose-800">Missing: {miss.label}</p>
                      <span className="text-[10px] font-bold uppercase text-rose-600">
                        {miss.mandatory ? 'Mandatory' : 'Optional'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[#64748B]">{miss.notes}</p>
                  </div>
                ))}
                {report.inconsistencies.map((inc, idx) => (
                  <div key={idx} className="rounded-xl bg-white border border-rose-200 p-3 text-xs text-rose-800">
                    <AlertCircle className="inline h-3.5 w-3.5 mr-1" /> {inc}
                  </div>
                ))}
              </div>
            )}

            {/* Documents Checked */}
            <div className="card-surface p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#142D50] flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-[#2563EB]" /> Documents Checked ({report.documents_checked.length})
              </h2>
              {report.documents_checked.length === 0 ? (
                <p className="text-xs text-[#64748B]">No matching documents found in your Vault yet.</p>
              ) : (
                <div className="space-y-2">
                  {report.documents_checked.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                      <div className="flex items-start gap-2.5">
                        {doc.status === 'ready' ? (
                          <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-bold text-[#142D50]">{doc.title}</p>
                          <p className="text-[#64748B]">{doc.note}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] font-semibold text-[#142D50]">
                          Readability: {doc.readability_score}/100
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Suggested Corrections */}
            <div className="card-surface p-5 space-y-2">
              <h2 className="text-sm font-bold text-[#142D50]">Suggested Corrections</h2>
              <ul className="space-y-1.5 text-xs text-[#475569]">
                {report.suggestions.map((sug, i) => (
                  <li key={i}>• {sug}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Upload & Re-validate Box */}
      <form onSubmit={handleUploadAndRevalidate} className="card-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#142D50]">Upload or Replace Document & Re-Validate</h2>
            <p className="text-xs text-[#64748B]">Supports PDF, JPG, JPEG, PNG (max 10 MB). Runs OCR + expiry checks automatically.</p>
          </div>
        </div>

        {uploadMsg && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-[#142D50]">
            {uploadMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Select File</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Document Category</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field !py-2 !text-xs">
              {DOC_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>
                  {dt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Issue Date (Optional)</label>
            <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="input-field !py-2 !text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Expiry Date (Optional)</label>
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="input-field !py-2 !text-xs" />
          </div>
        </div>

        <button type="submit" disabled={!file || uploading} className="btn-primary">
          <Upload className="h-4 w-4" />
          {uploading ? 'Processing OCR & Re-Validating...' : 'Upload & Re-Run Application Doctor'}
        </button>
      </form>
    </div>
  );
}
