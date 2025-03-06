"use client"

import * as React from "react"
import { useEditor, EditorContent } from '@tiptap/react'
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

type Task = Database['public']['Tables']['tasks']['Row'] & {
  tags?: string[];
  cursorPosition?: number;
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

export function Task({ className, taskId, isSelected = false }: TaskProps) {
  const { tasks, updateTask, addTag, selectTask, deleteTask, availableTags } = useTask()
  const task = tasks.find(t => t.id === taskId)
  const [title, setTitle] = React.useState("")
  const [isTitleFocused, setIsTitleFocused] = React.useState(false)
  const [isNewTask, setIsNewTask] = React.useState(false)
  const [tagInput, setTagInput] = React.useState("")
  const [tagSuggestions, setTagSuggestions] = React.useState<string[]>([])
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = React.useState(-1)
  const titleInputRef = React.useRef<HTMLInputElement>(null)
  const tagInputRef = React.useRef<HTMLInputElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const titleUpdateTimeoutRef = React.useRef<NodeJS.Timeout | undefined>(undefined)
  const editorUpdateTimeoutRef = React.useRef<NodeJS.Timeout | undefined>(undefined)

  const debouncedTitleUpdate = React.useCallback(
    (newTitle: string) => {
      if (task) {
        updateTask({
          ...task,
          title: newTitle
        })
      }
    },
    [task, updateTask]
  )

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value
    setTitle(newTitle)
    
    // Clear any existing timeout
    if (titleUpdateTimeoutRef.current) {
      clearTimeout(titleUpdateTimeoutRef.current)
    }
    
    // Set new timeout
    titleUpdateTimeoutRef.current = setTimeout(() => {
      debouncedTitleUpdate(newTitle)
    }, 300)
  }

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (titleUpdateTimeoutRef.current) {
        clearTimeout(titleUpdateTimeoutRef.current)
      }
    }
  }, [])

  const handleTitleBlur = () => {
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
        const currentTags = task.tags || [];
        if (!currentTags.includes(tag)) {
          updateTask({
            ...task,
            tags: [...currentTags, tag]
          })
        }
      })
      setTagInput("")
      setTagSuggestions([])
      setSelectedSuggestionIndex(-1)
      // Focus the tag input after adding tags
      requestAnimationFrame(() => {
        tagInputRef.current?.focus()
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
      const currentTags = task.tags || [];
      const suggestions = availableTags.filter(tag => 
        tag.toLowerCase().includes(value.toLowerCase()) && 
        !currentTags.includes(tag)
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
    }
  }

  const handleTagRemove = (tagToRemove: string) => {
    if (task) {
      const currentTags = task.tags || [];
      updateTask({
        ...task,
        tags: currentTags.filter(tag => tag !== tagToRemove)
      })
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false, // disable to use custom heading
        bulletList: false, // disable to use custom bulletList
        orderedList: false, // disable to use custom orderedList
        bold: false, // disable to use custom bold
        italic: false, // disable to use custom italic
        strike: false, // disable to use custom strike
        code: false, // disable to use custom code
      }),
      Heading.configure({
        levels: [1, 2, 3],
      }),
      BulletList,
      OrderedList,
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Bold,
      Italic,
      Strike,
      Code,
      Highlight,
      Link.configure({
        openOnClick: false,
      }),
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
        blur: () => {
          // Allow blur event to propagate normally
          return false
        },
        focus: () => {
          // Allow focus event to propagate normally
          return false
        }
      }
    },
    onUpdate: ({ editor }) => {
      // Clear any existing timeout
      if (editorUpdateTimeoutRef.current) {
        clearTimeout(editorUpdateTimeoutRef.current)
      }
      
      // Set new timeout for background save
      editorUpdateTimeoutRef.current = setTimeout(() => {
        if (task) {
          const currentContent = editor.getHTML()
          if (currentContent !== task.description?.replace(/<!--metadata:.*?-->/, '')) {
            updateTask({
              ...task,
              description: currentContent,
              cursorPosition: editor.state.selection.from
            })
          }
          // Ensure the editor is focused before and after autosave
          if (!editor.isFocused) {
            editor.commands.focus()
          }
        }
      }, 5000)
    },
    autofocus: false,
    editable: true,
    onCreate: ({ editor }) => {
      // Store the editor instance for later use
      if (task?.cursorPosition) {
        editor.commands.setTextSelection(task.cursorPosition)
      }
    },
    onSelectionUpdate: ({ editor }) => {
      // Save cursor position when selection changes
      if (task && editor.state.selection) {
        const cursorPosition = editor.state.selection.from
        // Don't update the task immediately on every selection change
        // Let the onUpdate handler handle it with debouncing
        if (task.cursorPosition !== cursorPosition) {
          task.cursorPosition = cursorPosition
        }
      }
    },
    immediatelyRender: true
  }, [taskId, task, updateTask])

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
    return () => {
      if (editorUpdateTimeoutRef.current) {
        clearTimeout(editorUpdateTimeoutRef.current)
      }
    }
  }, [])

  // Effect for updating title and detecting new task
  React.useEffect(() => {
    if (task) {
      setTitle(task.title)
      setIsNewTask(task.title === "Untitled Task")
    } else {
      setTitle("")
      setIsNewTask(false)
    }
  }, [task])

  // Effect for focusing the title input on new untitled tasks
  React.useEffect(() => {
    if (isNewTask && titleInputRef.current) {
      // Ensure this runs after React's commit phase
      const timeoutId = setTimeout(() => {
        if (titleInputRef.current) {
          titleInputRef.current.focus()
          titleInputRef.current.select()
          setIsTitleFocused(true)
        }
      }, 50) // Slightly longer delay to ensure it runs after other effects
      
      return () => clearTimeout(timeoutId)
    }
  }, [isNewTask])

  // Effect for updating editor content
  React.useEffect(() => {
    if (editor && task?.description && editor.getHTML() !== task.description) {
      // Only update content if editor is not focused (user not actively editing)
      if (!editor.isFocused) {
        editor.commands.setContent(task.description, false)
      }
    }
  }, [editor, task?.id, task?.description])

  // Effect for focusing tag input when task is selected
  React.useEffect(() => {
    if (!isNewTask && isSelected && task && !isTitleFocused && tagInputRef.current) {
      const timeoutId = setTimeout(() => {
        tagInputRef.current?.focus()
      }, 0)
      
      return () => clearTimeout(timeoutId)
    }
  }, [isSelected, task, isTitleFocused, isNewTask])

  const handleTitleFocus = () => {
    setIsTitleFocused(true);
    if (titleInputRef.current) {
      titleInputRef.current.select();
    }
  };

  if (!task) {
    return null
  }

  return (
    <div 
      className={cn(
        "flex flex-col gap-2 p-4 pb-6",
        isSelected && "p-4 my-2",
        className
      )}
      onClick={(e) => {
        // Only select task if we're not clicking on an input, editor, or tag-related elements
        if (!(e.target instanceof HTMLElement) || 
            (!e.target.closest('input') && 
             !e.target.closest('.ProseMirror') &&
             !e.target.closest('[data-tag-container]'))) {
          selectTask(taskId)
        }
      }}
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
          className={cn(
            "text-md font-semibold bg-transparent border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0 h-auto focus:ring-0 placeholder:text-muted-foreground/50 flex-1",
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
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteTask(taskId);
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

      {((task?.tags?.length ?? 0) > 0 || isSelected) && (
        <div className="flex flex-wrap gap-1 items-center">
          {task?.tags?.map((tag, index) => (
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
            <div className="flex items-center gap-1 relative" data-tag-container>
              <Input
                ref={tagInputRef}
                value={tagInput}
                onChange={handleTagInputChange}
                onKeyDown={handleTagKeyDown}
                placeholder="Add tag..."
                className="h-8 w-full text-sm ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent border-0 p-0"
              />
              {tagSuggestions.length > 0 && (
                <div className="absolute top-full left-0 mt-1 w-full bg-neutral-800 rounded-md shadow-lg z-10" data-tag-container>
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
              className="flex-1" 
              onClick={(e) => e.stopPropagation()}
            />
          </>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none border-0 text-sm h-auto prose-img:max-w-full prose-img:h-auto prose-img:my-4 prose-img:rounded-lg">
            <div dangerouslySetInnerHTML={{ __html: task.description?.replace(/<!--metadata:.*?-->/, '') || '<div class="text-sm text-muted-foreground">Add your description here...</div>' }} />
          </div>
        )}
      </div>
    </div>
  )
} 