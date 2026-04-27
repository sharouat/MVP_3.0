// SURFACE [S8-S14] - RunForm (wizard orchestrator) | Criterion addressed: 1, 2, 3
// Shared contract version: dataset -> configure -> ARAMIS profile.
'use client';

import { useEffect, useRef, useState } from 'react';
import { RunFormDataSchema, type RunFormData as SharedRunFormData } from '@aramis/shared/schemas';
import { WizardStepper, type WizardStep } from './WizardStepper';
import { RunSummaryPanel } from './RunSummaryPanel';
import { api } from '@/lib/api/client';
import { inferTaskType, inferTaskTypeFromColumnName, readCsvPreviewFromFile } from './run-form-utils';
import { pickDemoDatasets, validateDatasetUploadFile } from '@/lib/datasetUploadPolicy';
import { DatasetStep, type Dataset } from './wizard/DatasetStep';
import { ConfigureStep } from './wizard/ConfigureStep';
import { ModelsStep, PRESETS, type Preset } from './wizard/ModelsStep';
import {
  METRICS,
  RUN_PROFILE_OPTIONS,
  createInitialRunFormData,
  type RunFormDraftData,
  type ExpertDraftFields,
} from './wizard/run-form-contract';
import { StepTransition, type TransitionDirection } from './wizard/StepTransition';

export type RunFormData = SharedRunFormData & ExpertDraftFields;

interface RunFormProps {
  onSubmit: (data: RunFormData) => Promise<void>;
  isLoading?: boolean;
  error?: string;
  onDirtyChange?: (isDirty: boolean) => void;
  initialTrainDatasetId?: string;
}

interface DatasetUploadResponse {
  id: string;
  name: string;
  storage_key: string;
}

type WizardStepId = 'dataset' | 'configure' | 'models';

const STEP_ORDER: WizardStepId[] = ['dataset', 'configure', 'models'];

const WIZARD_STEP_LABELS: WizardStep[] = [
  { label: 'Select Data', subtitle: 'Training Source', completed: false },
  { label: 'Configure', subtitle: 'Optimization Goals', completed: false },
  { label: 'Training', subtitle: 'ARAMIS Profile', completed: false },
];

function stepIndex(id: WizardStepId): number {
  return STEP_ORDER.indexOf(id);
}

function firstErrorMessage(result: ReturnType<typeof RunFormDataSchema.safeParse>): Partial<Record<keyof RunFormDraftData, string>> {
  if (result.success) return {};

  const next: Partial<Record<keyof RunFormDraftData, string>> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !(key in next)) {
      next[key as keyof RunFormDraftData] = issue.message;
    }
  }
  return next;
}

