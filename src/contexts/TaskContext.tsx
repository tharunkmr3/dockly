'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { toast } from 'sonner';
import { DatabaseService } from '@/lib/services/database';
import { Database } from '@/types/database.types';
import { useAuthContext } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

type TaskMetadata = {
  tags?: string[];
  cursorPosition?: number;
};

type Task = Database['public']['Tables']['tasks']['Row'] & TaskMetadata;

type Project = Database['public']['Tables']['projects']['Row'];

type ProjectShare = Database['public']['Tables']['project_shares']['Row'];
type ProjectVisibility = Database['public']['Tables']['projects']['Row']['visibility'];

interface TaskContextType {
  projects: Project[];
  tasks: Task[];
  selectedProjectId: string | null;
  selectedTaskId: string | null;
  isLoading: boolean;
  isSaving: boolean;
  error: Error | null;
  addProject: (title: string) => Promise<Project>;
  updateProject: (project: Project) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addTask: (projectId: string, title?: string) => Promise<Task>;
  updateTask: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  selectProject: (id: string | null) => void;
  selectTask: (id: string | null) => void;
  addTag: (tag: string) => void;
  availableTags: string[];
  updateProjectVisibility: (projectId: string, visibility: ProjectVisibility) => Promise<void>;
  shareProjectWithUser: (projectId: string, email: string) => Promise<ProjectShare>;
  getProjectShares: (projectId: string) => Promise<ProjectShare[]>;
  removeProjectShare: (shareId: string) => Promise<void>;
  refreshProjects: () => Promise<void>;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  
  // Create refs outside the callbacks
  const isLoadingTasksRef = React.useRef(false);
  const isLoadingProjectsRef = React.useRef(false);
  
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { session } = useAuthContext();

  // Only load tasks when on the tasks page
  const shouldLoadTasks = pathname === '/tasks';

  const loadAllTasks = useCallback(async () => {
    if (!shouldLoadTasks) return;
    
    // Use the ref to prevent concurrent calls
    if (isLoadingTasksRef.current) return;
    
    isLoadingTasksRef.current = true;
    setIsLoading(true);
    try {
      const tasks = await DatabaseService.getAllTasks();
      // Extract metadata from description
      const tasksWithData = tasks.map(task => {
        const description = task.description || '';
        const metadataMatch = description.match(/<!--metadata:(.*?)-->/);
        let metadata: TaskMetadata = { tags: [], cursorPosition: undefined };
        
        if (metadataMatch) {
          try {
            metadata = JSON.parse(metadataMatch[1]);
          } catch (e) {
            console.error('Failed to parse task metadata:', e);
          }
        }
        
        return {
          ...task,
          description: description.replace(/<!--metadata:.*?-->/, ''),
          tags: metadata.tags || [],
          cursorPosition: metadata.cursorPosition
        };
      });
      
      setTasks(tasksWithData);
      
      // Update available tags
      const allTags = new Set(tasksWithData.flatMap(t => t.tags || []));
      setAvailableTags(Array.from(allTags));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred while loading tasks';
      setError(error instanceof Error ? error : new Error(message));
      toast.error('Failed to load tasks', {
        description: message
      });
      console.error('Error loading tasks:', error);
    } finally {
      isLoadingTasksRef.current = false;
      setIsLoading(false);
    }
  }, [shouldLoadTasks]);

