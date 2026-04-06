/**
 * Run Detail Page
 * Displays run information and status
 */

'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface Run {
  id: string;
  projectId: string;
  trainDatasetId: string;
  testDatasetId: string;
  targetColumn: string;
  taskType: string;
  metric: string;
  cvStrategy: string;
  modelFamilies: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  CREATED: 'bg-gray-100 text-gray-800',
  QUEUED: 'bg-yellow-100 text-yellow-800',
  RUNNING: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-gray-100 text-gray-800',
};

export default function RunDetailPage() {
  const params = useParams();
  const runId = params.id as string;
  const [run, setRun] = useState<Run | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRun = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

        const response = await fetch(`${apiUrl}/runs/detail/${runId}`);

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Run not found');
          }
          throw new Error('Failed to fetch run');
        }

        const data = await response.json();
        setRun(data);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An error occurred';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    if (runId) {
      fetchRun();
      // Poll for updates every 5 seconds
      const interval = setInterval(fetchRun, 5000);
      return () => clearInterval(interval);
    }
  }, [runId]);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg">
          {error}
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Run not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Run {run.id}</h1>
          <span className={`px-4 py-2 rounded-full text-sm font-semibold ${STATUS_COLORS[run.status]}`}>
            {run.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Configuration */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Configuration</h2>
            <dl className="space-y-2">
              <div>
                <dt className="text-sm text-gray-600">Task Type</dt>
                <dd className="text-gray-900 capitalize">{run.taskType}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Target Column</dt>
                <dd className="text-gray-900">{run.targetColumn}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Metric</dt>
                <dd className="text-gray-900 uppercase">{run.metric}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">CV Strategy</dt>
                <dd className="text-gray-900">{run.cvStrategy.replace('_', ' ')}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Model Families</dt>
                <dd className="text-gray-900">{run.modelFamilies.join(', ')}</dd>
              </div>
            </dl>
          </div>

          {/* Datasets & Timing */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Datasets & Timing</h2>
            <dl className="space-y-2">
              <div>
                <dt className="text-sm text-gray-600">Train Dataset</dt>
                <dd className="text-gray-900 font-mono text-xs break-all">
                  {run.trainDatasetId}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Test Dataset</dt>
                <dd className="text-gray-900 font-mono text-xs break-all">
                  {run.testDatasetId}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Created</dt>
                <dd className="text-gray-900 text-sm">
                  {new Date(run.createdAt).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Updated</dt>
                <dd className="text-gray-900 text-sm">
                  {new Date(run.updatedAt).toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Status Information */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600">
            {run.status === 'CREATED' && 'This run has been created and will be queued for processing.'}
            {run.status === 'QUEUED' && 'This run is waiting in the queue to be processed.'}
            {run.status === 'RUNNING' && 'This run is currently being processed.'}
            {run.status === 'COMPLETED' && 'This run has completed successfully.'}
            {run.status === 'FAILED' && 'This run failed during processing.'}
            {run.status === 'CANCELLED' && 'This run was cancelled.'}
          </p>
        </div>
      </div>
    </div>
  );
}
