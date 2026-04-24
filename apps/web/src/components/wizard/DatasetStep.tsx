// SURFACE [S8–S10] — DatasetStep | Criterion addressed: 1, 2, 3
// NC-007: Step 1 of the wizard — file upload / existing dataset selection.
// Stitch dark Observatory aesthetic from create_run_select_data/code.html.
'use client';

import { ErrorAlert } from '../ErrorAlert';
import { computeQualitySignal } from '../run-form-utils';
import { DATASET_UPLOAD_MAX_LABEL } from '@/lib/datasetUploadPolicy';

export interface Dataset {
  id: string;
  name: string;
  rowCount: number;
  columnCount: number;
  createdAt: string;
  isDemo?: boolean;
}

export interface DatasetStepProps {
  // Upload state
  uploadedFile: File | null;
  uploadedColumns: string[];
  uploadedRows: string[][];
  isUploading: boolean;
  uploadProgress: number;
  uploadError: string | null;
  isDragging: boolean;

  // Existing datasets
  datasets: Dataset[];
  loadingDatasets: boolean;
  datasetsError: string | null;
  sampleDatasets: Dataset[];
  selectedTrainDataset: Dataset | null;
  selectedTestDataset: Dataset | null;
  isLoadingSchema: boolean;
  schemaError: string | null;
  schemaColumns: string[];

  // Handlers
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnter: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => Promise<void>;
  onUploadAndProceed: () => Promise<void>;
  onSelectTrainDataset: (id: string) => void;
  onSelectTestDataset: (id: string) => void;
  onProceedWithExisting: () => void;
  onSampleDataset: (dataset: Dataset) => Promise<void>;
  onDismissUploadError: () => void;
}

