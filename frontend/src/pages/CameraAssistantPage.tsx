import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Crop,
  FileSearch,
  FolderLock,
  RotateCw,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../lib/api';

interface OcrPreviewResult {
  detectedType: string;
  ocrText: string;
  readabilityScore: number;
  readabilityNotes: string[];
  detectedDates: { issueDate?: string; expiryDate?: string };
  missingFields: string[];
  status: string;
}

export function CameraAssistantPage() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [rotation, setRotation] = useState(0);
  const [croppedMargin, setCroppedMargin] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [ocrResult, setOcrResult] = useState<OcrPreviewResult | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Camera permission denied or no camera device detected. You can upload an existing document photo below.'
      );
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const captureFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    setImageDataUrl(dataUrl);
    setRotation(0);
    setCroppedMargin(false);
    setFeedbackMsg('Document captured successfully.');
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setRotation(0);
        setCroppedMargin(false);
        setFeedbackMsg('Document captured successfully.');
        setOcrResult(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const buildProcessedBlob = async (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const margin = croppedMargin ? 0.08 : 0;
        const sx = Math.floor(img.width * margin);
        const sy = Math.floor(img.height * margin);
        const sw = Math.floor(img.width * (1 - 2 * margin));
        const sh = Math.floor(img.height * (1 - 2 * margin));

        const swap = rotation % 180 !== 0;
        canvas.width = swap ? sh : sw;
        canvas.height = swap ? sw : sh;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode image'));
        }, 'image/png');
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = imageDataUrl;
    });
  };

  const runOcrCheck = async () => {
    if (!imageDataUrl) return;
    setAnalyzing(true);
    try {
      const blob = await buildProcessedBlob();
      const fd = new FormData();
      fd.append('file', blob, 'camera_capture.png');
      const res = await apiFetch<OcrPreviewResult>('/api/documents/ocr-preview', {
        method: 'POST',
        body: fd,
      });
      setOcrResult(res);
      if (res.readabilityScore < 65) {
        setFeedbackMsg('Image quality is low. Please capture the document again.');
      } else if (res.ocrText.length > 10) {
        setFeedbackMsg('Text detected successfully.');
      } else {
        setFeedbackMsg('Document captured successfully. Minimal printed text detected.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const saveToVault = async () => {
    if (!imageDataUrl) return;
    setSaving(true);
    try {
      const blob = await buildProcessedBlob();
      const fd = new FormData();
      fd.append('file', blob, `scanned_${ocrResult?.detectedType || 'document'}.png`);
      fd.append('doc_type', ocrResult?.detectedType || 'auto');
      fd.append(
        'title',
        `Camera Scan - ${(ocrResult?.detectedType || 'Document').replace(/_/g, ' ')}`
      );
      await apiFetch('/api/documents/upload', { method: 'POST', body: fd });
      navigate('/doctor');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#142D50]">Camera-Based Document Assistant</h1>
        <p className="text-xs sm:text-sm text-[#64748B]">
          Capture or upload a document photo, rotate/crop, check readability, extract OCR text, and save to your Vault.
        </p>
      </div>

      {cameraError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {cameraError}
        </div>
      )}

      {feedbackMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedbackMsg.includes('low')
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-[#16A34A]'
          }`}
        >
          {feedbackMsg.includes('low') ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedbackMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Capture & Preview Panel */}
        <div className="lg:col-span-7 card-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {!cameraActive ? (
              <button type="button" onClick={() => void startCamera()} className="btn-primary">
                <Camera className="h-4 w-4" /> Open Device Camera
              </button>
            ) : (
              <button type="button" onClick={captureFrame} className="btn-primary !bg-[#16A34A]">
                <Camera className="h-4 w-4" /> Capture Document
              </button>
            )}

            <label className="btn-secondary cursor-pointer">
              <Upload className="h-4 w-4 text-[#2563EB]" />
              <span>Upload Photo</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <canvas ref={canvasRef} className="hidden" />

          {cameraActive && (
            <div className="rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
              <video ref={videoRef} autoPlay playsInline className="w-full max-h-80 object-contain" />
            </div>
          )}

          {imageDataUrl && !cameraActive && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 flex items-center justify-center overflow-hidden min-h-[260px]">
                <img
                  src={imageDataUrl}
                  alt="Captured document preview"
                  style={{
                    transform: `rotate(${rotation}deg) scale(${croppedMargin ? 1.12 : 1})`,
                  }}
                  className="max-h-72 object-contain rounded-lg transition-transform duration-300"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <RotateCw className="h-3.5 w-3.5" /> Rotate 90°
                </button>
                <button
                  type="button"
                  onClick={() => setCroppedMargin((c) => !c)}
                  className={`btn-secondary !py-1.5 !px-3 !text-xs ${croppedMargin ? '!border-[#2563EB] !text-[#2563EB]' : ''}`}
                >
                  <Crop className="h-3.5 w-3.5" /> {croppedMargin ? 'Reset Crop' : 'Trim Edges'}
                </button>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => void runOcrCheck()}
                  className="btn-primary !py-1.5 !px-3.5 !text-xs ml-auto"
                >
                  <FileSearch className="h-3.5 w-3.5" />
                  {analyzing ? 'Extracting OCR...' : 'Extract OCR & Check Quality'}
                </button>
              </div>
            </div>
          )}

          {!cameraActive && !imageDataUrl && (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-10 text-center space-y-2">
              <Camera className="h-10 w-10 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-[#142D50]">No document captured yet</p>
              <p className="text-xs text-[#64748B]">
                Open your camera or upload an image (JPG/PNG) of an Income, Caste, Residence, or Mark Sheet certificate.
              </p>
            </div>
          )}
        </div>

        {/* OCR & Inspection Results */}
        <div className="lg:col-span-5 card-surface p-6 space-y-4">
          <h2 className="text-base font-bold text-[#142D50]">Scan Analysis & Vault Save</h2>
          {!ocrResult ? (
            <p className="text-xs text-[#64748B]">
              Capture or upload an image and click <strong>Extract OCR & Check Quality</strong> to inspect detected type, readability, and missing details.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                  <p className="text-[#64748B]">Detected Type</p>
                  <p className="mt-1 font-bold text-[#142D50] capitalize">
                    {ocrResult.detectedType.replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                  <p className="text-[#64748B]">Readability Score</p>
                  <p className="mt-1 font-bold text-[#2563EB]">{ocrResult.readabilityScore} / 100</p>
                </div>
              </div>

              <div>
                <p className="font-bold text-[#142D50] mb-1">Quality Notes</p>
                <ul className="space-y-1 text-[#475569]">
                  {ocrResult.readabilityNotes.map((n, i) => (
                    <li key={i}>• {n}</li>
                  ))}
                </ul>
              </div>

              {ocrResult.missingFields.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900">
                  <p className="font-bold mb-1">Potentially Missing Information</p>
                  {ocrResult.missingFields.map((m, i) => (
                    <p key={i}>• {m}</p>
                  ))}
                </div>
              )}

              <div>
                <p className="font-bold text-[#142D50] mb-1">Extracted OCR Text</p>
                <pre className="max-h-36 overflow-y-auto rounded-xl bg-slate-900 text-slate-100 p-3 text-[11px] whitespace-pre-wrap">
                  {ocrResult.ocrText || '(No text extracted)'}
                </pre>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveToVault()}
                className="btn-navy w-full"
              >
                <FolderLock className="h-4 w-4" />
                {saving ? 'Saving to Vault...' : 'Save to Vault & Run Application Doctor'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
