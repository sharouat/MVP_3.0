import { promises as fs } from 'fs';
import { dirname, resolve, isAbsolute, sep } from 'path';
import { getApiEnv } from '@aramis/config';

export interface StorageBackend {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  getStream(key: string): Promise<NodeJS.ReadableStream | null>;
  delete(key: string): Promise<void>;
}

/**
 * Resolve a storage key safely under basePath.
 * Throws if key is absolute, contains null bytes, or escapes basePath via ..
 */
function safeResolve(basePath: string, key: string): string {
  if (key.includes('\0')) {
    throw new Error(`Invalid storage key: null byte detected`);
  }
  if (isAbsolute(key)) {
    throw new Error(`Invalid storage key: absolute paths are not allowed`);
  }

  const resolved = resolve(basePath, key);

  // Ensure the resolved path is still inside basePath (sep handles both / and \)
  const normalizedBase = resolve(basePath);
  if (resolved !== normalizedBase && !resolved.startsWith(normalizedBase + sep)) {
    throw new Error(`Invalid storage key: path traversal detected`);
  }

  return resolved;
}

export class LocalStorageBackend implements StorageBackend {
  constructor(private basePath: string) {}

  async put(key: string, data: Buffer, contentType: string): Promise<void> {
    const filePath = safeResolve(this.basePath, key);

    await fs.mkdir(dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, data);
  }

  async getStream(key: string): Promise<NodeJS.ReadableStream | null> {
    const filePath = safeResolve(this.basePath, key);

    try {
      await fs.stat(filePath);

      const { createReadStream } = await import('fs');
      return createReadStream(filePath);
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    const filePath = safeResolve(this.basePath, key);
    await fs.unlink(filePath);
  }
}

export function getStorageBackend(): StorageBackend {
  getApiEnv(); // validate env at startup
  const basePath = process.env.RUN_WORKDIR || '/tmp/aramis-storage';
  return new LocalStorageBackend(basePath);
}
