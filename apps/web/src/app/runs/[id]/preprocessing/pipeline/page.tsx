// SURFACE [S27] — Preprocessing Pipeline Flowchart | Criterion addressed: 1, 2, 3
// Visual flowchart of the preprocessing pipeline nodes.
// Ported from preprocessing_pipeline_flowchart Stitch reference (HTML/CSS layout).
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { DemoNotice } from '@/components/DemoNotice';

// ── Pipeline node definitions ───────────────────────────────────────────────

interface PipelineNode {
  id: string;
  label: string;
  icon: string;
  iconFill?: boolean;
  status: 'COMPLETED' | 'ACTIVE' | 'QUEUED';
  progress?: number;
}

const PIPELINE_NODES: PipelineNode[] = [
  { id: 'ingestion', label: 'Data Ingestion', icon: 'database', iconFill: true, status: 'COMPLETED' },
  { id: 'cleaning', label: 'Data Cleaning', icon: 'cleaning_services', iconFill: true, status: 'COMPLETED' },
  { id: 'feature_eng', label: 'Feature Engineering', icon: 'auto_awesome', iconFill: true, status: 'COMPLETED' },
  { id: 'cat_encoding', label: 'Categorical Encoding', icon: 'category', status: 'COMPLETED' },
  { id: 'num_scaling', label: 'Numerical Scaling', icon: 'straighten', status: 'COMPLETED' },
  { id: 'balancing', label: 'Class Balancing', icon: 'balance', status: 'COMPLETED' },
];

function nodeStatusColor(status: PipelineNode['status']): {
  border: string; bg: string; text: string; badge: string; badgeText: string; progress: string;
} {
  switch (status) {
    case 'COMPLETED':
      return { border: 'border-tertiary/30 hover:border-tertiary', bg: 'bg-surface-container-high', text: 'text-tertiary', badge: 'bg-tertiary/10', badgeText: 'text-tertiary', progress: 'bg-tertiary w-full' };
    case 'ACTIVE':
      return { border: 'border-2 border-primary shadow-[0_0_30px_-5px_rgba(67,97,238,0.4)]', bg: 'bg-surface-container-highest', text: 'text-primary', badge: '', badgeText: 'text-primary-container', progress: 'bg-primary' };
    case 'QUEUED':
    default:
      return { border: 'border-outline-variant/30 hover:border-primary/50', bg: 'bg-surface-container-low', text: 'text-outline', badge: 'bg-surface-variant', badgeText: 'text-outline-variant', progress: '' };
  }
}

