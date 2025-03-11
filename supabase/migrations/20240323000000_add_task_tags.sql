-- Add tags and cursor_position columns to tasks table
ALTER TABLE tasks 
  ADD COLUMN tags text[] DEFAULT '{}',
  ADD COLUMN cursor_position integer;

-- Create an index on the tags column for better performance
CREATE INDEX idx_tasks_tags ON tasks USING GIN (tags);

-- Extract metadata and update columns
WITH metadata_extract AS (
  SELECT 
    id,
    (regexp_matches(description, '<!--metadata:(.*?)-->', 'g'))[1]::json as metadata_json
  FROM tasks
  WHERE description ~ '<!--metadata:.*-->'
)
UPDATE tasks t
SET 
  -- Update tags
  tags = COALESCE(
    (
      SELECT array_agg(value)
      FROM metadata_extract,
           json_array_elements_text((metadata_json->>'tags')::json)
      WHERE metadata_extract.id = t.id
    ),
    '{}'::text[]
  ),
  -- Update cursor position
  cursor_position = (
    SELECT (metadata_json->>'cursorPosition')::integer
    FROM metadata_extract
    WHERE metadata_extract.id = t.id
  ),
  -- Clean up description by removing all metadata
  description = regexp_replace(description, '<!--metadata:.*?-->', '')
FROM metadata_extract
WHERE t.id = metadata_extract.id; 