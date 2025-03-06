"use client"

import * as React from "react"
import { Circle, ChevronDown, ChevronRight, Plus, MoreVertical, ChevronLeft, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTask } from "@/contexts/TaskContext"
import type { Task } from "@/contexts/TaskContext"
import { Button } from "@/components/ui/button"

const getStatusColor = (status: "completed" | "in-progress" | "blocked") => {
  switch (status) {
    case "completed":
      return "text-green-500 fill-green-500"
    case "in-progress":
      return "text-yellow-500 fill-yellow-500"
    case "blocked":
      return "text-red-500 fill-red-500"
  }
}

const getStatusText = (status: "completed" | "in-progress" | "blocked") => {
  switch (status) {
    case "completed":
      return "Ready"
    case "in-progress":
      return "In Progress"
    case "blocked":
      return "Due Date Past"
  }
}

interface TasksListProps {
  className?: string
}

export function TasksList({ className }: TasksListProps) {
  const { tasks, groups, selectedTaskId, selectTask, addTask, addGroup, deleteGroup, updateTask } = useTask()
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({})
  const [isCollapsed, setIsCollapsed] = React.useState(false)

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }))
  }

  const handleAddGroup = () => {
    const title = window.prompt("Enter group name")
    if (title) {
      addGroup(title)
    }
  }

  const handleTaskClick = (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation()
    selectTask(taskId)
  }

  const handleCheckboxClick = (e: React.MouseEvent, task: Task) => {
    e.stopPropagation()
    updateTask({
      ...task,
      status: task.status === "completed" ? "in-progress" : "completed"
    })
  }

  return (
    <div className={cn(
      "flex flex-col border-r border-border h-full transition-all duration-300 ease-in-out",
      isCollapsed ? "w-[60px]" : "w-[300px]",
      className
    )}>
      <div className="px-4 py-2 flex-none flex items-center justify-between border-b border-border">
        {!isCollapsed && <h2 className="text-xs text-muted-foreground opacity-70">Project tasks</h2>}
        <div className="flex items-center gap-2">
          {!isCollapsed && (
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleAddGroup}>
              <Plus className="h-4 w-4" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={() => setIsCollapsed(!isCollapsed)}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar min-h-0">
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.id} className="space-y-1">
              <div className="flex items-center gap-1 px-1.5">
                {!isCollapsed && (
                  <button
                    onClick={() => toggleGroup(group.id)}
                    className="p-1 hover:bg-accent rounded-md"
                  >
                    {collapsedGroups[group.id] ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                )}
                <div className="flex-1 flex items-center justify-between">
                  {!isCollapsed && <span className="text-sm font-medium">{group.title}</span>}
                  <div className="flex items-center gap-1">
                    {!isCollapsed && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6"
                        onClick={(e) => {
                          e.stopPropagation()
                          addTask(group.id)
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    )}
                    {!isCollapsed && group.id !== "inbox" && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6">
                            <MoreVertical className="h-3 w-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => deleteGroup(group.id)}>
                            Delete group
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </div>
              </div>
              {(!isCollapsed && !collapsedGroups[group.id]) && (
                <div className="space-y-1">
                  <TooltipProvider>
                    {tasks
                      .filter(task => task.groupId === group.id)
                      .map((task) => (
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
                                {new Date(task.date).toLocaleString()}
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
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
} 