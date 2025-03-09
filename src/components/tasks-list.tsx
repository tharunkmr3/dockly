"use client"

import * as React from "react"
import { Circle, ChevronLeft, Check, Plus, MoreHorizontal, Pin, Trash2 } from "lucide-react"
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
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu"
import { useTask } from "@/contexts/TaskContext"
import { Database } from "@/types/database.types"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useDraggable } from "@dnd-kit/core"

type Task = Database['public']['Tables']['tasks']['Row']

const statusOptions = [
  { value: "todo", label: "Yet To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "blocked", label: "Blocked" },
]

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

const getStatusColor = (status: Task['status']) => {
  switch (status) {
    case "completed":
      return "bg-green-500"
    case "in_progress":
      return "bg-yellow-500"
    case "blocked":
      return "bg-red-500"
    case "todo":
    default:
      return "bg-gray-500"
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

// Group tasks by pinned status and date
const groupTasksByPinnedAndDate = (tasks: Task[]) => {
  // First sort all tasks by creation date (newest first)
  const sortedTasks = [...tasks].sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Split into pinned and unpinned, ensuring each task only appears in one section
  const pinnedTasks = sortedTasks.filter(task => task.is_pinned);
  const unpinnedTasks = sortedTasks.filter(task => !task.is_pinned);

  // Group unpinned tasks by date
  const unpinnedGroups = unpinnedTasks.reduce((acc, task) => {
    const date = new Date(task.created_at);
    const dateString = formatDate(date);
    if (!acc[dateString]) {
      acc[dateString] = [];
    }
    acc[dateString].push(task);
    return acc;
  }, {} as Record<string, Task[]>);

  return {
    pinnedTasks,
    unpinnedGroups
  };
};

interface TasksListProps {
  className?: string
}

const TaskItem = ({ task, isSelected, isChecked, isFocused, onCheck, onClick }: {
  task: Task;
  isSelected: boolean;
  isChecked: boolean;
  isFocused: boolean;
  onCheck: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: {
      type: 'task',
      task
    }
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    opacity: isDragging ? 0.3 : undefined,
  } : undefined;

  // Scroll into view when focused
  const itemRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (isFocused && itemRef.current) {
      itemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [isFocused]);

  const handleClick = (e: React.MouseEvent) => {
    // Stop event from bubbling up and prevent default behavior
    e.preventDefault();
    e.stopPropagation();

    // Only handle click if it's directly on the task container or title
    const target = e.target as HTMLElement;
    const isTaskContainer = target.closest('[data-task-container]');
    const isButton = target.closest('button');
    const isInput = target.closest('input');
    
    if (isTaskContainer && !isButton && !isInput) {
      onClick(e);
    }
  };

  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        if (itemRef) {
          // @ts-expect-error - Ref type mismatch is expected here due to dual ref usage
          itemRef.current = node;
        }
      }}
      style={style}
      data-task-id={task.id}
      data-task-container
      className={cn(
        "group relative flex flex-col p-3 hover:bg-neutral-700/30 active:bg-neutral-700 rounded-lg cursor-pointer transition-colors",
        isSelected && "bg-neutral-700",
        isChecked && "bg-neutral-800/50",
        "select-none"
      )}
      onClick={handleClick}
    >
      <div className="flex gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onCheck(e);
          }}
          className={cn(
            "mt-1 flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
            isChecked
              ? "border-blue-500 bg-blue-500" 
              : "border-neutral-500/70 hover:border-blue-500"
          )}
        >
          {isChecked && (
            <Check className="h-4 w-4 text-background" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div 
              className="flex items-center gap-2 cursor-grab active:cursor-grabbing w-[174px]" 
              {...attributes} 
              {...listeners}
            >
              {task.is_pinned && <Pin className="w-4 h-4 text-muted-foreground" />}
              <span className={cn(
                "text-sm font-medium truncate",
                task.status === "completed" && "text-muted-foreground line-through"
              )}>
                {task.title}
              </span>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0 mt-1">
              {formatTime(new Date(task.created_at))}
            </span>
          </div>
          <div className="flex items-center gap-2 h-5">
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
                <span className={cn("h-2 w-2 rounded-full inline-block -mt-[10px]", getStatusColor(task.status))} />
              </TooltipTrigger>
              <TooltipContent 
                side="right" 
                className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 text-neutral-200"
              >
                <span className={cn("h-2 w-2 rounded-full inline-block", getStatusColor(task.status))} />
                <span>{getStatusText(task.status)}</span>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  )
}

