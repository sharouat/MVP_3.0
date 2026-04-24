/**
 * Storage Service
 * Abstraction for file storage with support for multiple backends
 */

import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { getApiEnv } from '@aramis/config';

export interface StorageBackend {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  getStream(key: string): Promise<NodeJS.ReadableStream | null>;
}

/**
 * Local filesystem storage backend
 */
export class LocalStorageBackend implements StorageBackend {
  constructor(private basePath: string) {}

  async put(key: string, data: Buffer, contentType: string): Promise<void> {
    const filePath = join(this.basePath, key);

    // Create directory if needed (use path.dirname for cross-platform support)
    await fs.mkdir(dirname(filePath), { recursive: true });

    // Write file
    await fs.writeFile(filePath, data);
  }

  async getStream(key: string): Promise<NodeJS.ReadableStream | null> {
    const filePath = join(this.basePath, key);

    try {
      // Check if file exists
      await fs.stat(filePath);

      // Return read stream
      const { createReadStream } = await import('fs');
      return createReadStream(filePath);
    } catch (error) {
      // File not found
      return null;
    }
  }
}

/**
 * Get configured storage backend
 * Returns LocalStorageBackend by default (R2 deferred for future implementation)
 */
export function getStorageBackend(): StorageBackend {
  const env = getApiEnv();
  const basePath = process.env.RUN_WORKDIR || '/tmp/aramis-storage';

  // Future: Add R2Backend when R2_ENDPOINT is configured
  // if (env.R2_ENDPOINT) {
  //   return new R2StorageBackend(env);
  // }

  return new LocalStorageBackend(basePath);
}