export function DatasetStep({
  uploadedFile,
  uploadedColumns,
  uploadedRows,
  isUploading,
  uploadProgress,
  uploadError,
  isDragging,
  datasets,
  loadingDatasets,
  datasetsError,
  sampleDatasets,
  selectedTrainDataset,
  selectedTestDataset,
  isLoadingSchema,
  schemaError,
  schemaColumns,
  onFileChange,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  onUploadAndProceed,
  onSelectTrainDataset,
  onSelectTestDataset,
  onProceedWithExisting,
  onSampleDataset,
  onDismissUploadError,
}: DatasetStepProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Upload + Existing */}
      <div className="lg:col-span-7 space-y-8">
        <header>
          <h2 className="font-headline text-4xl font-extrabold tracking-tight text-on-surface mb-2">Select Training Source</h2>
          <p className="text-on-surface-variant/80 max-w-xl">
            Initialize your AutoML run by choosing a dataset. You can upload local files or select from the archive.
          </p>
        </header>

        {uploadError && (
          <ErrorAlert title="Dataset error" message={uploadError} onDismiss={onDismissUploadError} />
        )}

        {/* Upload new CSV */}
        <section className="bg-surface-container-low rounded-xl p-8 transition-all hover:bg-surface-container border border-transparent hover:border-outline-variant/20">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary" aria-hidden="true">upload_file</span>
              <h3 className="font-headline text-xl font-bold text-on-surface">Upload New CSV</h3>
            </div>
            <span className="text-[10px] px-2 py-1 bg-surface-container-highest text-on-surface-variant rounded-full font-bold uppercase">MAX {DATASET_UPLOAD_MAX_LABEL}</span>
          </div>

          <div
            className={`border-2 border-dashed rounded-xl py-16 flex flex-col items-center justify-center bg-surface-container-lowest/50 group cursor-pointer transition-all ${
              isDragging
                ? 'border-primary-container bg-primary-container/10 scale-[1.01]'
                : uploadedFile
                  ? 'border-primary-container/40'
                  : 'border-outline-variant/30 hover:border-primary/50'
            }`}
            onDragOver={onDragOver}
            onDragEnter={onDragEnter}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          >
            {!uploadedFile ? (
              <>
                <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl text-primary" aria-hidden="true">cloud_upload</span>
                </div>
                <p className="text-lg font-bold text-on-surface mb-1">Drag and drop your dataset here</p>
                <p className="text-sm text-on-surface-variant">
                  or{' '}
                  <label htmlFor="csv-upload" className="text-primary underline cursor-pointer">
                    browse files
                    <input id="csv-upload" type="file" accept=".csv" className="sr-only" onChange={onFileChange} />
                  </label>
                  {' '}on your computer
                </p>
                <div className="mt-8 flex items-center gap-6 opacity-40 group-hover:opacity-100 transition-opacity">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">check_circle</span>
                    <span className="text-[10px] font-bold uppercase text-on-surface-variant">CSV Supported</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">preview</span>
                    <span className="text-[10px] font-bold uppercase text-on-surface-variant">In-browser preview</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4 text-center px-4">
                <div className="flex items-center justify-center gap-3">
                  <span className="material-symbols-outlined text-tertiary" aria-hidden="true">check_circle</span>
                  <span className="font-mono font-bold text-on-surface">{uploadedFile.name}</span>
                </div>
                <p className="text-xs text-on-surface-variant/60">
                  {uploadedColumns.length} columns · {uploadedRows.length} rows previewed
                </p>
                {/* Quality signal */}
                {(() => {
                  const q = computeQualitySignal(uploadedColumns, uploadedRows);
                  const missingPct = Math.round(q.missingRate * 100);
                  const dupPct = Math.round(q.duplicateRate * 100);
                  return (
                    <div className="flex flex-wrap justify-center gap-2 text-xs">
                      {q.columnCount >= 3 ? (
                        <span className="px-2 py-0.5 bg-tertiary/10 text-tertiary rounded-full">
                          <span className="material-symbols-outlined text-xs mr-1 align-text-bottom" aria-hidden="true">check</span>
                          {q.columnCount} features
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-secondary/10 text-secondary rounded-full">
                          <span className="material-symbols-outlined text-xs mr-1 align-text-bottom" aria-hidden="true">warning</span>
                          Only {q.columnCount} columns
                        </span>
                      )}
                      {q.rowCount >= 100 ? (
                        <span className="px-2 py-0.5 bg-tertiary/10 text-tertiary rounded-full">
                          <span className="material-symbols-outlined text-xs mr-1 align-text-bottom" aria-hidden="true">check</span>
                          {q.rowCount.toLocaleString()} rows
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-secondary/10 text-secondary rounded-full">
                          <span className="material-symbols-outlined text-xs mr-1 align-text-bottom" aria-hidden="true">warning</span>
                          Small sample ({q.rowCount} rows)
                        </span>
                      )}
                      {missingPct <= 5 ? (
                        <span className="px-2 py-0.5 bg-tertiary/10 text-tertiary rounded-full">{missingPct}% missing</span>
                      ) : missingPct <= 20 ? (
                        <span className="px-2 py-0.5 bg-secondary/10 text-secondary rounded-full">{missingPct}% missing</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-error/10 text-error rounded-full">{missingPct}% missing</span>
                      )}
                      {dupPct <= 1 ? (
                        <span className="px-2 py-0.5 bg-tertiary/10 text-tertiary rounded-full">{dupPct}% duplicates</span>
                      ) : dupPct <= 10 ? (
                        <span className="px-2 py-0.5 bg-secondary/10 text-secondary rounded-full">{dupPct}% duplicates</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-error/10 text-error rounded-full">{dupPct}% duplicates</span>
                      )}
                    </div>
                  );
                })()}
                {isUploading && (
                  <div>
                    <div className="flex justify-between text-xs text-on-surface-variant/60 mb-1">
                      <span>Uploading…</span>
                      <span aria-hidden="true">{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-surface-container-high rounded-full h-2 overflow-hidden">
                      <div
                        role="progressbar"
                        aria-valuenow={uploadProgress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Upload progress ${uploadProgress}%`}
                        className="bg-primary-container h-full transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
                <div className="flex gap-3 justify-center pt-2">
                  <button
                    type="button"
                    onClick={onUploadAndProceed}
                    disabled={isUploading}
                    className="px-6 py-2.5 bg-gradient-to-r from-primary to-primary-container text-on-primary-container rounded-xl font-bold text-sm shadow-lg shadow-primary-container/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {isUploading ? (
                      <>
                        <div className="w-3 h-3 border-2 border-on-primary-container border-t-transparent rounded-full animate-spin" />
                        Uploading…
                      </>
                    ) : (
                      <>
                        Continue to Configuration
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_forward</span>
                      </>
                    )}
                  </button>
                  <label
                    htmlFor="csv-upload-replace"
                    className="cursor-pointer px-4 py-2.5 text-sm text-on-surface-variant bg-surface-container-high rounded-xl hover:bg-surface-container-highest transition active:scale-95 font-medium"
                  >
                    Change
                    <input id="csv-upload-replace" type="file" accept=".csv" className="sr-only" onChange={onFileChange} />
                  </label>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Existing datasets */}
        {(loadingDatasets || datasets.length > 0 || datasetsError) && (
          <section className="bg-surface-container-low rounded-xl p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-secondary" aria-hidden="true">database</span>
                <h3 className="font-headline text-xl font-bold text-on-surface">Select Existing Dataset</h3>
              </div>
            </div>

            {loadingDatasets ? (
              <div className="flex items-center gap-2 text-sm text-on-surface-variant/40 py-2">
                <div className="w-4 h-4 border-2 border-surface-container-highest border-t-primary-container rounded-full animate-spin" />
                Loading datasets…
              </div>
            ) : datasetsError ? (
              <p className="text-sm text-error">{datasetsError}</p>
            ) : (
              <div className="space-y-4">
                {/* Training dataset items */}
                {datasets.map((d) => {
                  const isActive = selectedTrainDataset?.id === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onSelectTrainDataset(d.id)}
                      className={`w-full flex items-center justify-between p-4 rounded-xl cursor-pointer border transition-all text-left ${
                        isActive
                          ? 'bg-surface-container border-primary-container shadow-[0_0_15px_rgba(67,97,238,0.2)]'
                          : 'bg-surface-container hover:bg-surface-container-high border-transparent hover:border-outline-variant/30'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          isActive ? 'bg-primary-container/20 text-primary' : 'bg-surface-container-highest text-on-surface-variant'
                        }`}>
                          <span className="material-symbols-outlined" aria-hidden="true">table_chart</span>
                        </div>
                        <div>
                          <p className={`font-bold text-sm ${isActive ? 'text-primary' : 'text-on-surface'}`}>{d.name}</p>
                          <p className={`text-[10px] uppercase font-bold tracking-tighter ${isActive ? 'text-primary/60' : 'text-on-surface-variant'}`}>
                            {isActive ? 'Active Selection' : `Uploaded ${new Date(d.createdAt).toLocaleDateString()}`} · {(d.rowCount * d.columnCount * 8 / 1024 / 1024).toFixed(1)} MB
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-8 text-right hidden sm:flex">
                        <div>
                          <p className="font-mono text-[11px] font-bold text-on-surface">{d.rowCount.toLocaleString()}</p>
                          <p className="text-[9px] text-on-surface-variant uppercase tracking-tighter">Rows</p>
                        </div>
                        <div>
                          <p className="font-mono text-[11px] font-bold text-on-surface">{d.columnCount}</p>
                          <p className="text-[9px] text-on-surface-variant uppercase tracking-tighter">Columns</p>
                        </div>
                      </div>
                    </button>
                  );
                })}

                {isLoadingSchema && (
                  <p className="text-xs text-on-surface-variant/40">Loading columns…</p>
                )}
                {schemaError && (
                  <p className="text-xs text-error">{schemaError}</p>
                )}
                {schemaColumns.length > 0 && selectedTrainDataset && (
                  <p className="text-xs text-tertiary flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">check_circle</span>
                    {schemaColumns.length} columns detected
                  </p>
                )}

                {/* Optional test dataset */}
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant/60 uppercase tracking-wider mb-2">Test dataset (optional)</label>
                  <select
                    value={selectedTestDataset?.id ?? ''}
                    onChange={(e) => onSelectTestDataset(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl text-sm bg-surface-container-low text-on-surface border-none focus:ring-2 focus:ring-primary-container appearance-none"
                    aria-label="Select test dataset (optional)"
                  >
                    <option value="">No separate test dataset</option>
                    {datasets.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.rowCount.toLocaleString()} rows
                      </option>
                    ))}
                  </select>
                </div>

                {selectedTrainDataset && !isLoadingSchema && schemaColumns.length > 0 && (
                  <button
                    type="button"
                    onClick={onProceedWithExisting}
                    className="w-full px-6 py-3 bg-gradient-to-r from-primary to-primary-container text-on-primary-container rounded-xl font-bold text-sm shadow-lg shadow-primary-container/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    Continue with {selectedTrainDataset.name}
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_forward</span>
                  </button>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Right Column: Demo datasets */}
      <div className="lg:col-span-5">
        <section className="bg-surface-container-lowest rounded-xl p-8 border border-outline-variant/10">
          <div className="flex items-center gap-3 mb-8">
            <span className="material-symbols-outlined text-tertiary" aria-hidden="true">rocket_launch</span>
            <h3 className="font-headline text-xl font-bold text-on-surface">Demo Datasets</h3>
          </div>

          {sampleDatasets.length > 0 ? (
            <div className="space-y-4">
              {sampleDatasets.map((ds) => (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => void onSampleDataset(ds)}
                  className="w-full group relative overflow-hidden bg-surface-container-low rounded-xl p-5 hover:bg-surface-container-high transition-all text-left border border-transparent hover:border-tertiary/20"
                >
                  <h4 className="text-tertiary font-bold text-sm mb-1">{ds.name}</h4>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {ds.rowCount.toLocaleString()} rows · {ds.columnCount} columns
                  </p>
                  <div className="mt-3 flex gap-2">
                    <span className="px-2 py-0.5 bg-tertiary/10 text-tertiary text-[9px] font-bold rounded uppercase">Demo</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Static sample CTAs when API samples not available */}
              {[
                { icon: 'trending_down', name: 'Customer Churn', desc: 'Predict user retention with demographic data, usage logs, and billing history.', tag: 'Classification' },
                { icon: 'shield_person', name: 'Fraud Detection', desc: 'High-precision model for detecting anomalous transactions in banking logs.', tag: 'Anomaly' },
                { icon: 'forum', name: 'NLP Sentiment', desc: 'Analyze customer reviews to categorize emotional intent and product feedback.', tag: 'NLP' },
              ].map((sample) => (
                <div
                  key={sample.name}
                  className="group relative overflow-hidden bg-surface-container-low rounded-xl p-5 border border-transparent opacity-40 cursor-not-allowed"
                >
                  <div className="absolute top-0 right-0 p-3 opacity-10">
                    <span className="material-symbols-outlined text-tertiary text-4xl" aria-hidden="true">{sample.icon}</span>
                  </div>
                  <h4 className="text-on-surface-variant font-bold text-sm mb-1">{sample.name}</h4>
                  <p className="text-xs text-on-surface-variant/60 leading-relaxed">{sample.desc}</p>
                  <div className="mt-3 flex gap-2">
                    <span className="px-2 py-0.5 bg-surface-container-highest text-on-surface-variant text-[9px] font-bold rounded uppercase">{sample.tag}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-10 p-4 rounded-lg bg-surface-container/50 border border-outline-variant/10 italic text-[11px] text-on-surface-variant/70 text-center">
            Open a demo dataset to jump directly to configuration. Target, metric and model choices stay under your control in the next steps.
          </div>
        </section>
      </div>
    </div>
  );
}
