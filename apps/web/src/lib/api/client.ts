// SURFACE [global] - API Client | Criterion addressed: all
// Centralized API client. Shared API/view contracts live in @aramis/shared.

import { mapRunApiToWeb } from '@aramis/shared/schemas';
import type {
  AccuracyViewDto,
  Artifact,
  ChampionViewDto,
  Phase,
  PerformanceViewDto,
  Results,
  TopFeature,
  WebRun,
} from '@aramis/shared/schemas';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001';

export interface ApiError {
  message: string;
  errors?: Array<{ field: string; message: string }>;
  status: number;
  code?: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw {
      message: (errorData?.error?.message as string) ?? `HTTP ${response.status}`,
      errors: errorData?.error?.errors as ApiError['errors'],
      status: response.status,
      code: errorData?.error?.code as string | undefined,
    } satisfies ApiError;
  }

  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
  upload: <T>(path: string, formData: FormData) =>
    fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    }).then((r) => {
      if (!r.ok) {
        throw { message: `Upload failed: HTTP ${r.status}`, status: r.status } satisfies ApiError;
      }
      return r.json() as Promise<T>;
    }),
  uploadWithProgress: <T>(
    path: string,
    formData: FormData,
    onProgress: (pct: number) => void
  ): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${BASE_URL}${path}`);
      xhr.withCredentials = true;
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText) as T);
          } catch {
            reject({ message: 'Invalid JSON response', status: xhr.status } satisfies ApiError);
          }
        } else {
          let msg = `Upload failed: HTTP ${xhr.status}`;
          let code: string | undefined;
          try {
            const body = JSON.parse(xhr.responseText);
            if (body?.error?.message) msg = body.error.message;
            if (body?.error?.code) code = body.error.code;
          } catch {
            // ignore malformed error response
          }
          reject({ message: msg, status: xhr.status, code } satisfies ApiError);
        }
      };
      xhr.onerror = () =>
        reject({ message: 'Network error during upload', status: 0 } satisfies ApiError);
      xhr.send(formData);
    }),
  sse: (path: string) => new EventSource(`${BASE_URL}${path}`, { withCredentials: true }),
  baseUrl: BASE_URL,
};

export type Run = WebRun;
export type {
  AccuracyViewDto,
  Artifact,
  ChampionViewDto,
  Phase,
  PerformanceViewDto,
  Results,
  TopFeature,
};

export function mapRun(raw: Record<string, unknown>): Run {
  return mapRunApiToWeb(raw);
}
