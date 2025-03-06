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
import Placeholder from '@tiptap/extension-placeholder'
import { ImagePlus, Upload, Bold as BoldIcon, Italic as ItalicIcon, Strikethrough, Code as CodeIcon, 
         List, ListOrdered, CheckSquare, Heading1, Heading2, Heading3, Link as LinkIcon, Highlighter, X, Trash2, Circle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import { Input } from "@/components/ui/input"
import Image from "next/image"
import { useTask } from "@/contexts/TaskContext"
import type { Task } from "@/contexts/TaskContext"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Dynamically import Tauri APIs
const getTauriAPI = async () => {
  if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_TAURI) {
    try {
      const dialog = await import('@tauri-apps/api/dialog');
      const fs = await import('@tauri-apps/api/fs');
      return { open: dialog.open, readBinaryFile: fs.readBinaryFile };
    } catch (e) {
      console.warn('Tauri APIs not available:', e);
      return null;
    }
  }
  return null;
}

interface TaskProps {
  className?: string
  taskId: string
}

const statusOptions = [
  { value: "in-progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "blocked", label: "Blocked" },
]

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

export function Task({ className, taskId }: TaskProps) {
  const { tasks, updateTask, addTag, selectTask, deleteTask, selectedTaskId, availableTags } = useTask()
  const task = tasks.find(t => t.id === taskId)
  const [image, setImage] = React.useState<string | null>(null)
  const [title, setTitle] = React.useState("")
  const [isTitleFocused, setIsTitleFocused] = React.useState(false)
  const [tagInput, setTagInput] = React.useState("")
  const [tagSuggestions, setTagSuggestions] = React.useState<string[]>([])
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = React.useState(-1)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const titleInputRef = React.useRef<HTMLInputElement>(null)
  const tagInputRef = React.useRef<HTMLInputElement>(null)
  const titleUpdateTimeoutRef = React.useRef<NodeJS.Timeout | undefined>(undefined)
  const editorUpdateTimeoutRef = React.useRef<NodeJS.Timeout | undefined>(undefined)
  const isSelected = selectedTaskId === taskId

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

  const handleStatusChange = (value: string) => {
    if (task) {
      updateTask({
        ...task,
        status: value as "completed" | "in-progress" | "blocked"
      })
    }
  }

  const handleTagCreate = (tagValue: string = tagInput, e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) {
      e.stopPropagation()
      e.preventDefault()
    }
    const tagsToAdd = tagValue.split(',').map(tag => tag.trim()).filter(tag => tag)
    if (tagsToAdd.length > 0) {
      tagsToAdd.forEach(tag => {
        addTag(tag)
        if (task && !task.tags.includes(tag)) {
          updateTask({
            ...task,
            tags: [...task.tags, tag]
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
    if (value.trim() && !value.endsWith(',')) {
      const suggestions = availableTags.filter(tag => 
        tag.toLowerCase().includes(value.toLowerCase()) && 
        !task?.tags.includes(tag)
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
      updateTask({
        ...task,
        tags: task.tags.filter(tag => tag !== tagToRemove)
      })
    }
  }

  const handleImageUpload = async () => {
    try {
      const tauriAPI = await getTauriAPI()
      
      if (tauriAPI) {
        // Tauri environment
        const selected = await tauriAPI.open({
          multiple: false,
          filters: [{
            name: 'Image',
            extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp']
          }]
        })

        if (selected && typeof selected === 'string') {
          const fileContents = await tauriAPI.readBinaryFile(selected)
          const imageData = `data:image/jpeg;base64,${btoa(String.fromCharCode(...fileContents))}`
          setImage(imageData)
          if (task) {
            updateTask({
              ...task,
              image: imageData
            })
          }
        }
      } else {
        // Web environment
        fileInputRef.current?.click()
      }
    } catch (error) {
      console.error('Error uploading image:', error)
    }
  }

  const handleWebImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && task) {
      const reader = new FileReader()
      reader.onloadend = () => {
        const imageData = reader.result as string
        setImage(imageData)
        updateTask({
          ...task,
          image: imageData
        })
      }
      reader.readAsDataURL(file)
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
      Placeholder.configure({
        placeholder: 'Add your description here...',
        emptyEditorClass: 'text-sm text-muted-foreground',
      }),
    ],
    content: task?.description || '',
    editorProps: {
      attributes: {
        class: 'prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[200px] text-sm',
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
          if (currentContent !== task.description) {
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

  // Effect for updating title and image
  React.useEffect(() => {
    if (task) {
      setTitle(task.title)
      setImage(task.image || null)
    } else {
      setTitle("")
      setImage(null)
    }
  }, [task?.id, task?.title, task?.image, task])

  // Effect for focusing the title input on new untitled tasks
  React.useEffect(() => {
    if (task?.title === "Untitled Task") {
      // Use requestAnimationFrame to ensure DOM is ready
      requestAnimationFrame(() => {
        if (titleInputRef.current) {
          titleInputRef.current.focus();
          titleInputRef.current.select();
        }
      });
    }
  }, [task?.id, task?.title]);  // Keep both dependencies to maintain consistent array size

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
    // Only focus tag input if task exists, is selected, not a new task, and title is not being edited
    const shouldFocusTagInput = 
      isSelected && 
      task && 
      task.title !== "Untitled Task" && 
      !isTitleFocused;

    if (shouldFocusTagInput && tagInputRef.current) {
      // Use requestAnimationFrame to ensure DOM is ready
      requestAnimationFrame(() => {
        tagInputRef.current?.focus();
      });
    }
  }, [isSelected, task, isTitleFocused]);  // Include all dependencies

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
                className="p-0 hover:bg-neutral-800/50 gap-2"
              >
                <Circle className={cn("h-2 w-2", getStatusColor(task.status))} /> <span className="text-xs text-muted-foreground">{getStatusText(task.status)}</span>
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
                  <Circle className={cn("h-1 w-1", getStatusColor(option.value as "completed" | "in-progress" | "blocked"))} />
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              deleteTask(taskId)
            }}
            className="h-8 px-3 text-red-500 hover:text-red-400 hover:bg-red-500/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {(task.tags.length > 0 || isSelected) && (
        <div className="flex flex-wrap gap-1 items-center">
          {task.tags.map((tag, index) => (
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

      <div className={cn(
        "grid gap-4",
        image ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1"
      )}>
        {/* Left Column - Image Upload */}
        {image && (
          <div className="flex flex-col md:col-span-1">
            <div 
              className={cn(
                "relative flex flex-col items-center justify-center w-full h-[300px] rounded-lg border-2 border-dashed group",
                "hover:bg-accent/5 transition-colors cursor-pointer",
                "border-muted-foreground/50"
              )}
              onClick={handleImageUpload}
            >
              <Image 
                src={image} 
                alt="Uploaded preview" 
                fill
                className="object-cover rounded-lg"
              />
              {isSelected && (
                <div className="absolute top-2 right-2 p-2 rounded-full bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Upload className="h-4 w-4 text-foreground" />
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleWebImageUpload}
              />
            </div>
          </div>
        )}

        {/* Right Column - Rich Text Editor */}
        <div className={cn(
          "flex flex-col gap-2 rounded-lg",
          image ? "md:col-span-2" : "md:col-span-1"
        )}>
          {isSelected ? (
            <>
              <div className="flex flex-wrap items-center gap-1 py-2">
                {!image && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleImageUpload}
                    className="gap-2 text-foreground hover:text-foreground"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Add Image
                  </Button>
                )}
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
              </div>
              <EditorContent 
                editor={editor} 
                className="flex-1" 
                onClick={(e) => e.stopPropagation()}
              />
            </>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none border-0 text-sm h-auto">
              <div dangerouslySetInnerHTML={{ __html: task.description || '<div class="text-sm text-muted-foreground">Add your description here...</div>' }} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 