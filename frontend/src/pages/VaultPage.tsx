import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileCheck2, FileSearch, FolderLock, Search, Trash2, Upload, X } from 'lucide-react';
import { apiFetch, getDocumentFileUrl } from '../lib/api';
import type { UploadedDocument } from '../types';

export function VaultPage() {
  const [docs, setDocs] = useState<UploadedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [previewDoc, setPreviewDoc] = useState<UploadedDocument | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState('auto');
  const [expiryDate, setExpiryDate] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadDocs = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ documents: UploadedDocument[] }>('/api/documents');
      setDocs(res.documents);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocs();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('doc_type', docType);
      if (expiryDate) fd.append('expiry_date', expiryDate);
      await apiFetch('/api/documents/upload', { method: 'POST', body: fd });
      setFile(null);
      setExpiryDate('');
      await loadDocs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const deleteDoc = async (id: string) => {
    await apiFetch(`/api/documents/${id}`, { method: 'DELETE' });
    if (previewDoc?.id === id) setPreviewDoc(null);
    await loadDocs();
  };

  const filtered = docs.filter((d) => {
    const matchText = `${d.title} ${d.original_filename} ${d.doc_type}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchCat = category === 'all' || d.doc_type === category;
    return matchText && matchCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142D50]">Document Vault</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Private, authenticated storage for reusable certificates with OCR text, expiry tracking, and instant preview.
          </p>
        </div>
        <Link to="/doctor" className="btn-primary">
          <FileSearch className="h-4 w-4" /> Analyze Vault in Application Doctor
        </Link>
      </div>

      {/* Upload Box */}
      <form onSubmit={handleUpload} className="card-surface p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#142D50]">Upload New Document (PDF, JPG, JPEG, PNG)</h2>
        {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#2563EB]"
          />
          <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field !py-2 !text-xs">
            <option value="auto">Auto-Detect Type</option>
            <option value="income_certificate">Income Certificate</option>
            <option value="caste_certificate">Caste Certificate</option>
            <option value="residence_certificate">Residence / Domicile Certificate</option>
            <option value="education_marksheet">Education Mark Sheet</option>
            <option value="identity_aadhaar">Aadhaar / ID Proof</option>
            <option value="bank_passbook">Bank Passbook</option>
            <option value="land_record">Land Record</option>
          </select>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            title="Optional Expiry Date"
            className="input-field !py-2 !text-xs"
          />
        </div>
        <button type="submit" disabled={!file || uploading} className="btn-navy !text-xs">
          <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading & Scanning...' : 'Upload to Vault'}
        </button>
      </form>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents by title or filename..."
            className="input-field !pl-10"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field sm:!w-56">
          <option value="all">All Categories</option>
          <option value="income_certificate">Income Certificates</option>
          <option value="caste_certificate">Caste Certificates</option>
          <option value="residence_certificate">Residence / Domicile</option>
          <option value="education_marksheet">Education Mark Sheets</option>
          <option value="identity_aadhaar">Identity Proofs</option>
          <option value="land_record">Land Records</option>
        </select>
      </div>

      {/* Document Grid */}
      {loading ? (
        <div className="card-surface p-8 h-48 animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="card-surface p-8 text-center space-y-2">
          <FolderLock className="h-8 w-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-[#142D50]">No documents match your filter</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((doc) => (
            <div key={doc.id} className="card-surface p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#142D50]">
                    {doc.doc_type.replace(/_/g, ' ')}
                  </span>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase ${
                      doc.status === 'expired'
                        ? 'bg-amber-100 text-amber-800'
                        : doc.status === 'needs_attention'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-50 text-[#16A34A]'
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>

                <h3 className="mt-2.5 text-sm font-bold text-[#142D50] flex items-center gap-1.5">
                  <FileCheck2 className="h-4 w-4 text-[#2563EB] shrink-0" />
                  <span className="truncate">{doc.title}</span>
                </h3>
                <p className="mt-1 text-[11px] text-[#64748B] truncate">{doc.original_filename}</p>

                <div className="mt-3 space-y-1 text-[11px] text-[#475569]">
                  <p>Uploaded: {new Date(doc.created_at).toLocaleDateString()}</p>
                  <p>Expiry: {doc.expiry_date || 'No expiry / Not specified'}</p>
                  <p>AI Readability: {doc.readability_score}/100</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <Eye className="h-3.5 w-3.5 text-[#2563EB]" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => void deleteDoc(doc.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Delete Document"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-[#142D50]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-elevated max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold text-[#142D50]">{previewDoc.title}</h3>
                <p className="text-[11px] text-[#64748B]">
                  {previewDoc.original_filename} • Readability {previewDoc.readability_score}/100
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-50 space-y-4">
              {previewDoc.mime_type === 'application/pdf' ? (
                <iframe
                  src={getDocumentFileUrl(previewDoc.id)}
                  title={previewDoc.title}
                  className="w-full h-[420px] rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={getDocumentFileUrl(previewDoc.id)}
                  alt={previewDoc.title}
                  className="max-h-[420px] mx-auto rounded-xl border border-slate-200"
                />
              )}

              {previewDoc.ocr_text && (
                <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs">
                  <p className="font-bold text-[#142D50] mb-1">Extracted OCR Text</p>
                  <p className="text-[#475569] whitespace-pre-wrap">{previewDoc.ocr_text}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
