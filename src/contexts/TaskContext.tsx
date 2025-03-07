'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { toast } from 'sonner';
import { DatabaseService } from '@/lib/services/database';
import { Database } from '@/types/database.types';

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
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const loadAllTasks = useCallback(async () => {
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
      setError(error as Error);
      toast.error('Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    try {
      const projects = await DatabaseService.getProjects();
      setProjects(projects);
      if (projects.length > 0 && !selectedProjectId) {
        setSelectedProjectId(projects[0].id);
      }
    } catch (error) {
      setError(error as Error);
      toast.error('Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  }, [selectedProjectId]);

  // Load projects and all tasks on mount
  useEffect(() => {
    loadProjects();
    loadAllTasks();
  }, [loadProjects, loadAllTasks]);

  // Track the last URL we processed to prevent loops
  const lastProcessedUrl = useRef<string | null>(null);
  
  // Single effect to handle URL synchronization in both directions
  useEffect(() => {
    const currentUrl = searchParams.toString();
    const projectId = searchParams.get('project');
    const taskId = searchParams.get('task');
    
    // If this is the same URL we just processed, skip to prevent loops
    if (lastProcessedUrl.current === currentUrl) {
      return;
    }
    
    // Update our reference of the last processed URL
    lastProcessedUrl.current = currentUrl;
    
    // Case 1: URL has changed, update state
    if (projectId !== selectedProjectId || taskId !== selectedTaskId) {
      // Handle project selection
      if (projectId && projects.some(p => p.id === projectId)) {
        // Only update if different from current selection
        if (selectedProjectId !== projectId) {
          setSelectedProjectId(projectId);
          
          // Clear task selection if changing projects
          if (selectedTaskId && tasks.some(t => t.id === selectedTaskId)) {
            const task = tasks.find(t => t.id === selectedTaskId);
            if (task && task.project_id !== projectId) {
              setSelectedTaskId(null);
            }
          }
        }
      } else if (projects.length > 0 && !selectedProjectId) {
        // If no project in URL but we have projects, select the first one
        setSelectedProjectId(projects[0].id);
      }
      
      // Handle task selection
      if (taskId && projectId) {
        const taskExists = tasks.some(t => t.id === taskId);
        const taskBelongsToProject = tasks.some(t => t.id === taskId && t.project_id === projectId);
        
        if (taskExists && taskBelongsToProject) {
          // Valid task for current project
          if (selectedTaskId !== taskId) {
            setSelectedTaskId(taskId);
          }
        } else if (selectedTaskId !== null) {
          // Task doesn't exist or doesn't belong to current project
          setSelectedTaskId(null);
        }
      } else if (taskId && !projectId && selectedTaskId !== null) {
        // Task without project is invalid
        setSelectedTaskId(null);
      }
    } 
    // Case 2: State has changed, update URL
    else if ((selectedProjectId && !projectId) || 
             (selectedTaskId && !taskId) || 
             (selectedTaskId === null && taskId)) {
      
      const newParams = new URLSearchParams();
      
      // Add project to URL if selected
      if (selectedProjectId) {
        newParams.set('project', selectedProjectId);
      }
      
      // Add task to URL if selected and belongs to current project
      if (selectedTaskId && selectedProjectId) {
        const taskBelongsToProject = tasks.some(
          t => t.id === selectedTaskId && t.project_id === selectedProjectId
        );
        
        if (taskBelongsToProject) {
          newParams.set('task', selectedTaskId);
        }
      }
      
      const newUrl = `${pathname}?${newParams.toString()}`;
      
      // Only update if URL would actually change
      if (newUrl !== `${pathname}?${currentUrl}`) {
        lastProcessedUrl.current = newParams.toString();
        router.replace(newUrl, { scroll: false });
      }
    }
  }, [searchParams, selectedProjectId, selectedTaskId, projects, tasks, pathname, router]);

  // Refresh tasks when a task is added/updated/deleted
  const refreshTasks = useCallback(() => {
    loadAllTasks();
  }, [loadAllTasks]);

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
      setProjects(prev => [...prev, project]);
      toast.success('Project created');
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
      await DatabaseService.updateProject(project.id, project);
      setProjects(prev => prev.map(p => p.id === project.id ? project : p));
      toast.success('Project updated');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update project';
      console.error('Error updating project:', error);
      toast.error('Failed to update project', {
        description: message
      });
      throw error;
    }
  }

  async function deleteProject(id: string) {
    try {
      await DatabaseService.deleteProject(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      if (selectedProjectId === id) {
        const remainingProjects = projects.filter(p => p.id !== id);
        setSelectedProjectId(remainingProjects.length > 0 ? remainingProjects[0].id : null);
      }
      toast.success('Project deleted');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete project';
      console.error('Error deleting project:', error);
      toast.error('Failed to delete project', {
        description: message
      });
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

      const task = await DatabaseService.createTask(projectId, newTitle);
      await refreshTasks(); // Refresh all tasks after adding
      
      // Automatically select the new task
      setSelectedTaskId(task.id);
      
      toast.success('Task created');
      return task;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create task';
      console.error('Error creating task:', error);
      toast.error('Failed to create task', {
        description: message
      });
      throw error;
    }
  }

  async function updateTask(task: Task) {
    setIsSaving(true);
    try {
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

      // Update task with new description
      await DatabaseService.updateTask(task.id, {
        ...taskData,
        description: newDescription
      });

      await refreshTasks(); // Refresh all tasks after updating
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update task';
      console.error('Error updating task:', error);
      toast.error('Failed to update task', {
        description: message
      });
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteTask(id: string) {
    try {
      await DatabaseService.deleteTask(id);
      await refreshTasks(); // Refresh all tasks after deleting
      if (selectedTaskId === id) {
        setSelectedTaskId(null);
      }
      toast.success('Task deleted');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete task';
      console.error('Error deleting task:', error);
      toast.error('Failed to delete task', {
        description: message
      });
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
      
      toast.success('Project visibility updated');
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
      toast.success('Share removed');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove share';
      console.error('Error removing project share:', error);
      toast.error('Failed to remove share', {
        description: message
      });
      throw error;
    }
  }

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