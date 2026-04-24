// SURFACE [S30] — Dataset Detail (Analytics + Data Explorer) | Criterion addressed: 1, 2, 3
// Tabbed view: Analytics tab shows column statistics & distributions,
// Data Explorer tab shows a scrollable preview table of the first ~200 rows.
// Ported from Stitch dataset_detail_analytics_view & dataset_detail_customer_behavior.
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api/client';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';

// ── Types ────────────────────────────────────────────────────────────────────

interface DatasetMeta {
  id: string;
  name: string;
  rowCount: number;
  columnCount: number;
  createdAt: string;
}

interface SchemaPreview {
  id: string;
  name: string;
  columns: string[];
  rows: string[][];
}

type TabId = 'analytics' | 'explorer';

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Classify a column by sampling its values. */
function inferColumnType(values: string[]): 'numeric' | 'categorical' | 'text' | 'datetime' {
  const sample = values.filter((v) => v.trim() !== '').slice(0, 100);
  if (sample.length === 0) return 'text';

  const numericCount = sample.filter((v) => !isNaN(Number(v)) && v.trim() !== '').length;
  if (numericCount / sample.length > 0.85) return 'numeric';

  const dateCount = sample.filter((v) => !isNaN(Date.parse(v)) && v.length > 6).length;
  if (dateCount / sample.length > 0.85) return 'datetime';

  const uniqueRatio = new Set(sample).size / sample.length;
  if (uniqueRatio < 0.3) return 'categorical';

  return 'text';
}

interface ColumnStats {
  name: string;
  type: 'numeric' | 'categorical' | 'text' | 'datetime';
  nonNull: number;
  nullPct: number;
  unique: number;
  // Numeric-only
  mean?: number;
  std?: number;
  min?: number;
  max?: number;
  // Categorical-only
  topValues?: { value: string; count: number }[];
}

function computeColumnStats(
  colIndex: number,
  colName: string,
  rows: string[][]
): ColumnStats {
  const values = rows.map((r) => r[colIndex] ?? '');
  const nonEmpty = values.filter((v) => v.trim() !== '');
  const nullCount = values.length - nonEmpty.length;
  const nullPct = values.length > 0 ? (nullCount / values.length) * 100 : 0;
  const unique = new Set(nonEmpty).size;
  const type = inferColumnType(values);

  const base: ColumnStats = { name: colName, type, nonNull: nonEmpty.length, nullPct, unique };

  if (type === 'numeric') {
    const nums = nonEmpty.map(Number).filter((n) => !isNaN(n));
    if (nums.length > 0) {
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
      base.mean = mean;
      base.std = Math.sqrt(variance);
      base.min = Math.min(...nums);
      base.max = Math.max(...nums);
    }
  }

  if (type === 'categorical') {
    const counts: Record<string, number> = {};
    nonEmpty.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
    base.topValues = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([value, count]) => ({ value, count }));
  }

  return base;
}

const TYPE_ICONS: Record<string, string> = {
  numeric: 'tag',
  categorical: 'category',
  text: 'text_fields',
  datetime: 'calendar_today',
};

const TYPE_COLORS: Record<string, string> = {
  numeric: 'text-primary bg-primary/10 border-primary/20',
  categorical: 'text-tertiary bg-tertiary/10 border-tertiary/20',
  text: 'text-on-surface-variant bg-surface-container-highest border-outline-variant/20',
  datetime: 'text-secondary bg-secondary/10 border-secondary/20',
};

// ── Component ────────────────────────────────────────────────────────────────