  const loadProjects = useCallback(async () => {
    // Skip if projects are already loaded or loading
    if (projectsLoaded || isLoadingProjectsRef.current) return;
    
    isLoadingProjectsRef.current = true;
    setIsLoading(true);
    try {
      const projects = await DatabaseService.getProjects();
      setProjects(projects);
      setProjectsLoaded(true);
      
      // Check URL for project selection
      const projectId = searchParams.get('project');
      if (projectId && projects.some(p => p.id === projectId)) {
        setSelectedProjectId(projectId);
      } else if (projects.length > 0 && !selectedProjectId) {
        // Only select first project if no project is selected
        setSelectedProjectId(projects[0].id);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred while loading projects';
      setError(error instanceof Error ? error : new Error(message));
      toast.error('Failed to load projects', {
        description: message
      });
      console.error('Error loading projects:', error);
    } finally {
      isLoadingProjectsRef.current = false;
      setIsLoading(false);
    }
  }, [searchParams, selectedProjectId, projectsLoaded]);

  // Set up realtime subscriptions
  useEffect(() => {
    if (!session) return;

    // Subscribe to projects changes
    const projectsSubscription = supabase
      .channel('projects-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'projects'
        },
        async (payload: RealtimePostgresChangesPayload<Project>) => {
          // Handle different types of changes
          if (payload.eventType === 'INSERT') {
            setProjects(prev => [...prev, payload.new]);
          } else if (payload.eventType === 'UPDATE') {
            setProjects(prev => prev.map(p => p.id === payload.new.id ? payload.new : p));
          } else if (payload.eventType === 'DELETE') {
            setProjects(prev => prev.filter(p => p.id !== payload.old.id));
            if (selectedProjectId === payload.old.id) {
              const remainingProjects = projects.filter(p => p.id !== payload.old.id);
              setSelectedProjectId(remainingProjects.length > 0 ? remainingProjects[0].id : null);
            }
          }
        }
      )
      .subscribe();

    // Subscribe to tasks changes
    const tasksSubscription = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks'
        },
        async (payload: RealtimePostgresChangesPayload<Task>) => {
          if (payload.eventType === 'INSERT') {
            setTasks(prev => {
              // Check if task already exists to prevent duplicates
              if (prev.some(t => t.id === payload.new.id)) {
                return prev;
              }
              const newTask = {
                ...payload.new,
                tags: [],
                cursorPosition: undefined
              };
              return [...prev, newTask];
            });
          } else if (payload.eventType === 'UPDATE') {
            setTasks(prev => prev.map(t => {
              if (t.id === payload.new.id) {
                // Preserve metadata when updating
                return {
                  ...payload.new,
                  tags: t.tags || [],
                  cursorPosition: t.cursorPosition
                };
              }
              return t;
            }));
          } else if (payload.eventType === 'DELETE') {
            setTasks(prev => prev.filter(t => t.id !== payload.old.id));
            if (selectedTaskId === payload.old.id) {
              setSelectedTaskId(null);
            }
          }
        }
      )
      .subscribe();

