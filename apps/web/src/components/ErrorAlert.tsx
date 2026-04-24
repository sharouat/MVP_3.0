// SURFACE [global] — ErrorAlert | Criterion addressed: 1, 3
'use client';

import { useState } from 'react';

interface ErrorAlertProps {
  title?: string;
  message: string;
  details?: string;
  onDismiss?: () => void;
  onRetry?: () => void;
}

export function ErrorAlert({
  title = 'Error',
  message,
  details,
  onDismiss,
  onRetry,
}: ErrorAlertProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div role="alert" className="bg-error-container rounded-xl p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-on-error-container mb-1">{title}</h3>
          <p className="text-on-error-container/80">{message}</p>

          {details && (
            <div className="mt-4">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-on-error-container/70 hover:text-on-error-container text-sm font-medium underline"
              >
                {isExpanded ? 'Hide Details' : 'Show Details'}
              </button>
              {isExpanded && (
                <pre className="mt-3 bg-error/10 p-3 rounded text-xs text-on-error-container overflow-auto max-h-64 font-mono">
                  {details}
                </pre>
              )}
            </div>
          )}

          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-3 text-sm font-medium text-on-error-container/80 underline hover:text-on-error-container active:scale-95"
            >
              Retry
            </button>
          )}
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="ml-4 text-on-error-container/50 hover:text-on-error-container font-bold text-xl leading-none active:scale-95"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
