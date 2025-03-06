import * as React from "react"

export interface Task {
  id: string
  title: string
  description: string
  status: "completed" | "in-progress" | "blocked"
  image?: string
  date: string
  groupId?: string
  projectId: string
  tags: string[]
  cursorPosition?: number
}

export interface TaskGroup {
  id: string
  title: string
  color?: string
}

export interface Project {
  id: string
  title: string
  description?: string
  color?: string
  createdAt: string
}

interface TaskContextType {
  tasks: Task[]
  groups: TaskGroup[]
  projects: Project[]
  selectedTaskId: string | null
  selectedProjectId: string | null
  addTask: (groupId?: string) => void
  updateTask: (task: Task) => void
  deleteTask: (id: string) => void
  selectTask: (id: string | null) => void
  addGroup: (title: string) => void
  updateGroup: (group: TaskGroup) => void
  deleteGroup: (id: string) => void
  addProject: (title: string, description?: string) => Project
  updateProject: (project: Project) => void
  deleteProject: (id: string) => void
  selectProject: (id: string | null) => void
  availableTags: string[]
  addTag: (tag: string) => void
}

const TaskContext = React.createContext<TaskContextType | undefined>(undefined)

const defaultGroups: TaskGroup[] = [
  { id: "inbox", title: "Inbox" },
]

const defaultProject: Project = {
  id: "default",
  title: "Default Project",
  description: "Default project for all tasks",
  createdAt: new Date().toISOString(),
}

const defaultTags: string[] = [
  "Feature", "Bug", "Documentation", "Design", "Testing", "Research"
]

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [groups, setGroups] = React.useState<TaskGroup[]>(defaultGroups)
  const [projects, setProjects] = React.useState<Project[]>([defaultProject])
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null)
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>(defaultProject.id)
  const [availableTags, setAvailableTags] = React.useState<string[]>(defaultTags)

  const addTask = React.useCallback((groupId: string = "inbox") => {
    const newTask: Task = {
      id: Math.random().toString(36).substring(7),
      title: "Untitled Task",
      description: "",
      status: "in-progress",
      date: new Date().toISOString(),
      groupId,
      projectId: selectedProjectId,
      tags: [],
    }
    setTasks(prev => [...prev, newTask])
    setSelectedTaskId(newTask.id)
  }, [selectedProjectId])

  const updateTask = React.useCallback((updatedTask: Task) => {
    setTasks(prev => prev.map(task => 
      task.id === updatedTask.id ? updatedTask : task
    ))
  }, [])

  const deleteTask = React.useCallback((id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id))
    if (selectedTaskId === id) {
      setSelectedTaskId(null)
    }
  }, [selectedTaskId])

  const selectTask = React.useCallback((id: string | null) => {
    setSelectedTaskId(id)
  }, [])

  const addGroup = React.useCallback((title: string) => {
    const newGroup: TaskGroup = {
      id: Math.random().toString(36).substring(7),
      title,
    }
    setGroups(prev => [...prev, newGroup])
  }, [])

  const updateGroup = React.useCallback((updatedGroup: TaskGroup) => {
    setGroups(prev => prev.map(group => 
      group.id === updatedGroup.id ? updatedGroup : group
    ))
  }, [])

  const deleteGroup = React.useCallback((id: string) => {
    if (id === "inbox") return // Prevent deleting inbox
    setGroups(prev => prev.filter(group => group.id !== id))
    // Move tasks from deleted group to inbox
    setTasks(prev => prev.map(task => 
      task.groupId === id ? { ...task, groupId: "inbox" } : task
    ))
  }, [])

  const addProject = React.useCallback((title: string, description?: string) => {
    const newProject: Project = {
      id: Math.random().toString(36).substring(7),
      title,
      description,
      createdAt: new Date().toISOString(),
    }
    setProjects(prev => [...prev, newProject])
    return newProject
  }, [])

  const updateProject = React.useCallback((updatedProject: Project) => {
    setProjects(prev => prev.map(project => 
      project.id === updatedProject.id ? updatedProject : project
    ))
  }, [])

  const deleteProject = React.useCallback((id: string) => {
    if (id === defaultProject.id) return // Prevent deleting default project
    setProjects(prev => prev.filter(project => project.id !== id))
    // Move tasks from deleted project to default project
    setTasks(prev => prev.map(task => 
      task.projectId === id ? { ...task, projectId: defaultProject.id } : task
    ))
    if (selectedProjectId === id) {
      setSelectedProjectId(defaultProject.id)
    }
  }, [selectedProjectId])

  const selectProject = React.useCallback((id: string | null) => {
    if (id) {
      setSelectedProjectId(id)
    }
  }, [])

  const addTag = React.useCallback((tag: string) => {
    setAvailableTags(prev => {
      if (prev.includes(tag)) return prev
      return [...prev, tag]
    })
  }, [])

  return (
    <TaskContext.Provider 
      value={{ 
        tasks, 
        groups,
        projects,
        selectedTaskId,
        selectedProjectId,
        addTask, 
        updateTask, 
        deleteTask, 
        selectTask,
        addGroup,
        updateGroup,
        deleteGroup,
        addProject,
        updateProject,
        deleteProject,
        selectProject,
        availableTags,
        addTag,
      }}
    >
      {children}
    </TaskContext.Provider>
  )
}

export function useTask() {
  const context = React.useContext(TaskContext)
  if (context === undefined) {
    throw new Error("useTask must be used within a TaskProvider")
  }
  return context
} 