    // Subscribe to project shares changes
    const sharesSubscription = supabase
      .channel('shares-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'project_shares'
        },
        async () => {
          // Refresh projects when shares change to update visibility
          await loadProjects();
        }
      )
      .subscribe();

    // Cleanup subscriptions
    return () => {
      projectsSubscription.unsubscribe();
      tasksSubscription.unsubscribe();
      sharesSubscription.unsubscribe();
    };
  }, [session, selectedProjectId, selectedTaskId, projects, loadProjects]);

  // Load projects only once when session is available
  useEffect(() => {
    if (session && !projectsLoaded) {
      loadProjects();
    } else if (!session) {
      // Clear state and reset loaded flag when logged out
      setProjects([]);
      setTasks([]);
      setSelectedProjectId(null);
      setSelectedTaskId(null);
      setProjectsLoaded(false);
    }
  }, [loadProjects, session, projectsLoaded]);

  // Load tasks only when on tasks page
  useEffect(() => {
    if (session && shouldLoadTasks) {
      loadAllTasks();
    } else if (!shouldLoadTasks) {
      // Clear only task-related state when not on tasks page
      setTasks([]);
      setSelectedTaskId(null);
    }
  }, [loadAllTasks, session, shouldLoadTasks]);

  // URL synchronization effect - only handle changes after initial load
  useEffect(() => {
    const projectId = searchParams.get('project');
    
    // Skip if we're still loading or no projects
    if (isLoading || projects.length === 0) return;
    
    // Only update project selection if URL parameter differs from current state
    if (projectId && projectId !== selectedProjectId) {
      // Verify project exists before selecting it
      if (projects.some(p => p.id === projectId)) {
        setSelectedProjectId(projectId);
        setSelectedTaskId(null); // Clear task selection when switching projects
      }
    }
  }, [searchParams, projects, selectedProjectId, isLoading]);

  // Separate effect for task selection
  useEffect(() => {
    const taskId = searchParams.get('task');
    const projectId = searchParams.get('project');

    if (!projectId || !taskId) return;

    // Handle task selection only if we have a valid project
    if (projectId === selectedProjectId) {
      const taskExists = tasks.some(t => t.id === taskId && t.project_id === projectId);
      if (taskExists && taskId !== selectedTaskId) {
        setSelectedTaskId(taskId);
      }
    }
  }, [searchParams, tasks, selectedProjectId, selectedTaskId]);

  const addTag = useCallback((tag: string) => {
    setAvailableTags(prev => {
      if (!prev.includes(tag)) {
        return [...prev, tag];
      }
      return prev;
    });
  }, []);

  async function addProject(title: string) {
    try {
      const project = await DatabaseService.createProject(title);
      // Optimistically update local state
      setProjects(prev => [...prev, project]);
      return project;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create project';
      console.error('Error creating project:', error);
      toast.error('Failed to create project', {
        description: message
      });
      throw error;
    }
  }

  async function updateProject(project: Project) {
    try {
      // Optimistically update local state
      setProjects(prev => prev.map(p => p.id === project.id ? project : p));
      
      await DatabaseService.updateProject(project.id, project);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update project';
      console.error('Error updating project:', error);
      toast.error('Failed to update project', {
        description: message
      });
      // Revert optimistic update
      const projects = await DatabaseService.getProjects();
      setProjects(projects);
      throw error;
    }
  }

  async function deleteProject(id: string) {
    try {
      // Optimistically update local state
      setProjects(prev => prev.filter(p => p.id !== id));
      if (selectedProjectId === id) {
        const remainingProjects = projects.filter(p => p.id !== id);
        setSelectedProjectId(remainingProjects.length > 0 ? remainingProjects[0].id : null);
      }

      await DatabaseService.deleteProject(id);
      toast.success('Project deleted');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete project';
      console.error('Error deleting project:', error);
      toast.error('Failed to delete project', {
        description: message
      });
      // Revert optimistic update
      const projects = await DatabaseService.getProjects();
      setProjects(projects);
      throw error;
    }
  }

  async function addTask(projectId: string, title = 'Untitled Task') {
    try {
      // Find existing tasks with similar titles to handle duplicates
      const existingTasks = tasks.filter(t => t.title.startsWith(title));
      let newTitle = title;
      
      if (existingTasks.length > 0) {
        // If there are existing tasks with this title, append a number
        const numbers = existingTasks
          .map(t => {
            const match = t.title.match(new RegExp(`^${title}( \\((\\d+)\\))?$`));
            return match ? (match[2] ? parseInt(match[2]) : 1) : 0;
          })
          .filter(n => n > 0);
        
        const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 2;
        newTitle = `${title} (${nextNumber})`;
      }

      // Create task in database first
      const task = await DatabaseService.createTask(projectId, newTitle);
      
      // Optimistically update local state
      setTasks(prev => {
        // Check if task already exists (in case real-time update was faster)
        if (prev.some(t => t.id === task.id)) {
          return prev;
        }
        const newTask = {
          ...task,
          tags: [],
          cursorPosition: undefined,
          description: ''
        };
        return [...prev, newTask];
      });
      
      // Automatically select the new task
      setSelectedTaskId(task.id);
      
      return task;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create task';
      console.error('Error creating task:', error);
      toast.error('Failed to create task', {
        description: message
      });
      // Revert optimistic update on error by refreshing tasks
      await loadAllTasks();
      throw error;
    }
  }

  async function updateTask(task: Task) {
    setIsSaving(true);
    try {
      // Check if this is a tags-only update
      const isTagsOnlyUpdate = Object.keys(task).length === 2 && 'id' in task && 'tags' in task;
      
      if (isTagsOnlyUpdate) {
        // For tag updates, only update the database
        await DatabaseService.updateTask(task.id, {
          description: tasks.find(t => t.id === task.id)?.description || ''
        });
        return;
      }

      // Extract metadata
      const { tags, cursorPosition, ...taskData } = task;
      
      // Validate status
      if (taskData.status && !['todo', 'in_progress', 'completed', 'blocked'].includes(taskData.status)) {
        throw new Error('Invalid status value');
      }
      
      // Store metadata in description
      const description = task.description || '';
      const metadataMatch = description.match(/<!--metadata:(.*?)-->/);
      const metadata = { tags, cursorPosition };
      const metadataString = `<!--metadata:${JSON.stringify(metadata)}-->`;
      
      // Update description with metadata
      const newDescription = metadataMatch
        ? description.replace(/<!--metadata:.*?-->/, metadataString)
        : `${metadataString}${description}`;

      // Optimistically update local state for non-tag updates
      setTasks(prevTasks => 
        prevTasks.map(t => 
          t.id === task.id 
            ? { ...t, ...taskData, description: newDescription, tags, cursorPosition }
            : t
        )
      );

      // Update task in database
      await DatabaseService.updateTask(task.id, {
        ...taskData,
        description: newDescription
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update task';
      console.error('Error updating task:', error);
      toast.error('Failed to update task', {
        description: message
      });
      // Revert optimistic update on error
      await loadAllTasks();
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteTask(id: string) {
    try {
      // Optimistically update local state
      setTasks(prevTasks => prevTasks.filter(t => t.id !== id));
      if (selectedTaskId === id) {
        setSelectedTaskId(null);
      }

      // Delete from database
      await DatabaseService.deleteTask(id);
      toast.success('Task deleted');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete task';
      console.error('Error deleting task:', error);
      toast.error('Failed to delete task', {
        description: message
      });
      // Revert optimistic update on error
      await loadAllTasks();
      throw error;
    }
  }

  function selectProject(id: string | null) {
    setSelectedProjectId(id);
    setSelectedTaskId(null);
  }

  function selectTask(id: string | null) {
    setSelectedTaskId(id);
  }

  async function updateProjectVisibility(projectId: string, visibility: ProjectVisibility) {
    try {
      await DatabaseService.updateProjectVisibility(projectId, visibility);
      
      // Update the local projects state
      setProjects(prev => prev.map(p => 
        p.id === projectId ? { ...p, visibility } : p
      ));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update project visibility';
      console.error('Error updating project visibility:', error);
      toast.error('Failed to update project visibility', {
        description: message
      });
      throw error;
    }
  }

  async function shareProjectWithUser(projectId: string, email: string) {
    try {
      const share = await DatabaseService.shareProjectWithUser(projectId, email);
      toast.success('Project shared successfully');
      return share;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to share project';
      console.error('Error sharing project:', error);
      toast.error('Failed to share project', {
        description: message
      });
      throw error;
    }
  }

  async function getProjectShares(projectId: string) {
    try {
      return await DatabaseService.getProjectShares(projectId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get project shares';
      console.error('Error getting project shares:', error);
      toast.error('Failed to get project shares', {
        description: message
      });
      throw error;
    }
  }

  async function removeProjectShare(shareId: string) {
    try {
      await DatabaseService.removeProjectShare(shareId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove share';
      console.error('Error removing project share:', error);
      toast.error('Failed to remove share', {
        description: message
      });
      throw error;
    }
  }

  // Function to manually refresh projects
  const refreshProjects = useCallback(async () => {
    setIsLoading(true);
    try {
      const projects = await DatabaseService.getProjects();
      setProjects(projects);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to refresh projects';
      toast.error('Failed to refresh projects', {
        description: message
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <TaskContext.Provider
      value={{
        projects,
        tasks,
        selectedProjectId,
        selectedTaskId,
        isLoading,
        isSaving,
        error,
        addProject,
        updateProject,
        deleteProject,
        addTask,
        updateTask,
        deleteTask,
        selectProject,
        selectTask,
        addTag,
        availableTags,
        updateProjectVisibility,
        shareProjectWithUser,
        getProjectShares,
        removeProjectShare,
        refreshProjects,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTask() {
  const context = useContext(TaskContext);
  if (context === undefined) {
    throw new Error('useTask must be used within a TaskProvider');
  }
  return context;
} 