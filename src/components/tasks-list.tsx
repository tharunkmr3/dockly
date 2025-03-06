"use client"

import * as React from "react"
import { Circle, ChevronLeft, Check } from "lucide-react"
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

type Task = Database['public']['Tables']['tasks']['Row']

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
    selectTask, 
    updateTask 
  } = useTask()
  const [isCollapsed, setIsCollapsed] = React.useState(false)

  // Filter tasks by current project
  const projectTasks = React.useMemo(() => {
    return tasks.filter(task => task.project_id === selectedProjectId)
  }, [tasks, selectedProjectId])

  const handleTaskClick = (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation()
    selectTask(taskId)
  }

  const handleCheckboxClick = (e: React.MouseEvent, task: Task) => {
    e.stopPropagation()
    updateTask({
      ...task,
      status: task.status === "completed" ? "todo" : "completed"
    })
  }

  return (
    <div className={cn(
      "flex flex-col border-r border-border h-full transition-all duration-300 ease-in-out",
      isCollapsed ? "w-[60px]" : "w-[300px]",
      className
    )}>
      <div className="px-3.5 py-2 flex-none flex items-center border-b border-border">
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
      <div className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar min-h-0">
        <div className="space-y-1">
          <TooltipProvider>
            {projectTasks.map((task) => (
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
                      "mt-1 flex h-4 w-5 items-center justify-center rounded-full border transition-colors",
                      task.status === "completed" 
                        ? "border-green-500 bg-green-500" 
                        : "border-neutral-500/70 hover:border-green-500"
                    )}
                  >
                    {task.status === "completed" && (
                      <Check className="h-3 w-3 text-background" />
                    )}
                  </button>
                  <div className="flex-col gap-1.5 justify-between w-full">
                    <div className={cn(
                      "text-sm font-medium w-full text-ellipsis overflow-hidden whitespace-nowrap",
                      task.status === "completed" && "text-muted-foreground line-through"
                    )}>
                      {task.title}
                    </div>
                    <div className="text-xs text-muted-foreground opacity-70">
                      {new Date(task.created_at).toLocaleString()}
                    </div>
                  </div>
                  <Tooltip>
                    <TooltipTrigger>
                      <div className="relative z-10">
                        <Circle 
                          className={cn("size-2", "mt-1.5", getStatusColor(task.status))}
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="flex items-center gap-2">
                      <Circle className={cn("size-2", getStatusColor(task.status))} />
                      <span>{getStatusText(task.status)}</span>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            ))}
          </TooltipProvider>
        </div>
      </div>
    </div>
  )
} 