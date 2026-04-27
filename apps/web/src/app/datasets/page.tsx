// SURFACE [S28] — Dataset File Browser | Criterion addressed: 1, 2, 3
// Lists all uploaded datasets with search, grid/list toggle, multi-select,
// and navigation to upload. Ported from Stitch file_browser_interface design.
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api/client';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Dataset {
  id: string;
  name: string;
  rowCount: number;
  columnCount: number;
  createdAt: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatSize(rows: number, cols: number): string {
  return `${rows.toLocaleString()} rows · ${cols} cols`;
}

export default function DatasetsPage() {
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [deletingDatasetId, setDeletingDatasetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteConfirm = async () => {
    if (!deletingDatasetId || isDeleting) return;
    setIsDeleting(true);
    try {
      await api.delete(`/datasets/${deletingDatasetId}`);
      setDatasets((prev) => prev.filter((d) => d.id !== deletingDatasetId));
      toast.success('Dataset deleted');
    } catch (err: unknown) {
      toast.error((err as { message?: string })?.message ?? 'Failed to delete dataset');
    } finally {
      setIsDeleting(false);
      setDeletingDatasetId(null);
    }
  };
const fetchDatasets = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<Dataset[]>('/datasets');
      setDatasets(data);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? 'Failed to load datasets');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchDatasets();
  }, [isAuthLoading, isAuthenticated, fetchDatasets]);

  useEffect(() => {
    document.title = 'Datasets · ARAMIS';
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return datasets;
    const q = search.toLowerCase();
    return datasets.filter((d) => d.name.toLowerCase().includes(q));
  }, [datasets, search]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-20 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <SkeletonBlock key={i} className="h-48" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Datasets Unavailable" message={error} onRetry={fetchDatasets} />
        </div>
      </div>
    );
  }

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* Header */}
        <div className="mb-10 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl font-extrabold font-headline tracking-tight text-on-surface">Datasets</h1>
            <p className="text-on-surface-variant/70 text-lg max-w-2xl font-light">
              Browse, search, and manage your uploaded CSV datasets.
            </p>
          </div>
          <Link
            href="/datasets/upload"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-xl font-bold text-sm hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">upload_file</span>
            Upload Dataset
          </Link>
        </div>

        {/* Toolbar */}
        <div className="mb-6 flex flex-col md:flex-row items-start md:items-center gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-lg" aria-hidden="true">search</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search datasets..."
              className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low border border-outline-variant/10 rounded-xl text-on-surface text-sm placeholder:text-on-surface-variant/40 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            />
          </div>

          <div className="flex items-center gap-3">
            {/* View toggle */}
            <div className="flex bg-surface-container-low rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-surface-container-highest text-on-surface' : 'text-on-surface-variant/40 hover:text-on-surface-variant'}`}
                aria-label="Grid view"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">grid_view</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-surface-container-highest text-on-surface' : 'text-on-surface-variant/40 hover:text-on-surface-variant'}`}
                aria-label="List view"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">view_list</span>
              </button>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-surface-container-low flex items-center justify-center">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant/30" aria-hidden="true">
                {datasets.length === 0 ? 'folder_off' : 'search_off'}
              </span>
            </div>
            <h3 className="text-xl font-bold font-headline text-on-surface">
              {datasets.length === 0 ? 'No datasets yet' : 'No results found'}
            </h3>
            <p className="text-on-surface-variant text-sm max-w-xs">
              {datasets.length === 0
                ? 'Upload your first CSV dataset to get started with ARAMIS.'
                : `No datasets match "${search}". Try a different search term.`}
            </p>
            {datasets.length === 0 && (
              <Link
                href="/datasets/upload"
                className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline"
              >
                <span className="material-symbols-outlined text-sm" aria-hidden="true">upload_file</span>
                Upload Dataset
              </Link>
            )}
          </div>
        )}

        {/* Grid View */}
        {filtered.length > 0 && viewMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((d) => {
              return (
                <div
                  key={d.id}
                  className="group relative bg-surface-container-low rounded-2xl p-6 border border-outline-variant/10 transition-all hover:bg-surface-container hover:shadow-xl"
                >
                  <div className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-surface-container-highest/70 text-on-surface-variant/50 flex items-center justify-center">
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">open_in_new</span>
                  </div>

                  {/* Icon */}
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-primary text-2xl" aria-hidden="true">description</span>
                  </div>

                  {/* Info */}
                  <h3 className="text-base font-bold font-headline text-on-surface mb-1 truncate pr-8" title={d.name}>
                    {d.name}
                  </h3>
                  <p className="text-xs text-on-surface-variant/60 font-mono mb-4">
                    {formatSize(d.rowCount, d.columnCount)}
                  </p>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-4 border-t border-outline-variant/10">
                    <span className="text-[10px] text-on-surface-variant/40 font-mono">{formatDate(d.createdAt)}</span>
                    <div className="flex gap-1">
                      <Link
                        href={`/datasets/${d.id}`}
                        className="p-1.5 rounded-lg text-on-surface-variant/50 hover:text-on-surface hover:bg-surface-container-highest transition-all"
                        title="Open dataset"
                      >
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">visibility</span>
                      </Link>
                      <a
                        href={`${api.baseUrl}/datasets/${d.id}/download`}
                        className="p-1.5 rounded-lg text-on-surface-variant/40 hover:text-on-surface hover:bg-surface-container-highest transition-all"
                        title="Download"
                      >
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">download</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setDeletingDatasetId(d.id)}
                        className="p-1.5 rounded-lg text-on-surface-variant/30 hover:text-error hover:bg-error/10 transition-all"
                        title="Delete dataset"
                      >
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">delete_forever</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* List View */}
        {filtered.length > 0 && viewMode === 'list' && (
          <div className="bg-surface-container-low/60 backdrop-blur-xl rounded-2xl overflow-hidden border border-outline-variant/10 shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-on-surface-variant/50 text-[10px] uppercase tracking-[0.2em] font-bold border-b border-outline-variant/10">
                  <tr>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Rows</th>
                    <th className="px-6 py-4">Columns</th>
                    <th className="px-6 py-4">Created</th>
                    <th className="px-6 py-4" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((d) => {
                    return (
                      <tr
                        key={d.id}
                        className="border-b border-outline-variant/5 transition-all hover:bg-surface-bright"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <span className="material-symbols-outlined text-primary text-sm" aria-hidden="true">description</span>
                            </div>
                            <Link href={`/datasets/${d.id}`} className="font-bold text-on-surface text-sm hover:text-primary transition-colors">
                              {d.name}
                            </Link>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-on-surface-variant font-mono">{d.rowCount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm text-on-surface-variant font-mono">{d.columnCount}</td>
                        <td className="px-6 py-4 text-xs text-on-surface-variant/60 font-mono">{formatDate(d.createdAt)}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/datasets/${d.id}`}
                              className="p-1.5 rounded-lg text-on-surface-variant/50 hover:text-on-surface hover:bg-surface-container-highest transition-all"
                              title="Open dataset"
                            >
                              <span className="material-symbols-outlined text-sm" aria-hidden="true">visibility</span>
                            </Link>
                            <a
                              href={`${api.baseUrl}/datasets/${d.id}/download`}
                              className="p-1.5 rounded-lg text-on-surface-variant/40 hover:text-on-surface hover:bg-surface-container-highest transition-all"
                              title="Download"
                            >
                              <span className="material-symbols-outlined text-sm" aria-hidden="true">download</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => setDeletingDatasetId(d.id)}
                              className="p-1.5 rounded-lg text-on-surface-variant/30 hover:text-error hover:bg-error/10 transition-all"
                              title="Delete dataset"
                            >
                              <span className="material-symbols-outlined text-sm" aria-hidden="true">delete_forever</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-outline-variant/10 bg-surface-container-low/50">
              <p className="text-xs text-on-surface-variant font-medium">
                Showing <span className="text-on-surface font-bold">{filtered.length}</span> of <span className="text-on-surface font-bold">{datasets.length}</span> datasets
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-10 flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href="/runs" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>Runs
          </Link>
          <span className="text-on-surface-variant/30">&middot;</span>
          <Link href="/datasets/upload" className="text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            Upload New Dataset
          </Link>
        </div>
      </div>

      <ConfirmDialog
        isOpen={deletingDatasetId !== null}
        title="Delete Dataset"
        message="This will permanently delete the dataset and its storage file. This action cannot be undone."
        confirmText={isDeleting ? 'Deleting…' : 'Delete'}
        isDangerous
        isLoading={isDeleting}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeletingDatasetId(null)}
      />
    </div>
  );
}

