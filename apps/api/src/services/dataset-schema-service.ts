import { StorageBackend } from './storage-service';

function normalizeCell(raw: string): string {
  return raw.trim().replace(/^["']|["']$/g, '');
}

export function parseCsvHeaderLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      cells.push(normalizeCell(current));
      current = '';
      continue;
    }

    current += char;
  }

  cells.push(normalizeCell(current));
  return cells;
}

export async function readCsvHeaderFromStorage(
  storage: StorageBackend,
  storageKey: string
): Promise<string[]> {
  const stream = await storage.getStream(storageKey);
  if (!stream) {
    throw new Error(`Dataset file not found for storage key: ${storageKey}`);
  }

  let headerBuffer = '';

  for await (const chunk of stream as any) {
    headerBuffer += chunk.toString('utf-8');
    const newlineIndex = headerBuffer.search(/\r?\n/);
    if (newlineIndex >= 0) {
      const headerLine = headerBuffer.slice(0, newlineIndex);
      return parseCsvHeaderLine(headerLine);
    }
  }

  return parseCsvHeaderLine(headerBuffer);
}

/**
 * Read CSV header + first N data rows from storage (for task type inference).
 */
export async function readCsvPreviewFromStorage(
  storage: StorageBackend,
  storageKey: string,
  maxRows: number = 200
): Promise<{ columns: string[]; rows: string[][] }> {
  const stream = await storage.getStream(storageKey);
  if (!stream) {
    throw new Error(`Dataset file not found for storage key: ${storageKey}`);
  }

  let buffer = '';
  const lines: string[] = [];

  for await (const chunk of stream as any) {
    buffer += chunk.toString('utf-8');

    let newlineIndex: number;
    while ((newlineIndex = buffer.search(/\r?\n/)) >= 0) {
      lines.push(buffer.slice(0, newlineIndex));
      const matchLen = buffer[newlineIndex] === '\r' && buffer[newlineIndex + 1] === '\n' ? 2 : 1;
      buffer = buffer.slice(newlineIndex + matchLen);

      // header + maxRows data rows is enough
      if (lines.length > maxRows) break;
    }
    if (lines.length > maxRows) break;
  }

  // Handle last line without trailing newline
  if (buffer.trim() && lines.length <= maxRows) {
    lines.push(buffer);
  }

  if (lines.length === 0) {
    return { columns: [], rows: [] };
  }

  const columns = parseCsvHeaderLine(lines[0]);
  const rows = lines.slice(1, maxRows + 1).map(parseCsvHeaderLine);
  return { columns, rows };
}
