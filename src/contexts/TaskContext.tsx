import * as React from "react"

export interface Task {
  id: string
  title: string
  description: string
  status: "completed" | "in-progress" | "blocked"
  image?: string
  date: string
  groupId?: string
  tags: string[]
  cursorPosition?: number
}

export interface TaskGroup {
  id: string
  title: string
  color?: string
}

interface TaskContextType {
  tasks: Task[]
  groups: TaskGroup[]
  selectedTaskId: string | null
  addTask: (groupId?: string) => void
  updateTask: (task: Task) => void
  deleteTask: (id: string) => void
  selectTask: (id: string | null) => void
  addGroup: (title: string) => void
  updateGroup: (group: TaskGroup) => void
  deleteGroup: (id: string) => void
  availableTags: string[]
  addTag: (tag: string) => void
}

const TaskContext = React.createContext<TaskContextType | undefined>(undefined)

const defaultGroups: TaskGroup[] = [
  { id: "inbox", title: "Inbox" },
]

const defaultTags: string[] = [
  "Feature", "Bug", "Documentation", "Design", "Testing", "Research"
]

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [groups, setGroups] = React.useState<TaskGroup[]>(defaultGroups)
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null)
  const [availableTags, setAvailableTags] = React.useState<string[]>(defaultTags)

  const addTask = React.useCallback((groupId: string = "inbox") => {
    const newTask: Task = {
      id: Math.random().toString(36).substring(7),
      title: "Untitled Task",
      description: "",
      status: "in-progress",
      date: new Date().toISOString(),
      groupId,
      tags: [],
    }
    setTasks(prev => [...prev, newTask])
    setSelectedTaskId(newTask.id)
  }, [])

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
        selectedTaskId, 
        addTask, 
        updateTask, 
        deleteTask, 
        selectTask,
        addGroup,
        updateGroup,
        deleteGroup,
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