export default function PipelineFlowchartPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  const [run, setRun] = useState<Run | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rawRun, res] = await Promise.all([
        api.get<Record<string, unknown>>(`/runs/detail/${runId}`),
        api.get<Results>(`/runs/${runId}/results`),
      ]);
      setRun(mapRun(rawRun));
      setResults(res);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? 'Failed to load pipeline data');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `Pipeline · Preprocessing · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Pipeline Flowchart · ARAMIS';
  }, [run]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-16 w-full" />
          <SkeletonBlock className="h-[60vh] w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Pipeline Unavailable" message={error} onRetry={fetchData} />
        </div>
      </div>
    );
  }

  if (!run || !results) return null;

  if (run.status !== 'COMPLETED') {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full text-center space-y-4">
          <span className="material-symbols-outlined text-5xl text-on-surface-variant/40" aria-hidden="true">hourglass_empty</span>
          <h2 className="text-xl font-bold font-headline text-on-surface">Run Not Completed</h2>
          <p className="text-on-surface-variant text-sm">Pipeline flowchart is available only after the run completes.</p>
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  // For a completed run, mark all nodes as COMPLETED
  const nodes: PipelineNode[] = PIPELINE_NODES.map((n) => ({
    ...n,
    status: 'COMPLETED' as const,
    progress: 100,
  }));

  // If classification, include balancing node; otherwise exclude it
  const visibleNodes = run.taskType === 'classification'
    ? nodes
    : nodes.filter((n) => n.id !== 'balancing');

  // Split for parallel display: cat_encoding + num_scaling are parallel
  const linearBefore = visibleNodes.filter((n) => !['cat_encoding', 'num_scaling', 'balancing'].includes(n.id));
  const parallelNodes = visibleNodes.filter((n) => ['cat_encoding', 'num_scaling'].includes(n.id));
  const afterParallel = visibleNodes.filter((n) => n.id === 'balancing');

  const topFeatures = results.top_features ?? [];

  // Build active node info panel from top feature data
  const feEngNode = nodes.find((n) => n.id === 'feature_eng');
  const uplift = (results.best_score != null && results.baseline_score != null)
    ? ((results.best_score - results.baseline_score) / Math.abs(results.baseline_score || 1)) * 100
    : null;

  return (
    <div id="main-content" className="min-h-screen relative overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 50%, #1e1f26 0%, #111319 100%)' }}>
      {/* Background decorative elements */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-container/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-tertiary/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(#ffffff05 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      </div>

      {/* Header */}
      <div className="relative z-10 px-8 pt-8">
        <div className="flex items-center gap-3 mb-2">
          <Link
            href={`/runs/${runId}/preprocessing`}
            className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
            aria-label="Back to preprocessing"
          >
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
          </Link>
          <div>
            <h1 className="text-3xl font-headline font-extrabold tracking-tight text-on-surface">Preprocessing Workflow</h1>
            <p className="text-on-surface-variant text-sm opacity-80">
              Data transformation lifecycle &middot; Run {run.id.slice(0, 12)}
            </p>
          </div>
        </div>
        <DemoNotice
          tone="proxy"
          title="Schematic representation"
          message="Node statuses reflect the run's final outcome. Real-time per-step phase tracking is not yet wired — all preprocessing steps completed successfully for this run."
          className="mt-4"
        />
      </div>

      {/* Info Popover (right side) */}
      {feEngNode && (
        <div className="absolute right-8 top-24 w-80 backdrop-blur-xl bg-surface-container-high/40 border border-outline-variant/15 rounded-xl p-6 z-30 shadow-[0_40px_40px_-5px_rgba(0,0,0,0.3)]">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1 block">Highlighted Node</span>
              <h2 className="text-xl font-headline font-bold text-on-surface">Feature Engineering</h2>
            </div>
            <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">auto_awesome</span>
          </div>
          <div className="space-y-4">
            <div className="bg-surface-container-low p-3 rounded-lg border border-outline-variant/10">
              <p className="text-on-surface-variant text-xs mb-1">Impact Score</p>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-mono font-bold text-tertiary">
                  {uplift != null ? `${uplift >= 0 ? '+' : ''}${uplift.toFixed(1)}%` : '--'}
                </span>
                <span className="text-[10px] text-tertiary/60">vs baseline</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-container-low p-3 rounded-lg border border-outline-variant/10">
                <p className="text-on-surface-variant text-[10px] mb-1">Top Features</p>
                <p className="text-lg font-mono font-bold text-on-surface">{topFeatures.length}</p>
              </div>
              <div className="bg-surface-container-low p-3 rounded-lg border border-outline-variant/10">
                <p className="text-on-surface-variant text-[10px] mb-1">Metric</p>
                <p className="text-lg font-mono font-bold text-on-surface">{run.metric}</p>
              </div>
            </div>
            {topFeatures.length > 0 && (
              <div>
                <p className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest mb-2">Top Feature</p>
                <div className="bg-surface-container-lowest p-3 rounded-lg font-mono text-[11px] text-primary/80 border border-outline-variant/10">
                  {topFeatures[0].name} (delta: {Math.abs(topFeatures[0].delta_cv).toFixed(4)})
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Flowchart Canvas */}
      <div className="relative z-10 h-[calc(100vh-120px)] w-full flex items-center justify-center overflow-auto px-20 py-16">
        <div className="flex items-center gap-16">
          {/* Linear nodes (Ingestion → Cleaning → Feature Eng) */}
          {linearBefore.map((node, idx) => (
            <FlowchartNode key={node.id} node={node} showConnector={idx < linearBefore.length - 1 || parallelNodes.length > 0} />
          ))}

          {/* Parallel split: Categorical + Numerical */}
          {parallelNodes.length > 0 && (
            <div className="flex flex-col gap-8">
              {parallelNodes.map((node) => (
                <FlowchartNode key={node.id} node={node} showConnector={afterParallel.length > 0} />
              ))}
            </div>
          )}

          {/* After parallel: Class Balancing */}
          {afterParallel.map((node) => (
            <FlowchartNode key={node.id} node={node} showConnector={false} />
          ))}
        </div>
      </div>

      {/* Canvas Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-surface-container-high/80 backdrop-blur-md px-6 py-3 rounded-2xl border border-outline-variant/20 z-30">
        <Link
          href={`/runs/${runId}/preprocessing`}
          className="flex items-center gap-2 text-xs font-bold text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>
          Preprocessing Details
        </Link>
        <div className="h-6 w-[1px] bg-outline-variant/30" />
        <span className="text-xs font-mono text-outline-variant">
          {visibleNodes.length} nodes &middot; All completed
        </span>
      </div>

      {/* Mini-Map */}
      <div className="absolute bottom-8 right-8 w-40 h-24 bg-surface-container-lowest/50 border border-outline-variant/20 rounded-lg overflow-hidden z-30">
        <div className="absolute inset-0 opacity-30 flex items-center justify-center">
          <div className="w-24 h-[1px] bg-primary" />
          <div className="absolute w-2 h-2 rounded-full bg-primary" />
        </div>
        <div className="absolute top-1 right-1">
          <span className="text-[8px] font-bold text-outline-variant px-1 uppercase">Nav Map</span>
        </div>
      </div>
    </div>
  );
}

// ── Flowchart Node Component ────────────────────────────────────────────────

function FlowchartNode({ node, showConnector }: { node: PipelineNode; showConnector: boolean }) {
  const colors = nodeStatusColor(node.status);
  const isActive = node.status === 'ACTIVE';
  const isCompleted = node.status === 'COMPLETED';

  return (
    <div className="relative group">
      <div className={`w-48 h-32 rounded-xl border p-5 flex flex-col justify-between transition-all group-hover:-translate-y-1 ${colors.border} ${colors.bg} ${isActive ? '' : ''}`}>
        <div className="flex justify-between items-start">
          <span
            className={`material-symbols-outlined ${colors.text}`}
            style={node.iconFill ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            {node.icon}
          </span>
          {isCompleted && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${colors.badge} ${colors.badgeText} font-bold`}>COMPLETED</span>
          )}
          {isActive && (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
          )}
          {node.status === 'QUEUED' && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${colors.badge} ${colors.badgeText} font-bold`}>QUEUED</span>
          )}
        </div>
        <h4 className={`text-sm font-headline font-bold ${isCompleted || isActive ? 'text-on-surface' : 'text-on-surface-variant'}`}>
          {node.label}
        </h4>
        <div className="w-full h-1 bg-surface-container-lowest rounded-full overflow-hidden">
          {(isCompleted || isActive) && (
            <div className={`h-full rounded-full ${colors.progress}`} style={isActive && node.progress != null ? { width: `${node.progress}%` } : undefined} />
          )}
        </div>
      </div>

      {/* Connector */}
      {showConnector && (
        <div className={`absolute top-1/2 -right-16 w-16 h-[2px] ${isCompleted ? 'bg-tertiary' : isActive ? 'bg-primary/20 overflow-hidden' : 'bg-outline-variant/20'}`}>
          {isActive && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary to-transparent w-full h-full -translate-x-full animate-[flow_2s_infinite]" />
          )}
        </div>
      )}
    </div>
  );
}

