-- Add visibility field to projects table
ALTER TABLE projects ADD COLUMN visibility TEXT NOT NULL CHECK (visibility IN ('private', 'public', 'shared')) DEFAULT 'private';

-- Create project_shares table for specific user sharing
CREATE TABLE IF NOT EXISTS project_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    shared_with_email TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_project_shares_project_id ON project_shares(project_id);
CREATE INDEX IF NOT EXISTS idx_project_shares_shared_with_email ON project_shares(shared_with_email);

-- Enable Row Level Security
ALTER TABLE project_shares ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for project_shares
CREATE POLICY "Users can view their own project shares"
    ON project_shares FOR SELECT
    USING (auth.uid() = created_by);

CREATE POLICY "Users can create their own project shares"
    ON project_shares FOR INSERT
    WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can delete their own project shares"
    ON project_shares FOR DELETE
    USING (auth.uid() = created_by);

-- Modify project RLS policies to allow shared access
DROP POLICY IF EXISTS "Users can view their own projects" ON projects;

CREATE POLICY "Users can view their own or shared projects"
    ON projects FOR SELECT
    USING (
        auth.uid() = user_id OR 
        visibility = 'public' OR 
        (visibility = 'shared' AND EXISTS (
            SELECT 1 FROM project_shares 
            WHERE project_shares.project_id = projects.id 
            AND project_shares.shared_with_email = auth.email()
        ))
    );

-- Modify task RLS policies to allow shared access
DROP POLICY IF EXISTS "Users can view their own tasks" ON tasks;

CREATE POLICY "Users can view their own or shared tasks"
    ON tasks FOR SELECT
    USING (
        auth.uid() = user_id OR 
        EXISTS (
            SELECT 1 FROM projects 
            WHERE projects.id = tasks.project_id 
            AND (
                projects.visibility = 'public' OR 
                (projects.visibility = 'shared' AND EXISTS (
                    SELECT 1 FROM project_shares 
                    WHERE project_shares.project_id = projects.id 
                    AND project_shares.shared_with_email = auth.email()
                ))
            )
        )
    );

-- Modify task_data RLS policies to allow shared access
DROP POLICY IF EXISTS "Users can view their own task data" ON task_data;

CREATE POLICY "Users can view their own or shared task data"
    ON task_data FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM tasks 
            WHERE tasks.id = task_data.task_id 
            AND (
                tasks.user_id = auth.uid() OR 
                EXISTS (
                    SELECT 1 FROM projects 
                    WHERE projects.id = tasks.project_id 
                    AND (
                        projects.visibility = 'public' OR 
                        (projects.visibility = 'shared' AND EXISTS (
                            SELECT 1 FROM project_shares 
                            WHERE project_shares.project_id = projects.id 
                            AND project_shares.shared_with_email = auth.email()
                        ))
                    )
                )
            )
        )
    ); 