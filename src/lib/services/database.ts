import type { Database } from '@/types/database.types'
import { supabase } from '@/lib/supabase'

type Project = Database['public']['Tables']['projects']['Row']
type Task = Database['public']['Tables']['tasks']['Row']
type TaskData = Database['public']['Tables']['task_data']['Row']
type ProjectShare = Database['public']['Tables']['project_shares']['Row']
type ProjectVisibility = Database['public']['Tables']['projects']['Row']['visibility']

export class DatabaseService {
  // Projects
  static async getProjects(): Promise<Project[]> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error('Authentication error:', authError);
        throw new Error('Authentication failed - please try signing in again');
      }
      
      if (!user) {
        throw new Error('Not authenticated - please sign in to view projects');
      }

      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading projects:', error);
        throw new Error(`Failed to load projects: ${error.message}`);
      }

      if (!data) {
        throw new Error('No projects data received from the server');
      }

      return data;
    } catch (error) {
      console.error('Error in getProjects:', error);
      throw error;
    }
  }

  static async createProject(title: string): Promise<Project> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { data, error } = await supabase
      .from('projects')
      .insert({ title, user_id: user.id })
      .select()
      .single()

    if (error) throw error
    return data
  }

  static async updateProject(id: string, data: Partial<Project>): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { error } = await supabase
      .from('projects')
      .update(data)
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error
  }

  static async deleteProject(id: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error
  }

  static async updateProjectVisibility(projectId: string, visibility: ProjectVisibility): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { error } = await supabase
      .from('projects')
      .update({ visibility })
      .eq('id', projectId)
      .eq('user_id', user.id)

    if (error) throw error
  }

  static async shareProjectWithUser(projectId: string, email: string): Promise<ProjectShare> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    // First, ensure the project is set to 'shared' visibility
    await this.updateProjectVisibility(projectId, 'shared')

    // Then create the share
    const { data, error } = await supabase
      .from('project_shares')
      .insert({
        project_id: projectId,
        shared_with_email: email,
        created_by: user.id
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  static async getProjectShares(projectId: string): Promise<ProjectShare[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { data, error } = await supabase
      .from('project_shares')
      .select('*')
      .eq('project_id', projectId)
      .eq('created_by', user.id)

    if (error) throw error
    return data
  }

  static async removeProjectShare(shareId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { error } = await supabase
      .from('project_shares')
      .delete()
      .eq('id', shareId)
      .eq('created_by', user.id)

    if (error) throw error
  }

  // Tasks
  static async getAllTasks(): Promise<Task[]> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error('Authentication error:', authError);
        throw new Error('Authentication failed - please try signing in again');
      }
      
      if (!user) {
        throw new Error('Not authenticated - please sign in to view tasks');
      }

      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading tasks:', error);
        throw new Error(`Failed to load tasks: ${error.message}`);
      }

      if (!data) {
        throw new Error('No tasks data received from the server');
      }

      return data;
    } catch (error) {
      console.error('Error in getAllTasks:', error);
      throw error;
    }
  }

  static async getTasks(projectId: string): Promise<Task[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated - please sign in to view tasks")

    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error loading project tasks:', error);
        throw new Error(`Failed to load project tasks: ${error.message}`);
      }

      if (!data) {
        throw new Error('No task data received from the server');
      }

      return data;
    } catch (error) {
      console.error('Error in getTasks:', error);
      throw error;
    }
  }

  static async createTask(projectId: string, title: string): Promise<Task> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { data, error } = await supabase
      .from('tasks')
      .insert({ 
        project_id: projectId, 
        title,
        user_id: user.id,
        status: 'todo',
        priority: 'medium',
        tags: []
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  static async updateTask(id: string, data: Partial<Task>): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    // Ensure status is one of the allowed values
    if (data.status && !['todo', 'in_progress', 'completed', 'blocked'].includes(data.status)) {
      throw new Error("Invalid status value")
    }

    // Ensure tags is an array if provided
    if (data.tags && !Array.isArray(data.tags)) {
      throw new Error("Tags must be an array")
    }

    const { error } = await supabase
      .from('tasks')
      .update(data)
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error
  }

  static async deleteTask(id: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error
  }

  // Task Data
  static async getTaskData(taskId: string): Promise<TaskData[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { data, error } = await supabase
      .from('task_data')
      .select('*')
      .eq('task_id', taskId)
      .order('order', { ascending: true })

    if (error) throw error
    return data
  }

  static async createTaskData(
    taskId: string,
    type: TaskData['type'],
    content: TaskData['content'],
    order?: number
  ): Promise<TaskData> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { data, error } = await supabase
      .from('task_data')
      .insert([{
        task_id: taskId,
        type,
        content,
        order: order || 0
      }])
      .select()
      .single()

    if (error) throw error
    return data
  }

  static async updateTaskData(id: string, updates: Partial<TaskData>): Promise<TaskData> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { data, error } = await supabase
      .from('task_data')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  static async deleteTaskData(id: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { error } = await supabase
      .from('task_data')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  static async reorderTaskData(taskData: { id: string; order: number }[]): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { error } = await supabase
      .from('task_data')
      .upsert(
        taskData.map(({ id, order }) => ({
          id,
          order,
          updated_at: new Date().toISOString()
        }))
      )

    if (error) throw error
  }
} 