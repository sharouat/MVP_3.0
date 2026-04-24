// SURFACE [S29] — Dataset Upload Wizard | Criterion addressed: 1, 2, 3
// Two-step upload wizard: Step 1 = drag-and-drop CSV, Step 2 = name + config.
// Uses native HTML5 drag-and-drop API, api.uploadWithProgress for progress bar.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api/client';
import { ErrorAlert } from '@/components/ErrorAlert';
import { DATASET_UPLOAD_MAX_LABEL, validateDatasetUploadFile } from '@/lib/datasetUploadPolicy';

type UploadStep = 1 | 2;

interface SelectedFile {
  file: File;
  sizeLabel: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DatasetUploadPage() {
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  const [step, setStep] = useState<UploadStep>(1);
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [datasetName, setDatasetName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
useEffect(() => {
    document.title = 'Upload Dataset · ARAMIS';
  }, []);

  const validateFile = (file: File): string | null => {
    return validateDatasetUploadFile(file);
  };

  const handleFileSelect = (file: File) => {
    const err = validateFile(file);
    if (err) {
      setFileError(err);
      return;
    }
    setFileError(null);
    setSelectedFile({ file, sizeLabel: formatFileSize(file.size) });
    // Auto-derive name from filename
    const baseName = file.name.replace(/\.csv$/i, '').replace(/[_-]/g, ' ');
    setDatasetName(baseName);
    setStep(2);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !datasetName.trim()) return;
    setUploading(true);
    setUploadError(null);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile.file);
      formData.append('name', datasetName.trim());
      formData.append('projectId', 'default');

      await api.uploadWithProgress<{ id: string; name: string }>(
        '/datasets/upload',
        formData,
        (pct) => setUploadProgress(pct)
      );

      setUploadProgress(100);
      // Brief pause to show 100% then redirect
      setTimeout(() => router.push('/datasets'), 600);
    } catch (err: unknown) {
      setUploadError((err as { message?: string })?.message ?? 'Upload failed');
      setUploading(false);
    }
  };

  const goBack = () => {
    if (step === 2) {
      setStep(1);
      setSelectedFile(null);
      setDatasetName('');
      setUploadError(null);
      setUploadProgress(0);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
      </div>
    );
  }

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-3xl mx-auto px-8 py-10">

        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <Link
              href="/datasets"
              className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
              aria-label="Back to datasets"
            >
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            </Link>
          </div>
          <h1 className="text-4xl font-extrabold font-headline tracking-tight text-on-surface">Upload Dataset</h1>
          <p className="text-on-surface-variant/70 text-lg font-light mt-1">
            Import a CSV file to use as training or test data for ARAMIS runs.
          </p>
        </div>

        {/* Step Indicator */}
        <div className="mb-10 flex items-center gap-4">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-primary' : 'text-on-surface-variant/40'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
              step >= 1 ? 'bg-primary text-on-primary' : 'bg-surface-container-highest text-on-surface-variant'
            }`}>
              {step > 1 ? (
                <span className="material-symbols-outlined text-sm" aria-hidden="true">check</span>
              ) : '1'}
            </div>
            <span className="text-sm font-bold">Select File</span>
          </div>
          <div className={`flex-1 h-px ${step >= 2 ? 'bg-primary' : 'bg-outline-variant/20'}`} />
          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-primary' : 'text-on-surface-variant/40'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
              step >= 2 ? 'bg-primary text-on-primary' : 'bg-surface-container-highest text-on-surface-variant'
            }`}>
              2
            </div>
            <span className="text-sm font-bold">Configure &amp; Upload</span>
          </div>
        </div>

        {/* Step 1 — Drag & Drop */}
        {step === 1 && (
          <div className="space-y-6">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition-all p-16 flex flex-col items-center justify-center text-center ${
                isDragOver
                  ? 'border-primary bg-primary/5 scale-[1.01]'
                  : 'border-outline-variant/20 bg-surface-container-low hover:border-outline-variant/40 hover:bg-surface-container'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv,application/vnd.ms-excel"
                onChange={handleInputChange}
                className="hidden"
              />

              <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mb-6 transition-colors ${
                isDragOver ? 'bg-primary/20' : 'bg-surface-container-highest'
              }`}>
                <span className={`material-symbols-outlined text-4xl ${isDragOver ? 'text-primary' : 'text-on-surface-variant/40'}`} aria-hidden="true">
                  cloud_upload
                </span>
              </div>

              <h3 className="text-xl font-bold font-headline text-on-surface mb-2">
                {isDragOver ? 'Drop your file here' : 'Drag & drop your CSV file'}
              </h3>
              <p className="text-on-surface-variant/60 text-sm mb-4">
                or click to browse your files
              </p>

              <div className="flex items-center gap-6 text-[10px] text-on-surface-variant/40 uppercase tracking-widest font-bold">
                <span>CSV format</span>
                <span className="w-1 h-1 rounded-full bg-on-surface-variant/20" />
                <span>Max {DATASET_UPLOAD_MAX_LABEL}</span>
                <span className="w-1 h-1 rounded-full bg-on-surface-variant/20" />
                <span>UTF-8 encoding</span>
              </div>
            </div>

            {fileError && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-error/10 border border-error/20">
                <span className="material-symbols-outlined text-error" aria-hidden="true">error</span>
                <p className="text-error text-sm font-medium">{fileError}</p>
              </div>
            )}

            {/* Hints */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { icon: 'table_chart', title: 'Structured Data', desc: 'Comma-separated with headers in the first row.' },
                { icon: 'rule', title: 'Validated Upload', desc: 'CSV format and size are checked before the dataset is registered.' },
                { icon: 'speed', title: 'Auto-Detection', desc: 'Column types and task type are inferred automatically.' },
              ].map((hint) => (
                <div key={hint.icon} className="p-4 bg-surface-container-low rounded-xl">
                  <span className="material-symbols-outlined text-primary/60 mb-2 block" aria-hidden="true">{hint.icon}</span>
                  <p className="text-xs font-bold text-on-surface mb-1">{hint.title}</p>
                  <p className="text-[11px] text-on-surface-variant/50 leading-relaxed">{hint.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 2 — Configure & Upload */}
        {step === 2 && selectedFile && (
          <div className="space-y-6">
            {/* File Preview Card */}
            <div className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/10">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-tertiary/10 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-tertiary text-2xl" aria-hidden="true">description</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-on-surface truncate">{selectedFile.file.name}</p>
                  <p className="text-xs text-on-surface-variant/60 font-mono mt-0.5">{selectedFile.sizeLabel}</p>
                </div>
                <button
                  onClick={goBack}
                  disabled={uploading}
                  className="p-2 rounded-lg text-on-surface-variant/40 hover:text-error hover:bg-error/10 transition-all disabled:opacity-40"
                  title="Remove file"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">close</span>
                </button>
              </div>
            </div>

            {/* Configuration Form */}
            <div className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/10 space-y-6">
              <h3 className="text-lg font-bold font-headline text-on-surface">Dataset Configuration</h3>

              <div>
                <label htmlFor="dataset-name" className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-2">
                  Dataset Name
                </label>
                <input
                  id="dataset-name"
                  type="text"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  disabled={uploading}
                  placeholder="e.g., Customer Churn Training Data"
                  className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant/10 rounded-xl text-on-surface text-sm placeholder:text-on-surface-variant/30 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all disabled:opacity-50"
                />
                <p className="text-[10px] text-on-surface-variant/40 mt-2">
                  A human-readable name to identify this dataset in run configurations.
                </p>
              </div>
            </div>

            {/* Upload Progress */}
            {uploading && (
              <div className="bg-surface-container-low rounded-2xl p-6 border border-primary/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                    <span className="text-sm font-bold text-on-surface">Uploading...</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-primary">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Upload Error */}
            {uploadError && (
              <ErrorAlert title="Upload Failed" message={uploadError} />
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-4">
              <button
                onClick={goBack}
                disabled={uploading}
                className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface font-semibold text-sm transition-colors disabled:opacity-40"
              >
                <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>
                Back
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading || !datasetName.trim()}
                className="inline-flex items-center gap-2 px-8 py-3 bg-primary text-on-primary rounded-xl font-bold text-sm hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20 disabled:opacity-40 disabled:pointer-events-none"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  {uploading ? 'hourglass_empty' : 'cloud_upload'}
                </span>
                {uploading ? 'Uploading...' : 'Upload Dataset'}
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-10 flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href="/datasets" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>All Datasets
          </Link>
        </div>
      </div>
    </div>
  );
}

