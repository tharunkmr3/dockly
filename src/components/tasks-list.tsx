"use client"

import * as React from "react"
import { Circle, ChevronLeft, Check, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useTask } from "@/contexts/TaskContext"
import { Database } from "@/types/database.types"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

type Task = Database['public']['Tables']['tasks']['Row']

const formatDate = (date: Date) => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  } else if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  } else {
    return date.toLocaleDateString('en-US', { 
      weekday: 'short',
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
  }
};

const formatTime = (date: Date) => {
  return date.toLocaleTimeString('en-US', { 
    hour: 'numeric',
    minute: '2-digit',
    hour12: true 
  });
};

const groupTasksByDate = (tasks: Task[]) => {
  const groups = tasks.reduce((acc, task) => {
    const date = new Date(task.created_at);
    const dateString = formatDate(date);
    if (!acc[dateString]) {
      acc[dateString] = [];
    }
    acc[dateString].push(task);
    return acc;
  }, {} as Record<string, Task[]>);

  // Sort tasks within each group by created_at
  Object.keys(groups).forEach(key => {
    groups[key].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  });

  return groups;
};

const getStatusColor = (status: Task['status']) => {
  switch (status) {
    case "completed":
      return "text-green-500 fill-green-500"
    case "in_progress":
      return "text-yellow-500 fill-yellow-500"
    case "blocked":
      return "text-red-500 fill-red-500"
    case "todo":
    default:
      return "text-neutral-500 fill-neutral-500"
  }
}

const getStatusText = (status: Task['status']) => {
  switch (status) {
    case "completed":
      return "Completed"
    case "in_progress":
      return "In Progress"
    case "blocked":
      return "Blocked"
    case "todo":
    default:
      return "Yet To Do"
  }
}

interface TasksListProps {
  className?: string
}

export function TasksList({ className }: TasksListProps) {
  const { 
    tasks, 
    selectedTaskId, 
    selectedProjectId,
    updateTask,
    addTask 
  } = useTask()
  const [isCollapsed, setIsCollapsed] = React.useState(false)
  const router = useRouter()

  // Filter tasks by current project
  const projectTasks = React.useMemo(() => {
    return tasks.filter(task => task.project_id === selectedProjectId)
  }, [tasks, selectedProjectId])

  // Group tasks by date
  const groupedTasks = React.useMemo(() => {
    return groupTasksByDate(projectTasks);
  }, [projectTasks]);

  const handleTaskClick = (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation()
    if (selectedProjectId) {
      router.push(`/?project=${selectedProjectId}&task=${taskId}`);
    }
    setTimeout(() => {
      const editor = document.querySelector(`[data-task-id="${taskId}"] .ProseMirror`)
      if (editor instanceof HTMLElement) {
        editor.focus()
      }
    }, 100)
  }

  const handleCheckboxClick = (e: React.MouseEvent, task: Task) => {
    e.stopPropagation()
    updateTask({
      ...task,
      status: task.status === "completed" ? "todo" : "completed"
    })
  }

  const handleAddTask = async () => {
    if (selectedProjectId) {
      const newTask = await addTask(selectedProjectId);
      if (newTask) {
        // Update URL and ensure task is selected
        router.push(`/?project=${selectedProjectId}&task=${newTask.id}`);
        
        // Focus the title input after navigation with multiple attempts
        const focusInput = () => {
          const titleInput = document.querySelector(`[data-task-id="${newTask.id}"] input[type="text"]`);
          if (titleInput instanceof HTMLInputElement) {
            titleInput.focus();
            titleInput.select();
            
            // Ensure the task is visible in the list
            const taskElement = document.querySelector(`[data-task-id="${newTask.id}"]`);
            if (taskElement) {
              taskElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            
            return true;
          }
          return false;
        };
        
        // Try multiple times with increasing delays
        setTimeout(() => {
          if (!focusInput()) {
            setTimeout(() => {
              if (!focusInput()) {
                setTimeout(focusInput, 300);
              }
            }, 200);
          }
        }, 100);
      }
    }
  };

  return (
    <div className={cn(
      "flex flex-col border-r border-border h-full transition-all duration-300 ease-in-out",
      isCollapsed ? "w-[60px]" : "w-[300px]",
      className
    )}>
      <div className="px-3.5 py-2 flex-none flex items-center justify-between border-b border-border">
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={() => setIsCollapsed(!isCollapsed)}
          >
            {isCollapsed ? <ChevronLeft className="h-4 w-4 rotate-180" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
          {!isCollapsed && <h2 className="text-xs text-muted-foreground">Project tasks</h2>}
        </div>
        {!isCollapsed && (
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleAddTask}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar min-h-0">
          <div className="space-y-4">
            <TooltipProvider>
              {Object.entries(groupedTasks).map(([dateGroup, tasks]) => (
                <div key={dateGroup} className="space-y-1">
                  <h3 className="text-xs font-medium text-muted-foreground px-3 mb-2">
                    {dateGroup}
                  </h3>
                  {tasks.map((task) => (
                    <div
                      key={task.id}
                      className={cn(
                        "group relative flex flex-col p-3 hover:bg-neutral-700/30 active:bg-neutral-700 rounded-lg cursor-pointer transition-colors",
                        selectedTaskId === task.id && "bg-neutral-700"
                      )}
                      onClick={(e) => handleTaskClick(e, task.id)}
                    >
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => handleCheckboxClick(e, task)}
                          className={cn(
                            "mt-1 flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
                            task.status === "completed" 
                              ? "border-green-500 bg-green-500" 
                              : "border-neutral-500/70 hover:border-green-500"
                          )}
                        >
                          {task.status === "completed" && (
                            <Check className="h-4 w-4 text-background" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <span className={cn(
                              "text-sm font-medium truncate",
                              task.status === "completed" && "text-muted-foreground line-through"
                            )}>
                              {task.title}
                            </span>
                            <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0 mt-1">
                              {formatTime(new Date(task.created_at))}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 min-w-0">
                              {task.description ? (
                                <div className="text-xs text-muted-foreground opacity-70 line-clamp-1">
                                  {task.description.replace(/<[^>]*>/g, '')}
                                </div>
                              ) : (
                                <div className="text-xs text-muted-foreground opacity-70 line-clamp-1">
                                  No description added
                                </div>
                              )}
                            </div>
                            <Tooltip>
                              <TooltipTrigger>
                                <Circle className={cn("size-2", getStatusColor(task.status))} />
                              </TooltipTrigger>
                              <TooltipContent 
                                side="right" 
                                className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 text-neutral-200"
                              >
                                <Circle className={cn("size-2", getStatusColor(task.status))} />
                                <span>{getStatusText(task.status)}</span>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </TooltipProvider>
          </div>
        </div>
      )}
    </div>
  )
} 