export function TasksList({ className }: TasksListProps) {
  const { 
    tasks, 
    selectedTaskId, 
    selectedProjectId,
    updateTask,
    addTask,
    deleteTask,
    selectTask
  } = useTask()
  const [isCollapsed, setIsCollapsed] = React.useState(false)
  const [selectedTasks, setSelectedTasks] = React.useState<string[]>([])
  const [isSaving, setIsSaving] = React.useState(false)
  const router = useRouter()

  // Add state for keyboard navigation
  const [focusedTaskId, setFocusedTaskId] = React.useState<string | null>(null)

  // Filter tasks by current project
  const projectTasks = React.useMemo(() => {
    return tasks.filter(task => task.project_id === selectedProjectId)
  }, [tasks, selectedProjectId])

  // Group tasks by pinned status and date
  const { pinnedTasks, unpinnedGroups } = React.useMemo(() => {
    return groupTasksByPinnedAndDate(projectTasks);
  }, [projectTasks]);

  // Create a flat array of all tasks in display order
  const orderedTasks = React.useMemo(() => {
    const allTasks: Task[] = [...pinnedTasks];
    Object.values(unpinnedGroups).forEach(tasks => {
      allTasks.push(...tasks);
    });
    return allTasks;
  }, [pinnedTasks, unpinnedGroups]);

  // Handle keyboard navigation
  const handleKeyDown = React.useCallback((e: KeyboardEvent) => {
    if (!selectedProjectId || orderedTasks.length === 0) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      
      const currentIndex = focusedTaskId 
        ? orderedTasks.findIndex(task => task.id === focusedTaskId)
        : -1;

      let nextIndex: number;
      if (e.key === 'ArrowDown') {
        nextIndex = currentIndex === -1 ? 0 : currentIndex + 1;
        if (nextIndex >= orderedTasks.length) {
          nextIndex = 0; // Wrap to first task
        }
      } else {
        nextIndex = currentIndex === -1 ? orderedTasks.length - 1 : currentIndex - 1;
        if (nextIndex < 0) {
          nextIndex = orderedTasks.length - 1; // Wrap to last task
        }
      }

      const nextTask = orderedTasks[nextIndex];
      if (nextTask) {
        setFocusedTaskId(nextTask.id);
        selectTask(nextTask.id);
        // Update URL
        router.replace(`/tasks?project=${selectedProjectId}&task=${nextTask.id}`, {
          scroll: false
        });
      }
    }
  }, [focusedTaskId, orderedTasks, selectedProjectId, router, selectTask]);

  // Add keyboard event listener
  React.useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // Update focused task when selected task changes
  React.useEffect(() => {
    if (selectedTaskId) {
      setFocusedTaskId(selectedTaskId);
    }
  }, [selectedTaskId]);

  const handleTaskClick = async (e: React.MouseEvent, taskId: string) => {
    // Prevent any default behavior and stop propagation
    e.preventDefault();
    e.stopPropagation();

    // Only proceed if we have both a project ID and task ID
    if (!selectedProjectId || !taskId) {
      console.log('[TasksList] Missing required IDs:', { selectedProjectId, taskId });
      return;
    }

    // Check if we're already on this task
    const currentTask = new URLSearchParams(window.location.search).get('task');
    if (currentTask === taskId) {
      console.log('[TasksList] Already on this task:', { taskId });
      return;
    }

    console.log('[TasksList] Task clicked:', { 
      taskId, 
      type: e.type,
      currentTask,
      selectedProjectId,
      defaultPrevented: e.defaultPrevented,
      target: e.target,
      currentTarget: e.currentTarget,
      eventPhase: e.eventPhase,
      bubbles: e.bubbles,
      cancelable: e.cancelable
    });

    try {
      console.log('[TasksList] Starting navigation to:', `/?project=${selectedProjectId}&task=${taskId}`);
      // Use replace instead of push to avoid adding to history stack
      await router.replace(`/tasks?project=${selectedProjectId}&task=${taskId}`, {
        scroll: false
      });
      console.log('[TasksList] Navigation completed');
    } catch (error: unknown) {
      console.error('[TasksList] Navigation error:', error);
    }
  };

  // Add effect to track selected task changes
  React.useEffect(() => {
    console.log('[TasksList] Selected task changed:', { selectedTaskId });
  }, [selectedTaskId]);

  // Add effect to track project changes
  React.useEffect(() => {
    console.log('[TasksList] Selected project changed:', { selectedProjectId });
  }, [selectedProjectId]);

  // Add effect to track filtered tasks
  React.useEffect(() => {
    console.log('[TasksList] Project tasks updated:', { count: projectTasks.length });
  }, [projectTasks]);

  const handleCheckboxClick = (e: React.MouseEvent, taskId: string) => {
    console.log('[TasksList] Checkbox clicked:', { taskId, type: e.type });
    e.preventDefault();
    e.stopPropagation();
    
    setSelectedTasks(prev => {
      if (prev.includes(taskId)) {
        return prev.filter(id => id !== taskId)
      } else {
        return [...prev, taskId]
      }
    })
  }

  const handleSelectAll = () => {
    if (selectedTasks.length === projectTasks.length) {
      setSelectedTasks([])
    } else {
      setSelectedTasks(projectTasks.map(task => task.id))
    }
  }

  const handleStatusChange = (status: Task['status']) => {
    selectedTasks.forEach(taskId => {
      const task = tasks.find(t => t.id === taskId)
      if (task) {
        updateTask({
          ...task,
          status
        })
      }
    })
    setSelectedTasks([])
  }

  const handleAddTask = async () => {
    if (selectedProjectId) {
      try {
        // Add a loading state to prevent double clicks
        if (isSaving) return;
        setIsSaving(true);

        const newTask = await addTask(selectedProjectId);
        if (newTask) {
          // Update URL and ensure task is selected
          await router.replace(`/tasks?project=${selectedProjectId}&task=${newTask.id}`, {
            scroll: false
          });
          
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
      } catch (error) {
        console.error('Error adding task:', error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  return (
    <div className={cn(
      "flex flex-col border-r border-border h-full transition-all duration-300 ease-in-out",
      isCollapsed ? "w-[60px]" : "w-[300px]",
      className
    )}>
      <div className="flex-shrink-0 flex items-center justify-between px-3 py-2 border-b border-border">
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
          <div className="flex items-center gap-2">
            {selectedTasks.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={5} className="w-[200px]">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Actions</DropdownMenuLabel>
                  <DropdownMenuItem onClick={handleSelectAll} className="flex items-center gap-1 p-1 pl-2 text-sm cursor-pointer">
                    {selectedTasks.length === projectTasks.length ? (
                      <>
                        <Circle className="h-2 w-2" />
                        <span>Deselect all</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-2 w-2" />
                        <span>Select all</span>
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => {
                      selectedTasks.forEach(taskId => {
                        const task = tasks.find(t => t.id === taskId)
                        if (task) {
                          deleteTask(task.id)
                        }
                      })
                      setSelectedTasks([])
                    }} 
                    className="flex items-center gap-2 p-1 pl-2 text-sm cursor-pointer text-red-500 hover:text-red-400"
                  >
                    <Trash2 className="h-2 w-2 text-red-500" /> Delete
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="flex items-center gap-2 p-1 pl-2 text-sm cursor-pointer">
                      <span className="relative flex items-center">Change status</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent sideOffset={2} alignOffset={-5}>
                      {statusOptions.map(option => (
                        <DropdownMenuItem 
                          key={option.value}
                          onClick={() => handleStatusChange(option.value as Task['status'])}
                          className="flex items-center gap-2 p-1 pl-3 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground"
                        >
                          <span className={cn("h-2 w-2 rounded-full inline-block", getStatusColor(option.value as Task['status']))} />
                          {option.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={handleAddTask}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar min-h-0">
          <div className="space-y-4">
            <TooltipProvider>
              {/* Pinned Tasks Section */}
              {pinnedTasks.length > 0 && (
                <div className="space-y-1">
                  <h3 className="text-xs font-medium text-muted-foreground px-3 mb-2 flex items-center gap-2">
                    <span>Pinned Tasks</span>
                  </h3>
                  {pinnedTasks.map((task) => (
                    <TaskItem
                      key={`pinned-${task.id}`}
                      task={task}
                      isSelected={selectedTaskId === task.id}
                      isChecked={selectedTasks.includes(task.id)}
                      isFocused={focusedTaskId === task.id}
                      onCheck={(e) => handleCheckboxClick(e, task.id)}
                      onClick={(e) => handleTaskClick(e, task.id)}
                    />
                  ))}
                </div>
              )}

              {/* Regular Tasks Section */}
              {Object.entries(unpinnedGroups).map(([dateGroup, tasks]) => (
                <div key={dateGroup} className="space-y-1">
                  <h3 className="text-xs font-medium text-muted-foreground px-3 mb-2">
                    {dateGroup}
                  </h3>
                  {tasks.map((task) => (
                    <TaskItem
                      key={`${dateGroup}-${task.id}`}
                      task={task}
                      isSelected={selectedTaskId === task.id}
                      isChecked={selectedTasks.includes(task.id)}
                      isFocused={focusedTaskId === task.id}
                      onCheck={(e) => handleCheckboxClick(e, task.id)}
                      onClick={(e) => handleTaskClick(e, task.id)}
                    />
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