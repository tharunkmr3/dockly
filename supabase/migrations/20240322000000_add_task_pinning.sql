-- Add is_pinned column to tasks table
ALTER TABLE tasks ADD COLUMN is_pinned BOOLEAN NOT NULL DEFAULT FALSE;

-- Create index for faster querying of pinned tasks
CREATE INDEX IF NOT EXISTS idx_tasks_is_pinned ON tasks(is_pinned);

-- Update database types to include is_pinned field
COMMENT ON COLUMN tasks.is_pinned IS 'Whether the task is pinned to the top of the list'; 