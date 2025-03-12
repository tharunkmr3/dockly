"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { useTask } from "@/contexts/TaskContext"
import type { Database } from "@/types/database.types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Editor } from "./blocknote_editor/DynamicEditor"

type Task = Database['public']['Tables']['tasks']['Row'] & {
  tags?: string[];
  status: "todo" | "in_progress" | "completed" | "blocked";
};

interface TaskProps {
  className?: string
  taskId: string
  isSelected?: boolean
}

const statusOptions = [
  { value: "todo", label: "Yet To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "blocked", label: "Blocked" },
]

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

const useDebounceUpdate = <T,>(callback: (value: T) => void, delay: number) => {
  const timeoutRef = React.useRef<NodeJS.Timeout>();
  const lastEditTimeRef = React.useRef<number>(Date.now());

  const debouncedUpdate = React.useCallback((value: T) => {
    const now = Date.now();
    const timeSinceLastEdit = now - lastEditTimeRef.current;
    lastEditTimeRef.current = now;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    const effectiveDelay = timeSinceLastEdit > 1000 ? delay : delay * 2;
    
    timeoutRef.current = setTimeout(() => {
      callback(value);
    }, effectiveDelay);
  }, [callback, delay]);

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return debouncedUpdate;
};

export const Task = React.memo(({ className, taskId, isSelected = false }: TaskProps): React.ReactElement | null => {
  const { tasks, updateTask, addTag, availableTags } = useTask()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const task = tasks.find(t => t.id === taskId)
  const [localTags, setLocalTags] = React.useState<string[]>(task?.tags || [])
  const [title, setTitle] = React.useState(task?.title || "")
  const [isTitleFocused, setIsTitleFocused] = React.useState(false)
  const [isNewTask, setIsNewTask] = React.useState(task?.title === "Untitled Task")
  const [tagInput, setTagInput] = React.useState("")
  const [tagSuggestions, setTagSuggestions] = React.useState<string[]>([])
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = React.useState(-1)
  const titleInputRef = React.useRef<HTMLInputElement>(null)
  const tagInputRef = React.useRef<HTMLInputElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const titleUpdateTimeoutRef = React.useRef<NodeJS.Timeout | undefined>(undefined)
  const [isTagInputFocused, setIsTagInputFocused] = React.useState(false)

  const SAVE_DELAY_TYPING = 500; // 0.5s delay while typing

  // Update localTags when task changes
  React.useEffect(() => {
    if (task?.tags) {
      setLocalTags(task.tags)
    }
  }, [task?.tags])

  const handleTitleUpdate = React.useCallback((newTitle: string) => {
    if (task) {
      // Optimistically update the task title
      task.title = newTitle;
      updateTask({ ...task, title: newTitle });
    }
  }, [task, updateTask]);

  const debouncedTitleUpdate = useDebounceUpdate<string>(handleTitleUpdate, SAVE_DELAY_TYPING);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('[Task] Title changed:', { taskId, newValue: e.target.value });
    const newTitle = e.target.value;
    setTitle(newTitle);
    debouncedTitleUpdate(newTitle);
  };

  const handleTitleBlur = () => {
    console.log('[Task] Title blur:', { taskId, currentTitle: title });
    setIsTitleFocused(false)
    // Clear any pending timeout
    if (titleUpdateTimeoutRef.current) {
      clearTimeout(titleUpdateTimeoutRef.current)
    }
    // Update immediately on blur
    if (task && title !== task.title) {
      updateTask({
        ...(task as Task),
        title: title
      })
    }
  }

  const handleStatusChange = async (value: string) => {
    if (task) {
      try {
        await updateTask({
          ...task,
          status: value as Task['status']
        });
      } catch (error) {
        console.error('Error updating task status:', error);
      }
    }
  }

  const handleTagCreate = (tagValue: string = tagInput, e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) {
      e.stopPropagation()
      e.preventDefault()
    }
    const tagsToAdd = tagValue.split(',').map(tag => tag.trim()).filter(tag => tag)
    if (tagsToAdd.length > 0 && task) {
      tagsToAdd.forEach(tag => {
        addTag(tag)
      })
      
      // Update local state immediately
      const newTags = [...new Set([...localTags, ...tagsToAdd])]
      setLocalTags(newTags)
      
      // Schedule the update
      handleTagUpdate(newTags)
      
      setTagInput("")
      setTagSuggestions([])
      setSelectedSuggestionIndex(-1)
      
      // Focus the tag input after adding tags
      requestAnimationFrame(() => {
        if (tagInputRef.current) {
          tagInputRef.current.focus()
        }
      })
    }
  }

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation()
    const value = e.target.value
    setTagInput(value)
    
    if (value.includes(',')) {
      handleTagCreate(value)
      return
    }

    // Show suggestions only if there's input and it doesn't end with a comma
    if (value.trim() && !value.endsWith(',') && task) {
      const suggestions = availableTags.filter(tag => 
        tag.toLowerCase().includes(value.toLowerCase()) && 
        !localTags.includes(tag)
      )
      setTagSuggestions(suggestions)
      setSelectedSuggestionIndex(-1)
    } else {
      setTagSuggestions([])
      setSelectedSuggestionIndex(-1)
    }
  }

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation()
    if (e.key === 'Enter') {
      e.preventDefault()
      if (selectedSuggestionIndex >= 0 && tagSuggestions[selectedSuggestionIndex]) {
        handleTagCreate(tagSuggestions[selectedSuggestionIndex], e)
      } else {
        handleTagCreate(tagInput, e)
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedSuggestionIndex(prev => 
        prev < tagSuggestions.length - 1 ? prev + 1 : prev
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedSuggestionIndex(prev => prev > -1 ? prev - 1 : -1)
    } else if (e.key === 'Backspace' && tagInput === '' && localTags.length > 0) {
      e.preventDefault()
      // Remove the last tag
      const lastTag = localTags[localTags.length - 1]
      handleTagRemove(lastTag)
    }
  }

  const handleTagRemove = (tagToRemove: string) => {
    if (task) {
      // Update local state immediately
      const newTags = localTags.filter(tag => tag !== tagToRemove)
      setLocalTags(newTags)
      
      // Schedule the update
      handleTagUpdate(newTags)
      
      // Focus the tag input after removing a tag
      requestAnimationFrame(() => {
        if (tagInputRef.current) {
          tagInputRef.current.focus()
        }
      })
    }
  }

  const handleTagUpdate = React.useCallback((newTags: string[]) => {
    if (task) {
      // Clear any pending updates
      if (titleUpdateTimeoutRef.current) {
        clearTimeout(titleUpdateTimeoutRef.current)
      }
      
      // Update immediately without delay since tags are discrete actions
      const updatedTask = {
        ...task,  // Preserve other task properties
        tags: newTags
      }
      updateTask(updatedTask)
    }
  }, [task, updateTask])

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Reset the input so the same file can be selected again
    event.target.value = ''
  }

  const handleTaskClick = async (e: React.MouseEvent) => {
    // Only handle click if it's directly on the task container
    const target = e.target as HTMLElement;
    const isButton = target.closest('button');
    const isInput = target.closest('input');
    const isEditor = target.closest('.ProseMirror');
    
    // Don't trigger selection if clicking on interactive elements
    if (isButton || isInput || isEditor || isSelected) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    if (task?.project_id) {
      try {
        await router.replace(`/tasks?project=${task.project_id}&task=${taskId}`, {
          scroll: false
        });
      } catch (error) {
        console.error('[Task] Navigation error:', error);
      }
    }
  };

  // Effect for updating title and detecting new task
  React.useEffect(() => {
    if (task) {
      setTitle(task.title)
      const isUntitledTask = task.title === "Untitled Task";
      setIsNewTask(isUntitledTask)
      
      // If this is a new task and it's selected, focus the title input
      if (isUntitledTask && isSelected && titleInputRef.current) {
        setTimeout(() => {
          titleInputRef.current?.focus();
          titleInputRef.current?.select();
          setIsTitleFocused(true);
        }, 150);
      }
    } else {
      setTitle("")
      setIsNewTask(false)
    }
  }, [task, isSelected])

  // Additional effect for focusing the title input on new untitled tasks
  React.useEffect(() => {
    if (isNewTask && isSelected && titleInputRef.current) {
      // Ensure this runs after React's commit phase
      const timeoutId = setTimeout(() => {
        if (titleInputRef.current) {
          titleInputRef.current.focus()
          titleInputRef.current.select()
          setIsTitleFocused(true)
        }
      }, 200) // Longer delay to ensure it runs after other effects
      
      return () => clearTimeout(timeoutId)
    }
  }, [isNewTask, isSelected])

  // Effect that runs when a task becomes selected
  React.useEffect(() => {
    if (isSelected && isNewTask && titleInputRef.current) {
      const timeoutId = setTimeout(() => {
        titleInputRef.current?.focus();
        titleInputRef.current?.select();
        setIsTitleFocused(true);
      }, 250);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isSelected, isNewTask]);

  // Track route changes using pathname and searchParams
  React.useEffect(() => {
    console.log('[Task] Route changed:', { 
      taskId,
      pathname,
      project: searchParams?.get('project') || null,
      task: searchParams?.get('task') || null
    });
  }, [pathname, searchParams, taskId]);

  // Add effect to track task selection changes
  React.useEffect(() => {
    console.log('[Task] Selection state changed:', { taskId, isSelected });
  }, [taskId, isSelected]);

  const handleTitleFocus = () => {
    setIsTitleFocused(true);
    // Use a small timeout to ensure the input is properly focused and selected
    setTimeout(() => {
      if (titleInputRef.current) {
        titleInputRef.current.focus();
        titleInputRef.current.select();
      }
    }, 10);
  };

  if (!task) {
    return null
  }

  return (
    <div 
      className={cn(
        "flex flex-col gap-2 p-4 pb-6 select-none",
        isSelected && "p-4",
        className
      )}
      data-task-id={taskId}
      onClick={handleTaskClick}
    >
      <div className="px-0 flex flex-col gap-3">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        onChange={handleImageUpload}
      />
      <div className="flex items-center gap-4">
        <Input
          ref={titleInputRef}
          value={title}
          onChange={handleTitleChange}
          placeholder="Untitled Task"
          onFocus={handleTitleFocus}
          onBlur={handleTitleBlur}
          onClick={(e) => e.stopPropagation()}
          type="text"
          className={cn(
            "text-xl font-semibold bg-transparent border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0 h-auto focus:ring-0 placeholder:text-muted-foreground/50 flex-1 select-text",
            !title && "text-muted-foreground/50",
            isTitleFocused && ""
          )}
        />
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="p-0 hover:bg-neutral-800/50 gap-2 text-left"
              >
                <span className={cn("h-2 w-2 rounded-full inline-block", getStatusColor(task.status))} /> <span className="text-xs text-muted-foreground">{getStatusText(task.status)}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {statusOptions.map(option => (
                <DropdownMenuItem
                  key={option.value}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleStatusChange(option.value)
                  }}
                  className="flex items-center gap-2"
                >
                  <span className={cn("h-2 w-2 rounded-full inline-block", getStatusColor(option.value as Task['status']))} />
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {((localTags.length ?? 0) > 0 || isSelected) && (
        <div className="flex flex-wrap gap-1 items-center">
          {localTags.map((tag, index) => (
            <Badge 
              key={`${taskId}-${tag}-${index}`} 
              variant="secondary" 
              className={cn(
                "gap-1 pr-2 bg-neutral-700/50 hover:bg-neutral-700/70 text-neutral-200",
                isSelected && "hover:bg-neutral-700/70"
              )}
            >
              {tag}
              {isSelected && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-4 w-4 hover:bg-transparent p-0 hover:text-red-400"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleTagRemove(tag)
                  }}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </Badge>
          ))}
          {isSelected && (
            <div className="flex items-center gap-1 relative flex-1 min-w-40" data-tag-container>
              <Input
                ref={tagInputRef}
                value={tagInput}
                onChange={handleTagInputChange}
                onKeyDown={handleTagKeyDown}
                onFocus={() => setIsTagInputFocused(true)}
                onBlur={() => {
                  setIsTagInputFocused(false);
                  // Add a small delay to allow click events to process
                  setTimeout(() => {
                    if (tagSuggestions.length > 0) {
                      setTagSuggestions([]);
                    }
                  }, 200);
                }}
                placeholder="Add tag..."
                className={cn(
                  "h-8 w-full text-sm ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent border-0 p-0",
                  isTagInputFocused && "ring-2 ring-primary"
                )}
              />
              {tagSuggestions.length > 0 && isTagInputFocused && (
                <div className="absolute top-full left-0 mt-1 min-w-60 bg-neutral-800 rounded-md shadow-lg z-10 max-h-40 overflow-y-auto" data-tag-container>
                  {tagSuggestions.map((suggestion, index) => (
                    <div
                      key={suggestion}
                      className={cn(
                        "px-3 py-2 text-sm cursor-pointer hover:bg-neutral-700",
                        selectedSuggestionIndex === index && "bg-neutral-700"
                      )}
                      onClick={(e) => handleTagCreate(suggestion, e)}
                    >
                      {suggestion}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <Separator orientation="horizontal" className="mt-2" />
      </div>
      <div onClick={(e) => e.stopPropagation()} className="h-full flex-1 overflow-hidden pt-4">
        <Editor task={task} />
      </div>

    </div>
  )
})

Task.displayName = "Task"; 