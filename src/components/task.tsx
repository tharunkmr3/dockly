"use client"

import * as React from "react"
import { useEditor, EditorContent, Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Heading from '@tiptap/extension-heading'
import BulletList from '@tiptap/extension-bullet-list'
import OrderedList from '@tiptap/extension-ordered-list'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Strike from '@tiptap/extension-strike'
import Code from '@tiptap/extension-code'
import Highlight from '@tiptap/extension-highlight'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { Bold as BoldIcon, Italic as ItalicIcon, Strikethrough, Code as CodeIcon, 
         List, ListOrdered, CheckSquare, Heading1, Heading2, Heading3, Link as LinkIcon, Highlighter, X, Trash2, ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import { Input } from "@/components/ui/input"
import { useTask } from "@/contexts/TaskContext"
import type { Database } from "@/types/database.types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useRouter, usePathname, useSearchParams } from "next/navigation"

type Task = Database['public']['Tables']['tasks']['Row'] & {
  tags?: string[];
  cursorPosition?: number;
  status: "todo" | "in_progress" | "completed" | "blocked";
};

type EditorView = {
  state: {
    doc: {
      textContent: string;
    };
    selection: {
      from: number;
    };
  };
  dom: {
    innerHTML: string;
  };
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
  const { tasks, updateTask, addTag, deleteTask, availableTags } = useTask()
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
  const editorUpdateTimeoutRef = React.useRef<NodeJS.Timeout | undefined>(undefined)
  const tagUpdateTimeoutRef = React.useRef<NodeJS.Timeout | undefined>(undefined)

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

  const handleEditorUpdate = React.useCallback((editor: Editor) => {
    if (task) {
      const currentContent = editor.getHTML();
      if (currentContent !== task.description?.replace(/<!--metadata:.*?-->/, '')) {
        // Optimistically update the task description
        task.description = currentContent;
        updateTask({
          ...task,
          description: currentContent,
          cursorPosition: editor.state.selection.from
        });
      }
    }
  }, [task, updateTask]);

  const handleTagUpdate = React.useCallback((newTags: string[]) => {
    if (task) {
      // Clear any pending updates
      if (tagUpdateTimeoutRef.current) {
        clearTimeout(tagUpdateTimeoutRef.current)
      }
      
      // Schedule the update
      tagUpdateTimeoutRef.current = setTimeout(() => {
        const updatedTask = {
          id: task.id,
          tags: newTags
        }
        updateTask(updatedTask as Task)
      }, SAVE_DELAY_TYPING)
    }
  }, [task, updateTask])

  const debouncedTitleUpdate = useDebounceUpdate<string>(handleTitleUpdate, SAVE_DELAY_TYPING);
  const debouncedEditorUpdate = useDebounceUpdate<Editor>(handleEditorUpdate, SAVE_DELAY_TYPING);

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

  // Memoize the editor instance to prevent unnecessary re-renders
  const editorConfig = React.useMemo(() => ({
    extensions: [
      StarterKit.configure({
        heading: false,
        bulletList: false,
        orderedList: false,
        bold: false,
        italic: false,
        strike: false,
        code: false,
      }),
      Heading.configure({ levels: [1, 2, 3] }),
      BulletList,
      OrderedList,
      TaskList,
      TaskItem.configure({ nested: true }),
      Bold,
      Italic,
      Strike,
      Code,
      Highlight,
      Link.configure({ openOnClick: false }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-lg max-w-full h-auto my-4',
        },
      }),
      Placeholder.configure({
        placeholder: 'Add your description here...',
        emptyEditorClass: 'text-sm text-muted-foreground',
      }),
    ],
    content: task?.description?.replace(/<!--metadata:.*?-->/, '') || '',
    editorProps: {
      attributes: {
        class: 'prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[200px] text-sm prose-img:max-w-full prose-img:h-auto prose-img:my-4 prose-img:rounded-lg',
      },
      handleDOMEvents: {
        blur: (view: EditorView) => {
          if (task) {
            const currentContent = view.state.doc.textContent ? view.dom.innerHTML : '';
            if (currentContent !== task.description?.replace(/<!--metadata:.*?-->/, '')) {
              updateTask({
                ...task,
                description: currentContent,
                cursorPosition: view.state.selection.from
              });
            }
          }
          return false;
        },
        focus: () => false
      }
    },
    onUpdate: ({ editor }: { editor: Editor }) => {
      debouncedEditorUpdate(editor);
    },
    autofocus: false,
    editable: true,
    onCreate: ({ editor }: { editor: Editor }) => {
      if (task?.cursorPosition) {
        editor.commands.setTextSelection(task.cursorPosition);
      }
    },
    onSelectionUpdate: ({ editor }: { editor: Editor }) => {
      if (task && editor.state.selection) {
        const cursorPosition = editor.state.selection.from;
        if (task.cursorPosition !== cursorPosition) {
          task.cursorPosition = cursorPosition;
        }
      }
    },
    immediatelyRender: true
  }), [task, updateTask, debouncedEditorUpdate]);

  const editor = useEditor(editorConfig);

  const addImage = React.useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && editor) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result
        if (typeof result === 'string') {
          editor.chain().focus().insertContent({
            type: 'image',
            attrs: { src: result }
          }).run()
        }
      }
      reader.readAsDataURL(file)
    }
    // Reset the input so the same file can be selected again
    event.target.value = ''
  }

  const addLink = React.useCallback(() => {
    const url = window.prompt('URL')
    if (url && editor) {
      editor.chain().focus().setLink({ href: url }).run()
    }
  }, [editor])

  // Cleanup timeout on unmount
  React.useEffect(() => {
    const timeoutRef = editorUpdateTimeoutRef.current;
    return () => {
      if (timeoutRef) {
        clearTimeout(timeoutRef)
      }
    }
  }, [])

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

  // Effect for ensuring the editor is shown for new tasks
  React.useEffect(() => {
    if (isNewTask && isSelected && editor && !editor.isActive) {
      // Force the editor to be active for new tasks
      setTimeout(() => {
        editor.commands.focus();
      }, 300);
    }
  }, [isNewTask, isSelected, editor]);

  // Effect for updating editor content only when switching tasks
  React.useEffect(() => {
    if (editor && task?.description && !editor.isFocused) {
      editor.commands.setContent(task.description, false)
    }
  }, [editor, task?.id, task?.description])

  // Effect for focusing description editor when task is selected
  React.useEffect(() => {
    if (!isNewTask && isSelected && task && !isTitleFocused && editor) {
      const timeoutId = setTimeout(() => {
        editor.commands.focus()
      }, 0)
      
      return () => clearTimeout(timeoutId)
    }
  }, [isSelected, task, isTitleFocused, isNewTask, editor])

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

  // Track route changes using pathname and searchParams
  React.useEffect(() => {
    console.log('[Task] Route changed:', { 
      taskId,
      pathname,
      project: searchParams.get('project'),
      task: searchParams.get('task')
    });
  }, [pathname, searchParams, taskId]);

  // Add effect to track task selection changes
  React.useEffect(() => {
    console.log('[Task] Selection state changed:', { taskId, isSelected });
  }, [taskId, isSelected]);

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

  if (!task) {
    return null
  }

  return (
    <div 
      className={cn(
        "flex flex-col gap-2 p-4 pb-6 select-none",
        isSelected && "p-4 my-2",
        className
      )}
      data-task-id={taskId}
      onClick={handleTaskClick}
    >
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
            "text-md font-semibold bg-transparent border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0 h-auto focus:ring-0 placeholder:text-muted-foreground/50 flex-1 select-text",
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
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-3 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                onClick={(e) => e.stopPropagation()}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent onClick={(e) => e.stopPropagation()}>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Task</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this task? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={async (e) => {
                    e.stopPropagation();
                    await deleteTask(taskId);
                    // After deleting, navigate to the project without the task
                    const task = tasks.find(t => t.id === taskId);
                    if (task) {
                      router.replace(`/tasks?project=${task.project_id}`, {
                        scroll: false
                      });
                    }
                  }}
                  className="bg-red-500 hover:bg-red-600"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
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
                placeholder="Add tag..."
                className="h-8 w-full text-sm ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent border-0 p-0"
              />
              {tagSuggestions.length > 0 && (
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
      <div className="flex flex-col">
        {isSelected ? (
          <>
            <div className="flex flex-wrap items-center gap-1 py-2">
              <Toggle
                size="sm"
                pressed={editor?.isActive('heading', { level: 1 })}
                onPressedChange={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
              >
                <Heading1 className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('heading', { level: 2 })}
                onPressedChange={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              >
                <Heading2 className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('heading', { level: 3 })}
                onPressedChange={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
              >
                <Heading3 className="h-4 w-4" />
              </Toggle>
              <Separator orientation="vertical" className="mx-1 h-6" />
              <Toggle
                size="sm"
                pressed={editor?.isActive('bold')}
                onPressedChange={() => editor?.chain().focus().toggleBold().run()}
              >
                <BoldIcon className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('italic')}
                onPressedChange={() => editor?.chain().focus().toggleItalic().run()}
              >
                <ItalicIcon className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('strike')}
                onPressedChange={() => editor?.chain().focus().toggleStrike().run()}
              >
                <Strikethrough className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('code')}
                onPressedChange={() => editor?.chain().focus().toggleCode().run()}
              >
                <CodeIcon className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('highlight')}
                onPressedChange={() => editor?.chain().focus().toggleHighlight().run()}
              >
                <Highlighter className="h-4 w-4" />
              </Toggle>
              <Separator orientation="vertical" className="mx-1 h-6" />
              <Toggle
                size="sm"
                pressed={editor?.isActive('bulletList')}
                onPressedChange={() => editor?.chain().focus().toggleBulletList().run()}
              >
                <List className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('orderedList')}
                onPressedChange={() => editor?.chain().focus().toggleOrderedList().run()}
              >
                <ListOrdered className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={editor?.isActive('taskList')}
                onPressedChange={() => editor?.chain().focus().toggleTaskList().run()}
              >
                <CheckSquare className="h-4 w-4" />
              </Toggle>
              <Separator orientation="vertical" className="mx-1 h-6" />
              <Toggle
                size="sm"
                pressed={editor?.isActive('link')}
                onPressedChange={addLink}
              >
                <LinkIcon className="h-4 w-4" />
              </Toggle>
              <Toggle
                size="sm"
                pressed={false}
                onPressedChange={addImage}
              >
                <ImageIcon className="h-4 w-4" />
              </Toggle>
            </div>
            <EditorContent 
              editor={editor} 
              className="flex-1 select-text" 
              onClick={(e) => e.stopPropagation()}
            />
          </>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none border-0 text-sm h-auto prose-img:max-w-full prose-img:h-auto prose-img:my-4 prose-img:rounded-lg select-text">
            <div dangerouslySetInnerHTML={{ __html: task.description?.replace(/<!--metadata:.*?-->/, '') || '<div class="text-sm text-muted-foreground">No description added</div>' }} />
          </div>
        )}
      </div>
    </div>
  )
})

Task.displayName = "Task"; 