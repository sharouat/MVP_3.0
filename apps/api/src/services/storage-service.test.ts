/**
 * Tests: Storage Service
 * Tests file storage backends
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { LocalStorageBackend } from './storage-service';

describe('Storage Service', () => {
  describe('LocalStorageBackend', () => {
    let testDir: string;
    let backend: LocalStorageBackend;

    beforeEach(async () => {
      // Create temporary directory for testing
      testDir = join(tmpdir(), `aramis-test-${Date.now()}`);
      await fs.mkdir(testDir, { recursive: true });
      backend = new LocalStorageBackend(testDir);
    });

    afterEach(async () => {
      // Clean up temporary directory
      try {
        await fs.rm(testDir, { recursive: true, force: true });
      } catch (e) {
        // Ignore cleanup errors
      }
    });

    it('stores a file and retrieves it', async () => {
      const key = 'datasets/test.csv';
      const data = Buffer.from('id,name\n1,test');
      const contentType = 'text/csv';

      // Store file
      await backend.put(key, data, contentType);

      // Retrieve file
      const stream = await backend.getStream(key);
      expect(stream).not.toBeNull();

      if (stream) {
        const chunks: Buffer[] = [];
        for await (const chunk of stream as any) {
          chunks.push(chunk);
        }
        const content = Buffer.concat(chunks);
        expect(content.toString()).toBe(data.toString());
      }
    });

    it('creates nested directories when storing files', async () => {
      const key = 'datasets/nested/deep/test.csv';
      const data = Buffer.from('test data');

      await backend.put(key, data, 'text/csv');

      const filePath = join(testDir, key);
      const content = await fs.readFile(filePath, 'utf-8');
      expect(content).toBe('test data');
    });

    it('returns null when file does not exist', async () => {
      const stream = await backend.getStream('nonexistent/file.csv');
      expect(stream).toBeNull();
    });

    it('overwrites existing files', async () => {
      const key = 'test/file.csv';
      const data1 = Buffer.from('original');
      const data2 = Buffer.from('updated');

      await backend.put(key, data1, 'text/csv');
      await backend.put(key, data2, 'text/csv');

      const stream = await backend.getStream(key);
      if (stream) {
        const chunks: Buffer[] = [];
        for await (const chunk of stream as any) {
          chunks.push(chunk);
        }
        const content = Buffer.concat(chunks);
        expect(content.toString()).toBe('updated');
      }
    });
  });

  describe('Path traversal protection', () => {
    let testDir: string;
    let backend: LocalStorageBackend;

    beforeEach(async () => {
      const { join } = await import('path');
      const { tmpdir } = await import('os');
      testDir = join(tmpdir(), `aramis-sec-test-${Date.now()}`);
      await (await import('fs')).promises.mkdir(testDir, { recursive: true });
      backend = new LocalStorageBackend(testDir);
    });

    afterEach(async () => {
      try {
        await (await import('fs')).promises.rm(testDir, { recursive: true, force: true });
      } catch (_) {}
    });

    it('rejects keys with .. traversal in put()', async () => {
      await expect(backend.put('../outside/secret.txt', Buffer.from('x'), 'text/plain')).rejects.toThrow();
    });

    it('rejects keys with .. traversal in getStream()', async () => {
      await expect(backend.getStream('../etc/passwd')).rejects.toThrow();
    });

    it('rejects absolute paths in put()', async () => {
      await expect(backend.put('/etc/passwd', Buffer.from('x'), 'text/plain')).rejects.toThrow();
    });

    it('rejects absolute paths in getStream()', async () => {
      await expect(backend.getStream('/etc/passwd')).rejects.toThrow();
    });

    it('rejects keys containing null bytes in put()', async () => {
      await expect(backend.put('file\0name.txt', Buffer.from('x'), 'text/plain')).rejects.toThrow();
    });

    it('rejects keys containing null bytes in getStream()', async () => {
      await expect(backend.getStream('file\0name.txt')).rejects.toThrow();
    });

    it('accepts a normal relative key', async () => {
      await expect(backend.put('runs/abc/result.csv', Buffer.from('data'), 'text/csv')).resolves.not.toThrow();
    });
  });
});
