import { z } from 'zod';

/**
 * Dataset schemas
 */

export const ColumnInfoSchema = z.object({
  name: z.string(),
  type: z.enum(['numeric', 'categorical', 'text', 'datetime']),
  cardinality: z.number().optional(),
  null_percentage: z.number().min(0).max(100).optional(),
});

export type ColumnInfo = z.infer<typeof ColumnInfoSchema>;

export const DatasetSchemaSchema = z.object({
  columns: z.array(ColumnInfoSchema),
  row_count: z.number().optional(),
  inferred_task: z.enum(['classification', 'regression']).optional(),
});

export type DatasetSchema = z.infer<typeof DatasetSchemaSchema>;

export const DatasetSchema_ResponseSchema = z.object({
  id: z.string().uuid(),
  project_id: z.string().uuid(),
  name: z.string(),
  storage_key: z.string(),
  row_count_estimate: z.number().int().positive(),
  column_count_estimate: z.number().int().positive(),
  is_demo: z.boolean().default(false),
  schema_json: DatasetSchemaSchema,
  created_at: z.string().datetime(),
});

export type DatasetResponse = z.infer<typeof DatasetSchema_ResponseSchema>;

export const DatasetListResponseSchema = z.array(DatasetSchema_ResponseSchema);

export type DatasetListResponse = z.infer<typeof DatasetListResponseSchema>;
