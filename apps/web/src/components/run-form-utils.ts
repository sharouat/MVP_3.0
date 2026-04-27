import type { TaskType } from '@aramis/shared/schemas';
import { TASK_METRIC_OPTIONS } from './wizard/run-form-contract';

export type RunTaskType = TaskType;

export const METRICS: Record<RunTaskType, string[]> = TASK_METRIC_OPTIONS;

export interface ParsedCsvPreview {
  columns: string[];
  rows: string[][];
}

export const CSV_PREVIEW_MAX_BYTES = 512 * 1024;

export interface RunFormBaseState {
  targetColumn: string;
  taskType: RunTaskType;
  metric: string;
}

export const DEFAULT_RUN_FORM_BASE_STATE: RunFormBaseState = {
  targetColumn: '',
  taskType: 'classification',
  metric: 'roc_auc',
};

const NULLISH_VALUES = new Set(['', 'nan', 'null', 'na', 'n/a', 'none']);

function normalizeCell(raw: string): string {
  const trimmed = raw.trim();

  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

function parseCsvLine(line: string): string[] {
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

export function parseCsvPreview(text: string, maxRows: number = 500): ParsedCsvPreview {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  const headerLine = lines[0] || '';

  return {
    columns: parseCsvLine(headerLine),
    rows: lines.slice(1, maxRows + 1).map(parseCsvLine),
  };
}

export async function readCsvPreviewFromFile(
  file: Blob,
  maxRows: number = 500,
  maxBytes: number = CSV_PREVIEW_MAX_BYTES
): Promise<ParsedCsvPreview> {
  let text = await file.slice(0, maxBytes).text();

  const fileSize = typeof (file as { size?: number }).size === 'number'
    ? (file as { size: number }).size
    : null;
  const wasTruncated = fileSize != null && fileSize > maxBytes;

  if (wasTruncated) {
    const lastLineBreak = Math.max(text.lastIndexOf('\n'), text.lastIndexOf('\r'));
    if (lastLineBreak > 0) {
      text = text.slice(0, lastLineBreak);
    }
  }

  return parseCsvPreview(text, maxRows);
}

export interface CsvQualitySignal {
  columnCount: number;
  rowCount: number;
  missingRate: number;   // 0–1
  duplicateRate: number; // 0–1
}

export function computeQualitySignal(
  columns: string[],
  rows: string[][]
): CsvQualitySignal {
  const rowCount = rows.length;
  const columnCount = columns.length;

  if (rowCount === 0 || columnCount === 0) {
    return { columnCount, rowCount, missingRate: 0, duplicateRate: 0 };
  }

  // Missing rate: cells whose value is empty / nullish
  const nullish = NULLISH_VALUES;
  let missingCells = 0;
  const totalCells = rowCount * columnCount;
  for (const row of rows) {
    for (let c = 0; c < columnCount; c++) {
      const val = (row[c] ?? '').trim().toLowerCase();
      if (nullish.has(val)) missingCells++;
    }
  }

  // Duplicate rate: identical rows (join all cells as a key)
  const seen = new Set<string>();
  let duplicates = 0;
  for (const row of rows) {
    const key = row.join('\x00');
    if (seen.has(key)) {
      duplicates++;
    } else {
      seen.add(key);
    }
  }

  return {
    columnCount,
    rowCount,
    missingRate: missingCells / totalCells,
    duplicateRate: duplicates / rowCount,
  };
}

const REGRESSION_COLUMN_PATTERNS = [
  /price/i, /amount/i, /revenue/i, /cost/i, /salary/i, /income/i, /wage/i,
  /sales/i, /profit/i, /loss/i, /value/i, /rate/i, /score/i, /weight/i,
  /height/i, /age/i, /distance/i, /duration/i, /size/i, /area/i, /length/i,
  /count/i, /num_/i, /total/i, /temperature/i, /speed/i, /qty/i, /quantity/i,
];

const CLASSIFICATION_COLUMN_PATTERNS = [
  /^class$/i, /^label$/i, /^target$/i, /^y$/i, /^output$/i,
  /churn/i, /fraud/i, /survived/i, /category/i, /^type$/i, /status/i,
  /result/i, /outcome/i, /flag/i, /gender/i, /species/i, /sentiment/i,
  /grade/i, /tier/i, /segment/i, /^is_/i, /^has_/i, /^in_/i,
];

export function inferTaskTypeFromColumnName(column: string): RunTaskType {
  const name = column.trim().toLowerCase();
  if (CLASSIFICATION_COLUMN_PATTERNS.some((re) => re.test(name))) return 'classification';
  if (REGRESSION_COLUMN_PATTERNS.some((re) => re.test(name))) return 'regression';
  return 'classification';
}

export function inferTaskType(values: string[]): RunTaskType {
  const cleaned = values
    .map((value) => value.trim())
    .filter((value) => !NULLISH_VALUES.has(value.toLowerCase()));

  if (cleaned.length === 0) {
    return 'classification';
  }

  const allNumeric = cleaned.every((value) => !Number.isNaN(Number(value)));
  if (!allNumeric) {
    return 'classification';
  }

  const unique = new Set(cleaned);
  if (unique.size <= 10) {
    return 'classification';
  }

  const allIntegers = cleaned.every((value) => Number.isInteger(Number(value)));
  if (allIntegers && unique.size <= 20) {
    return 'classification';
  }

  return 'regression';
}