export default function DatasetDetailPage() {
  const params = useParams<{ id: string }>();
  const datasetId = params.id;
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  const [meta, setMeta] = useState<DatasetMeta | null>(null);
  const [preview, setPreview] = useState<SchemaPreview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('analytics');
const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [dataset, schema] = await Promise.all([
        api.get<DatasetMeta>(`/datasets/${datasetId}`),
        api.get<SchemaPreview>(`/datasets/${datasetId}/schema?preview=true`),
      ]);
      setMeta(dataset);
      setPreview(schema);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? 'Failed to load dataset');
    } finally {
      setIsLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = meta
      ? `${meta.name} · Dataset · ARAMIS`
      : 'Dataset Detail · ARAMIS';
  }, [meta]);

  // ── Derived analytics ──────────────────────────────────────────────────────

  const columnStats = useMemo(() => {
    if (!preview || preview.columns.length === 0) return [];
    return preview.columns.map((col, i) => computeColumnStats(i, col, preview.rows));
  }, [preview]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { numeric: 0, categorical: 0, text: 0, datetime: 0 };
    columnStats.forEach((c) => { counts[c.type] = (counts[c.type] || 0) + 1; });
    return counts;
  }, [columnStats]);

  const overallNullPct = useMemo(() => {
    if (columnStats.length === 0) return 0;
    return columnStats.reduce((sum, c) => sum + c.nullPct, 0) / columnStats.length;
  }, [columnStats]);

  // ── Loading / Error states ─────────────────────────────────────────────────

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-28 w-full" />
          <SkeletonBlock className="h-12 w-80" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <SkeletonBlock key={i} className="h-32" />)}
          </div>
          <SkeletonBlock className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Dataset Unavailable" message={error} onRetry={fetchData} />
          <div className="mt-4 text-center">
            <Link href="/datasets" className="text-primary font-semibold text-sm hover:underline">
              Back to Datasets
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!meta || !preview) return null;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* ─── Header ─────────────────────────────────────────────────────── */}
        <header className="mb-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-3 mb-6">
            <Link
              href="/datasets"
              className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
              aria-label="Back to datasets"
            >
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            </Link>
            <div className="flex items-center gap-2 text-xs text-on-surface-variant/40 font-mono">
              <Link href="/datasets" className="hover:text-on-surface-variant transition-colors">Datasets</Link>
              <span>/</span>
              <span className="text-on-surface-variant">{meta.name}</span>
            </div>
          </div>

          {/* Title Row */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-3xl" aria-hidden="true">description</span>
                </div>
                <div>
                  <h1 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface">{meta.name}</h1>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-tertiary/10 text-tertiary text-[10px] font-bold uppercase tracking-widest border border-tertiary/20">
                      CSV
                    </span>
                    <span className="text-xs text-on-surface-variant/50 font-mono">
                      Uploaded {formatDate(meta.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <a
                href={`${api.baseUrl}/datasets/${datasetId}/download`}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-container-low border border-outline-variant/10 text-on-surface-variant rounded-xl text-sm font-bold hover:bg-surface-container hover:text-on-surface transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">download</span>
                Download
              </a>
              <Link
                href={`/runs/create?datasetId=${datasetId}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-sm hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">rocket_launch</span>
                Use in New Run
              </Link>
            </div>
          </div>
        </header>

        {/* ─── KPI Cards ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-surface-container-low rounded-xl p-5">
            <p className="text-on-surface-variant/50 text-[10px] uppercase tracking-widest font-bold mb-1">Rows</p>
            <p className="text-2xl font-extrabold font-headline text-on-surface">{meta.rowCount.toLocaleString()}</p>
          </div>
          <div className="bg-surface-container-low rounded-xl p-5">
            <p className="text-on-surface-variant/50 text-[10px] uppercase tracking-widest font-bold mb-1">Columns</p>
            <p className="text-2xl font-extrabold font-headline text-on-surface">{meta.columnCount}</p>
          </div>
          <div className="bg-surface-container-low rounded-xl p-5">
            <p className="text-on-surface-variant/50 text-[10px] uppercase tracking-widest font-bold mb-1">Missing Data</p>
            <p className={`text-2xl font-extrabold font-headline ${overallNullPct > 10 ? 'text-error' : overallNullPct > 2 ? 'text-tertiary' : 'text-on-surface'}`}>
              {overallNullPct.toFixed(1)}%
            </p>
          </div>
          <div className="bg-surface-container-low rounded-xl p-5">
            <p className="text-on-surface-variant/50 text-[10px] uppercase tracking-widest font-bold mb-1">Preview Rows</p>
            <p className="text-2xl font-extrabold font-headline text-on-surface">{preview.rows.length}</p>
          </div>
        </div>

        {/* ─── Tab Bar ────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-xl mb-8 w-fit">
          {([
            { id: 'analytics' as TabId, label: 'Analytics', icon: 'insights' },
            { id: 'explorer' as TabId, label: 'Data Explorer', icon: 'table_chart' },
          ]).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-surface-container-highest text-on-surface shadow-sm'
                  : 'text-on-surface-variant/50 hover:text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ─── Analytics Tab ──────────────────────────────────────────────── */}
        {activeTab === 'analytics' && (
          <div className="space-y-8">

            {/* Column Type Distribution */}
            <div className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/10">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold font-headline text-on-surface">Column Type Distribution</h2>
                <span className="text-xs text-on-surface-variant/40 font-mono uppercase tracking-wider">
                  {preview.columns.length} total columns
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(typeCounts).map(([type, count]) => (
                  <div key={type} className={`p-4 rounded-xl border ${TYPE_COLORS[type]}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="material-symbols-outlined text-lg" aria-hidden="true">{TYPE_ICONS[type]}</span>
                      <span className="text-xs font-bold uppercase tracking-widest">{type}</span>
                    </div>
                    <p className="text-3xl font-extrabold font-headline">{count}</p>
                  </div>
                ))}
              </div>

              {/* Type bar */}
              {preview.columns.length > 0 && (
                <div className="mt-6 flex h-2.5 rounded-full overflow-hidden bg-surface-container-highest">
                  {typeCounts.numeric > 0 && (
                    <div className="bg-primary h-full" style={{ width: `${(typeCounts.numeric / preview.columns.length) * 100}%` }} title={`Numeric: ${typeCounts.numeric}`} />
                  )}
                  {typeCounts.categorical > 0 && (
                    <div className="bg-tertiary h-full" style={{ width: `${(typeCounts.categorical / preview.columns.length) * 100}%` }} title={`Categorical: ${typeCounts.categorical}`} />
                  )}
                  {typeCounts.datetime > 0 && (
                    <div className="bg-secondary h-full" style={{ width: `${(typeCounts.datetime / preview.columns.length) * 100}%` }} title={`Datetime: ${typeCounts.datetime}`} />
                  )}
                  {typeCounts.text > 0 && (
                    <div className="bg-on-surface-variant/30 h-full" style={{ width: `${(typeCounts.text / preview.columns.length) * 100}%` }} title={`Text: ${typeCounts.text}`} />
                  )}
                </div>
              )}
            </div>

            {/* Per-Column Statistics */}
            <div className="bg-surface-container-low/60 backdrop-blur-xl rounded-2xl overflow-hidden border border-outline-variant/10 shadow-2xl">
              <div className="px-8 py-6 border-b border-outline-variant/10">
                <h2 className="text-xl font-bold font-headline text-on-surface">Column Statistics</h2>
                <p className="text-xs text-on-surface-variant/50 mt-1">
                  Computed from the first {preview.rows.length} rows of data.
                </p>
              </div>

              {columnStats.length === 0 ? (
                <div className="p-8 text-on-surface-variant text-sm">No column data available.</div>
              ) : (
                <div className="divide-y divide-outline-variant/5">
                  {columnStats.map((col) => (
                    <div key={col.name} className="px-8 py-5 hover:bg-surface-bright/50 transition-colors">
                      <div className="flex items-start justify-between gap-6">
                        {/* Left: Column info */}
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${TYPE_COLORS[col.type]}`}>
                            <span className="material-symbols-outlined text-sm" aria-hidden="true">{TYPE_ICONS[col.type]}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-on-surface text-sm truncate">{col.name}</p>
                            <div className="flex items-center gap-3 mt-0.5">
                              <span className="text-[10px] text-on-surface-variant/50 uppercase font-bold tracking-widest">{col.type}</span>
                              <span className="text-[10px] text-on-surface-variant/30">&middot;</span>
                              <span className="text-[10px] text-on-surface-variant/50 font-mono">{col.unique} unique</span>
                              {col.nullPct > 0 && (
                                <>
                                  <span className="text-[10px] text-on-surface-variant/30">&middot;</span>
                                  <span className={`text-[10px] font-mono font-bold ${col.nullPct > 10 ? 'text-error' : 'text-on-surface-variant/50'}`}>
                                    {col.nullPct.toFixed(1)}% null
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Type-specific detail */}
                        <div className="flex-shrink-0 text-right">
                          {col.type === 'numeric' && col.mean != null && (
                            <div className="flex items-center gap-6">
                              <div>
                                <p className="text-[9px] text-on-surface-variant/40 uppercase font-bold">Mean</p>
                                <p className="text-sm font-mono text-on-surface">{col.mean.toFixed(2)}</p>
                              </div>
                              <div>
                                <p className="text-[9px] text-on-surface-variant/40 uppercase font-bold">Std</p>
                                <p className="text-sm font-mono text-on-surface">{col.std?.toFixed(2)}</p>
                              </div>
                              <div>
                                <p className="text-[9px] text-on-surface-variant/40 uppercase font-bold">Range</p>
                                <p className="text-sm font-mono text-on-surface">{col.min?.toFixed(1)} – {col.max?.toFixed(1)}</p>
                              </div>
                            </div>
                          )}
                          {col.type === 'categorical' && col.topValues && col.topValues.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap justify-end">
                              {col.topValues.slice(0, 3).map((tv) => (
                                <span key={tv.value} className="px-2 py-0.5 bg-surface-container-highest rounded text-[10px] font-mono text-on-surface-variant" title={`${tv.value}: ${tv.count}`}>
                                  {tv.value.length > 12 ? `${tv.value.slice(0, 12)}…` : tv.value}
                                  <span className="text-on-surface-variant/30 ml-1">({tv.count})</span>
                                </span>
                              ))}
                              {col.topValues.length > 3 && (
                                <span className="text-[10px] text-on-surface-variant/40">+{col.topValues.length - 3}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Null bar */}
                      {col.nullPct > 0 && (
                        <div className="mt-3 ml-[52px]">
                          <div className="w-full max-w-xs h-1 bg-surface-container-highest rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${col.nullPct > 10 ? 'bg-error/60' : 'bg-on-surface-variant/20'}`}
                              style={{ width: `${Math.min(col.nullPct, 100)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="px-8 py-4 border-t border-outline-variant/10 bg-surface-container-low/50">
                <p className="text-xs text-on-surface-variant font-medium">
                  <span className="text-on-surface font-bold">{columnStats.length}</span> columns analyzed from <span className="text-on-surface font-bold">{preview.rows.length}</span> sample rows
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ─── Data Explorer Tab ──────────────────────────────────────────── */}
        {activeTab === 'explorer' && (
          <div className="space-y-4">
            {preview.rows.length === 0 ? (
              <div className="bg-surface-container-low rounded-2xl p-12 text-center border border-outline-variant/10">
                <span className="material-symbols-outlined text-5xl text-on-surface-variant/30 mb-4 block" aria-hidden="true">table_rows</span>
                <h3 className="text-xl font-bold font-headline text-on-surface mb-2">Preview Not Available</h3>
                <p className="text-on-surface-variant text-sm max-w-sm mx-auto">
                  No preview rows could be loaded for this dataset. The file may be empty or malformed.
                </p>
              </div>
            ) : (
              <div className="bg-surface-container-low/60 backdrop-blur-xl rounded-2xl overflow-hidden border border-outline-variant/10 shadow-2xl">
                <div className="px-8 py-5 border-b border-outline-variant/10 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold font-headline text-on-surface">Data Preview</h2>
                    <p className="text-xs text-on-surface-variant/50 mt-0.5">
                      Showing first {preview.rows.length} of {meta.rowCount.toLocaleString()} rows
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-on-surface-variant/40 font-mono">
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">info</span>
                    Scroll horizontally to view all columns
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left whitespace-nowrap">
                    <thead>
                      <tr className="border-b border-outline-variant/10">
                        <th className="px-4 py-3 text-[10px] uppercase tracking-[0.2em] font-bold text-on-surface-variant/50 bg-surface-container-low sticky left-0 z-10 w-12">
                          #
                        </th>
                        {preview.columns.map((col, i) => {
                          const stat = columnStats[i];
                          return (
                            <th key={col} className="px-4 py-3 text-[10px] uppercase tracking-[0.15em] font-bold text-on-surface-variant/50 bg-surface-container-low">
                              <div className="flex items-center gap-1.5">
                                {stat && (
                                  <span className={`material-symbols-outlined text-xs ${TYPE_COLORS[stat.type].split(' ')[0]}`} aria-hidden="true">
                                    {TYPE_ICONS[stat.type]}
                                  </span>
                                )}
                                {col}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((row, rowIdx) => (
                        <tr key={rowIdx} className="border-b border-outline-variant/5 hover:bg-surface-bright/30 transition-colors">
                          <td className="px-4 py-2.5 text-[10px] font-mono text-on-surface-variant/30 bg-surface-container-low sticky left-0 z-10">
                            {rowIdx + 1}
                          </td>
                          {row.map((cell, colIdx) => (
                            <td key={colIdx} className="px-4 py-2.5 text-xs text-on-surface font-mono max-w-[200px] truncate" title={cell}>
                              {cell.trim() === '' ? (
                                <span className="text-on-surface-variant/20 italic">null</span>
                              ) : cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="px-8 py-4 border-t border-outline-variant/10 bg-surface-container-low/50 flex items-center justify-between">
                  <p className="text-xs text-on-surface-variant font-medium">
                    Showing <span className="text-on-surface font-bold">{preview.rows.length}</span> rows &times; <span className="text-on-surface font-bold">{preview.columns.length}</span> columns
                  </p>
                  <a
                    href={`${api.baseUrl}/datasets/${datasetId}/download`}
                    className="flex items-center gap-1.5 text-primary text-xs font-bold hover:underline"
                  >
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">download</span>
                    Download Full CSV
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── Footer ─────────────────────────────────────────────────────── */}
        <div className="mt-10 flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href="/datasets" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>All Datasets
          </Link>
          <span className="text-on-surface-variant/30">&middot;</span>
          <Link href={`/runs/create?datasetId=${datasetId}`} className="text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            Use in New Run
          </Link>
        </div>
      </div>
    </div>
  );
}

