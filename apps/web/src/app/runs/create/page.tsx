/**
 * Create Run Page
 * Handles run creation form submission
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RunForm, { RunFormData } from '@/components/RunForm';

export default function CreateRunPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (formData: RunFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

      const response = await fetch(`${apiUrl}/runs/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to create run');
      }

      const run = await response.json();
      console.log('Run created:', run);

      // Redirect to run detail page
      router.push(`/runs/${run.id}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error creating run:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <RunForm onSubmit={handleSubmit} isLoading={isLoading} error={error || undefined} />

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>
            A run defines the ML experiment configuration and automatically enqueues the job for
            processing.
          </p>
        </div>
      </div>
    </div>
  );
}