export default function RunForm({
  onSubmit,
  isLoading = false,
  error,
  onDirtyChange,
  initialTrainDatasetId,
}: RunFormProps) {
  const [currentStep, setCurrentStep] = useState<WizardStepId>('dataset');
  const [completedSteps, setCompletedSteps] = useState<Set<WizardStepId>>(new Set());

  const directionRef = useRef<TransitionDirection>('forward');
  const prevStepRef = useRef<WizardStepId>('dataset');

  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loadingDatasets, setLoadingDatasets] = useState(true);
  const [datasetsError, setDatasetsError] = useState<string | null>(null);
  const [sampleDatasets, setSampleDatasets] = useState<Dataset[]>([]);

  const [selectedTrainDataset, setSelectedTrainDataset] = useState<Dataset | null>(null);
  const [selectedTestDataset, setSelectedTestDataset] = useState<Dataset | null>(null);

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedColumns, setUploadedColumns] = useState<string[]>([]);
  const [uploadedRows, setUploadedRows] = useState<string[][]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [schemaColumns, setSchemaColumns] = useState<string[]>([]);
  const [schemaRows, setSchemaRows] = useState<string[][]>([]);
  const [isLoadingSchema, setIsLoadingSchema] = useState(false);
  const [schemaError, setSchemaError] = useState<string | null>(null);

  const [formData, setFormData] = useState<RunFormDraftData>(createInitialRunFormData());
  const [validationErrors, setValidationErrors] = useState<Partial<Record<keyof RunFormDraftData, string>>>({});
  const [selectedPreset, setSelectedPreset] = useState<Preset>(null);
  const preselectedDatasetHandledRef = useRef<string | null>(null);

  const isUploadSource = Boolean(uploadedFile) && !selectedTrainDataset;
  const activeColumns = isUploadSource ? uploadedColumns : schemaColumns;
  const normalizedInitialTrainDatasetId = initialTrainDatasetId?.trim() ?? '';

  const isDirty =
    Boolean(uploadedFile) ||
    Boolean(formData.targetColumn) ||
    formData.modelFamilies.length > 0 ||
    (selectedTrainDataset?.id ?? '') !== normalizedInitialTrainDatasetId ||
    (selectedTestDataset?.id ?? '') !== '';

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const data = await api.get<Dataset[]>('/datasets');
        setDatasets(data);
        setSampleDatasets(pickDemoDatasets(data));
      } catch {
        setDatasetsError('Failed to load existing datasets');
      } finally {
        setLoadingDatasets(false);
      }
    };

    void fetchDatasets();
  }, []);

  const markComplete = (step: WizardStepId) =>
    setCompletedSteps((prev) => new Set([...prev, step]));

  const buildWizardSteps = (): WizardStep[] =>
    WIZARD_STEP_LABELS.map((step, index) => ({
      ...step,
      completed: completedSteps.has(STEP_ORDER[index]),
    }));

  const navigateToStep = (target: WizardStepId) => {
    const prevIdx = STEP_ORDER.indexOf(prevStepRef.current);
    const nextIdx = STEP_ORDER.indexOf(target);
    directionRef.current = nextIdx > prevIdx ? 'forward' : 'backward';
    prevStepRef.current = target;
    setCurrentStep(target);
  };

  useEffect(() => {
    if (!normalizedInitialTrainDatasetId || loadingDatasets) {
      return;
    }

    if (preselectedDatasetHandledRef.current === normalizedInitialTrainDatasetId) {
      return;
    }

    preselectedDatasetHandledRef.current = normalizedInitialTrainDatasetId;
    const dataset = datasets.find((entry) => entry.id === normalizedInitialTrainDatasetId) ?? null;

    if (!dataset) {
      setUploadError('Preselected dataset could not be found. Choose another dataset to continue.');
      return;
    }

    setUploadError(null);
    setSelectedTrainDataset(dataset);
    setSelectedTestDataset(null);
    setUploadedFile(null);
    setUploadedColumns([]);
    setUploadedRows([]);
    setFormData((prev) => ({
      ...prev,
      trainDatasetId: dataset.id,
      testDatasetId: '',
    }));

    void (async () => {
      const loaded = await fetchSchema(dataset.id);
      if (loaded) {
        markComplete('dataset');
        navigateToStep('configure');
      }
    })();
  }, [normalizedInitialTrainDatasetId, loadingDatasets, datasets]);

  const processFile = async (file: File) => {
    const validationError = validateDatasetUploadFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError(null);

    try {
      const { columns, rows } = await readCsvPreviewFromFile(file, 500);
      setUploadedFile(file);
      setUploadedColumns(columns);
      setUploadedRows(rows);
      setSelectedTrainDataset(null);
      setSelectedTestDataset(null);
      setSchemaColumns([]);
      setSchemaRows([]);
    } catch {
      setUploadError('Failed to parse CSV file');
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) await processFile(file);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const handleUploadAndProceed = async () => {
    if (!uploadedFile) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    try {
      const form = new FormData();
      form.append('file', uploadedFile);
      form.append('name', uploadedFile.name.replace(/\.csv$/i, ''));
      form.append('projectId', 'default');

      const uploaded = await api.uploadWithProgress<DatasetUploadResponse>('/datasets/upload', form, (pct) => {
        setUploadProgress(pct);
      });

      setSelectedTrainDataset({
        id: uploaded.id,
        name: uploaded.name,
        rowCount: uploadedRows.length,
        columnCount: uploadedColumns.length,
        createdAt: new Date().toISOString(),
      });
      setSchemaColumns(uploadedColumns);
      setFormData((prev) => ({ ...prev, trainDatasetId: uploaded.id, testDatasetId: '' }));
      markComplete('dataset');
      navigateToStep('configure');
    } catch {
      setUploadError('Upload failed - please try again');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const fetchSchema = async (datasetId: string): Promise<boolean> => {
    setIsLoadingSchema(true);
    setSchemaError(null);
    setSchemaColumns([]);
    setSchemaRows([]);

    try {
      const data = await api.get<{ columns: string[]; rows?: string[][] }>(
        `/datasets/${datasetId}/schema?preview=true`
      );
      setSchemaColumns(data.columns);
      setSchemaRows(data.rows ?? []);
      return true;
    } catch {
      setSchemaError('Could not load dataset columns');
      return false;
    } finally {
      setIsLoadingSchema(false);
    }
  };

  const handleSelectTrainDataset = (id: string) => {
    const dataset = datasets.find((entry) => entry.id === id) ?? null;
    setSelectedTrainDataset(dataset);
    setUploadedFile(null);
    setUploadedColumns([]);
    setUploadedRows([]);
    setUploadError(null);
    setFormData((prev) => ({ ...prev, trainDatasetId: id, testDatasetId: '' }));
    if (id) {
      void fetchSchema(id);
    } else {
      setSchemaColumns([]);
      setSchemaRows([]);
    }
  };

  const handleSelectTestDataset = (id: string) => {
    const dataset = datasets.find((entry) => entry.id === id) ?? null;
    setSelectedTestDataset(dataset);
    setFormData((prev) => ({ ...prev, testDatasetId: dataset?.id ?? '' }));
  };

  const handleProceedWithExisting = () => {
    if (!selectedTrainDataset) {
      setUploadError('Please select a training dataset');
      return;
    }
    if (isLoadingSchema) {
      setUploadError('Please wait for column list to load');
      return;
    }
    if (schemaError || schemaColumns.length === 0) {
      setUploadError('Dataset columns could not be loaded - try a different dataset');
      return;
    }

    markComplete('dataset');
    navigateToStep('configure');
  };

  const handleSampleDataset = async (dataset: Dataset) => {
    setUploadedFile(null);
    setUploadedColumns([]);
    setUploadedRows([]);
    setSelectedTrainDataset(dataset);
    setSelectedTestDataset(null);
    setFormData((prev) => ({ ...prev, trainDatasetId: dataset.id, testDatasetId: '' }));
    setUploadError(null);

    try {
      const loaded = await fetchSchema(dataset.id);
      if (!loaded) {
        setSchemaError('Could not load demo dataset columns');
        return;
      }
      markComplete('dataset');
      navigateToStep('configure');
    } catch {
      setSchemaError('Could not load demo dataset columns');
    }
  };

  const handleTargetColumnChange = (column: string) => {
    setValidationErrors((prev) => ({ ...prev, targetColumn: undefined }));

    const rows = isUploadSource ? uploadedRows : schemaRows;
    const columns = isUploadSource ? uploadedColumns : schemaColumns;
    const columnIndex = columns.indexOf(column);

    if (rows.length > 0 && columnIndex >= 0) {
      const values = rows.map((row) => row[columnIndex] ?? '');
      const inferredTaskType = inferTaskType(values);
      setFormData((prev) => ({
        ...prev,
        targetColumn: column,
        taskType: inferredTaskType,
        metric: METRICS[inferredTaskType][0],
      }));
      return;
    }

    const fallbackTaskType = inferTaskTypeFromColumnName(column);
    setFormData((prev) => ({
      ...prev,
      targetColumn: column,
      taskType: fallbackTaskType,
      metric: METRICS[fallbackTaskType][0],
    }));
  };

  const validateConfigure = (): boolean => {
    const nextErrors: Partial<Record<keyof RunFormDraftData, string>> = {};
    if (!formData.targetColumn.trim()) nextErrors.targetColumn = 'Target column is required';
    if (activeColumns.length > 0 && !activeColumns.includes(formData.targetColumn)) {
      nextErrors.targetColumn = 'Select a valid column from the dataset';
    }

    setValidationErrors((prev) => ({ ...prev, ...nextErrors }));
    return Object.keys(nextErrors).length === 0;
  };

  const handleConfigureNext = () => {
    if (!validateConfigure()) return;
    markComplete('configure');
    navigateToStep('models');
  };

  const applyPreset = (preset: Exclude<Preset, null>) => {
    setSelectedPreset(preset);
    setValidationErrors((prev) => ({ ...prev, modelFamilies: undefined }));
    setFormData((prev) => ({
      ...prev,
      modelFamilies: [PRESETS[preset].profile],
    }));
  };

  const selectProfile = (profile: RunFormDraftData['modelFamilies'][number]) => {
    setSelectedPreset(null);
    setValidationErrors((prev) => ({ ...prev, modelFamilies: undefined }));
    setFormData((prev) => ({
      ...prev,
      modelFamilies: [profile],
    }));
  };

  const validateModels = (): boolean => {
    if (formData.modelFamilies.length === 0) {
      setValidationErrors((prev) => ({
        ...prev,
        modelFamilies: 'Select one supported ARAMIS profile or pick a preset',
      }));
      return false;
    }
    return true;
  };

  const buildSubmitPayload = (): (SharedRunFormData & ExpertDraftFields) | null => {
    const result = RunFormDataSchema.safeParse(formData);
    if (!result.success) {
      setValidationErrors((prev) => ({
        ...prev,
        ...firstErrorMessage(result),
      }));
      return null;
    }

    const expert: ExpertDraftFields = {};
    if (formData.seed != null) expert.seed = formData.seed;
    if (formData.time_budget_minutes != null) expert.time_budget_minutes = formData.time_budget_minutes;
    if (formData.n_folds != null) expert.n_folds = formData.n_folds;
    if (formData.enable_ensemble != null) expert.enable_ensemble = formData.enable_ensemble;

    return { ...result.data, ...expert };
  };

  const handleLaunch = async () => {
    if (!validateModels()) return;
    const payload = buildSubmitPayload();
    if (!payload) return;

    markComplete('models');
    await onSubmit(payload);
  };

  const handleModelsNext = () => {
    void handleLaunch();
  };

  const rowCount = isUploadSource ? uploadedRows.length : selectedTrainDataset?.rowCount ?? 0;
  const rowFactor = rowCount < 10_000 ? 1 : rowCount < 100_000 ? 2 : 4;
  const selectedProfile = RUN_PROFILE_OPTIONS.find((option) => option.value === formData.modelFamilies[0]);
  const estimatedMin = selectedPreset
    ? Math.round(PRESETS[selectedPreset].estimatedMinutes * rowFactor)
    : selectedProfile
      ? Math.round(selectedProfile.estimatedMinutes * rowFactor)
      : null;

  const wizardSteps = buildWizardSteps();
  const currentIdx = stepIndex(currentStep);
  const summaryDataset = selectedTrainDataset;
  const summaryRows = uploadedFile && !selectedTrainDataset ? uploadedRows.length : summaryDataset?.rowCount;
  const summaryCols = uploadedFile && !selectedTrainDataset ? uploadedColumns.length : summaryDataset?.columnCount;
  const datasetLabel = (summaryDataset?.name ?? uploadedFile?.name) ?? '';
  const showSidebar = currentStep !== 'dataset';

  return (
    <div className="flex gap-8">
      <div className="hidden w-52 shrink-0 lg:block">
        <div className="sticky top-24">
          <WizardStepper
            steps={wizardSteps}
            currentStep={currentIdx}
            onStepClick={(index) => {
              if (completedSteps.has(STEP_ORDER[index])) navigateToStep(STEP_ORDER[index]);
            }}
          />
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className={showSidebar ? 'grid gap-8 lg:grid-cols-3' : ''}>
          <div className={showSidebar ? 'lg:col-span-2' : ''}>
            <StepTransition stepKey={currentStep} direction={directionRef.current}>
              {currentStep === 'dataset' && (
                <DatasetStep
                  uploadedFile={uploadedFile}
                  uploadedColumns={uploadedColumns}
                  uploadedRows={uploadedRows}
                  isUploading={isUploading}
                  uploadProgress={uploadProgress}
                  uploadError={uploadError}
                  isDragging={isDragging}
                  datasets={datasets}
                  loadingDatasets={loadingDatasets}
                  datasetsError={datasetsError}
                  sampleDatasets={sampleDatasets}
                  selectedTrainDataset={selectedTrainDataset}
                  selectedTestDataset={selectedTestDataset}
                  isLoadingSchema={isLoadingSchema}
                  schemaError={schemaError}
                  schemaColumns={schemaColumns}
                  onFileChange={handleFileChange}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragEnter={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                      setIsDragging(false);
                    }
                  }}
                  onDrop={handleDrop}
                  onUploadAndProceed={handleUploadAndProceed}
                  onSelectTrainDataset={handleSelectTrainDataset}
                  onSelectTestDataset={handleSelectTestDataset}
                  onProceedWithExisting={handleProceedWithExisting}
                  onSampleDataset={handleSampleDataset}
                  onDismissUploadError={() => setUploadError(null)}
                />
              )}

              {currentStep === 'configure' && (
                <ConfigureStep
                  formData={formData}
                  activeColumns={activeColumns}
                  validationErrors={validationErrors}
                  datasetLabel={datasetLabel}
                  isLoading={isLoading}
                  onTargetColumnChange={handleTargetColumnChange}
                  onMetricChange={(metric) => setFormData((prev) => ({ ...prev, metric }))}
                  onBack={() => navigateToStep('dataset')}
                  onNext={handleConfigureNext}
                />
              )}

              {currentStep === 'models' && (
                <ModelsStep
                  formData={formData}
                  selectedPreset={selectedPreset}
                  validationErrors={validationErrors}
                  error={error}
                  isLoading={isLoading}
                  onApplyPreset={applyPreset}
                  onSelectProfile={selectProfile}
                  onExpertChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
                  onBack={() => navigateToStep('configure')}
                  onNext={handleModelsNext}
                />
              )}
            </StepTransition>
          </div>

          {showSidebar && (
            <div className="lg:col-span-1">
              <RunSummaryPanel
                datasetName={datasetLabel || undefined}
                rowCount={summaryRows}
                columnCount={summaryCols}
                targetColumn={formData.targetColumn || undefined}
                taskType={formData.taskType}
                metric={formData.metric}
                modelFamilies={formData.modelFamilies}
                estimatedDurationMinutes={estimatedMin}
                onBack={currentStep === 'configure' ? () => navigateToStep('dataset') : () => navigateToStep('configure')}
                onLaunch={currentStep === 'models' ? handleLaunch : undefined}
                isLaunching={isLoading}
                canLaunch={formData.modelFamilies.length > 0 && !isLoading}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
