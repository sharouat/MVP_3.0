ALTER TABLE datasets
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE datasets
SET is_demo = TRUE
WHERE storage_key IN ('test-train.csv', 'test-test.csv')
  AND name IN ('Test Dataset - Train', 'Test Dataset - Test');
