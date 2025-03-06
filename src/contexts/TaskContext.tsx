'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { DatabaseService } from '@/lib/services/database';
import { Database } from '@/types/database.types';

type TaskMetadata = {
  tags?: string[];
  cursorPosition?: number;
};

type Task = Database['public']['Tables']['tasks']['Row'] & TaskMetadata;

type Project = Database['public']['Tables']['projects']['Row'];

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