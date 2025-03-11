-- Add cursor_position column to tasks table
ALTER TABLE tasks ADD COLUMN cursor_position integer;

-- Extract cursor position from metadata and update column
WITH metadata_extract AS (
  SELECT 
    id,
    (regexp_matches(description, '<!--metadata:(.*?)-->', 'g'))[1]::json as metadata_json
  FROM tasks
  WHERE description ~ '<!--metadata:.*-->'
)
UPDATE tasks t
SET 
  cursor_position = (
    SELECT (metadata_json->>'cursorPosition')::integer
    FROM metadata_extract
    WHERE metadata_extract.id = t.id
  ),
  -- Clean up description by removing metadata
  description = regexp_replace(description, '<!--metadata:.*?-->', '')
FROM metadata_extract
WHERE t.id = metadata_extract.id; 