import * as React from "react"
import Image from "next/image"
import { useRouter, usePathname } from "next/navigation"
import {
  User,
  LogOut,
  CreditCard,
  Bell,
  Sparkles,
  ChevronsUpDown,
  Folder,
  Search,
  Plus,
  Trash2,
  Settings2,
  RotateCw,
  ChevronDown,
  Calendar
} from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarInput
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { cn, isTauri } from "@/lib/utils"
import { useSidebar } from "@/components/ui/sidebar"
import { useTask } from "@/contexts/TaskContext"
import { Button } from "./ui/button"
import { useAuthContext } from "@/contexts/AuthContext"
import { toast } from "sonner"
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
import { useDroppable } from "@dnd-kit/core"

export function SearchForm({ onSearch, ...props }: React.ComponentProps<"form"> & { onSearch: (query: string) => void }) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <form onSubmit={handleSubmit} {...props}>
      <SidebarGroup className="py-0">
        <SidebarGroupContent className="relative">
          <Label htmlFor="search" className="sr-only">
            Search
          </Label>
          <SidebarInput
            id="search"
            placeholder="Search projects"
            className="pl-8 bg-neutral-800 rounded-lg focus-visible:ring-0.5 focus-visible:ring-offset-0.5 h-8 select-text"
            onChange={(e) => onSearch(e.target.value)}
          />
          <Search className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 select-none opacity-50" />
        </SidebarGroupContent>
      </SidebarGroup>
    </form>
  )
}

export function S_Footer({ className }: { className?: string }) {
  const router = useRouter();
  const { user, signOut } = useAuthContext();
  const userName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'User';

  const handleLogout = async () => {
    try {
      const { error } = await signOut();
      if (error) {
        toast.error("Error", {
          description: "Failed to log out. Please try again."
        });
        return;
      }
      router.push('/login');
    } catch (err) {
      console.error('Logout error:', err);
      toast.error("Error", {
          description: "An unexpected error occurred. Please try again."
      });
    }
  };

  const navigateToAccount = () => {
    router.push('/account');
  };

  return (
    <SidebarFooter className={cn("border-t border-border", className)}>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton asChild>
                <a className="flex items-center gap-3 cursor-pointer">
                  <Avatar className="size-8 bg-sidebar-primary ring-1 ring-gray-700">
                    <AvatarFallback>{userName.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col gap-0.5 text-left">
                    <span className="font-medium">{userName}</span>
                    <span className="text-xs text-muted-foreground">{user?.email}</span>
                  </div>
                  <ChevronsUpDown className="ml-auto" />
                </a>
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent 
              side="right"
              align="start" 
              className="min-w-[200px] bg-background text-foreground border border-border shadow-lg"
            >
              <div className="flex items-center gap-3 p-3">
                <Avatar className="size-10 bg-sidebar-primary ring-1 ring-gray-700">
                  <AvatarFallback>{userName.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium">{userName}</span>
                  <span className="text-xs text-muted-foreground">{user?.email}</span>
                </div>
              </div>
              <DropdownMenuItem className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground">
                <Sparkles className="size-4" />
                Upgrade to Pro
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[hsl(var(--separator))]" />
              <DropdownMenuItem 
                className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground"
                onClick={navigateToAccount}
              >
                <User className="size-4" />
                Account Settings
              </DropdownMenuItem>
              <DropdownMenuItem className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground">
                <CreditCard className="size-4" />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground">
                <Bell className="size-4" />
                Notifications
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground"
                onClick={() => router.push('/settings')}
              >
                <Settings2 className="size-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[hsl(var(--separator))]" />
              <DropdownMenuItem 
                className="flex items-center gap-2 text-red-600 dark:text-red-400 focus:bg-accent focus:text-red-600 dark:focus:text-red-400"
                onClick={handleLogout}
              >
                <LogOut className="size-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  )
}
    

export function AppSidebar({ 
  activeDroppableId,
  ...props 
}: React.ComponentProps<typeof Sidebar> & { 
  activeDroppableId?: string | null 
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const { 
    projects, 
    selectedProjectId, 
    addProject, 
    updateProject, 
    deleteProject, 
    selectProject,
    refreshProjects,
    isLoading 
  } = useTask();
  const [editingProjectId, setEditingProjectId] = React.useState<string | null>(null);
  const [editingName, setEditingName] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isProjectsExpanded, setIsProjectsExpanded] = React.useState(true);
  const [isToolsExpanded, setIsToolsExpanded] = React.useState(true);
  const editInputRef = React.useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const isTauriApp = isTauri();
  
  const shouldHide = !isMobile && state === "collapsed";

  // Deselect project when not on tasks page
  React.useEffect(() => {
    if (pathname !== '/tasks' && selectedProjectId) {
      selectProject(null);
    }
  }, [pathname, selectedProjectId, selectProject]);

  // Filter projects based on search query
  const filteredProjects = React.useMemo(() => {
    const sorted = [...projects].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    if (!searchQuery.trim()) return sorted;
    return sorted.filter(project => 
      project.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [projects, searchQuery]);

  // Reset mobile sidebar state when transitioning to mobile view
  React.useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [isMobile, setOpenMobile]);

  const handleAddProject = async () => {
    // Find projects with the same base name "New Project"
    const baseTitle = "New Project";
    const similarProjects = projects.filter(p => 
      p.title === baseTitle || p.title.match(new RegExp(`^${baseTitle} \\(\\d+\\)$`))
    );

    let newTitle = baseTitle;
    if (similarProjects.length > 0) {
      // Find the highest number used
      const numbers = similarProjects
        .map(p => {
          const match = p.title.match(/\((\d+)\)$/);
          return match ? parseInt(match[1]) : 0;
        });
      const highestNumber = Math.max(...numbers, 0);
      newTitle = `${baseTitle} (${highestNumber + 1})`;
    }

    const newProject = await addProject(newTitle);
    setEditingProjectId(newProject.id);
    setEditingName(newTitle);
    
    // Use router instead of directly updating state
    router.replace(`/tasks?project=${newProject.id}`, {
      scroll: false
    });
    
    // Focus the input after it's rendered
    setTimeout(() => {
      if (editInputRef.current) {
        editInputRef.current.focus();
        editInputRef.current.select();
      }
    }, 0);
  };

  const handleStartEditing = (project: { id: string, title: string }, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setEditingProjectId(project.id);
    setEditingName(project.title);
  };

  const handleFinishEditing = React.useCallback(async (forceSave: boolean = true) => {
    if (editingProjectId && editingName.trim() && forceSave) {
      const project = projects.find(p => p.id === editingProjectId);
      if (project && project.title !== editingName.trim()) {
        await updateProject({ ...project, title: editingName.trim() });
      }
    }
    const cursorPosition = editInputRef.current ? editInputRef.current.selectionStart : 0;
    setEditingProjectId(null);
    setEditingName("");
    if (editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.setSelectionRange(cursorPosition, cursorPosition);
    }
  }, [editingProjectId, editingName, projects, updateProject]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      handleFinishEditing(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      handleFinishEditing(false);
    }
  };

  const ProjectDroppable = ({ project, children }: { project: { id: string }, children: React.ReactNode }) => {
    const { isOver, setNodeRef } = useDroppable({
      id: project.id,
      data: {
        type: 'project',
        project
      }
    });
  
    return (
      <div 
        ref={setNodeRef}
        className={cn(
          "relative",
          isOver && "after:absolute after:inset-0 after:rounded-lg after:border-1 after:border-blue-500 after:bg-blue-500/10"
        )}
      >
        {children}
      </div>
    );
  };

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (editInputRef.current && !editInputRef.current.contains(event.target as Node)) {
        handleFinishEditing(true);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [editInputRef, handleFinishEditing]);

  // Define a ref to store the cursor position
  const cursorPositionRef = React.useRef<number>(0);

  React.useLayoutEffect(() => {
    if (editInputRef.current) {
      // Restore cursor position after state update
      editInputRef.current.setSelectionRange(cursorPositionRef.current, cursorPositionRef.current);
    }
  }, [editingName]);

  return (
    <Sidebar 
      variant="sidebar"
      collapsible="offcanvas"
      className={cn(
        "group-data-[side=left]:border-r-0 group-data-[side=right]:border-l-0 h-full",
        isMobile ? "bg-neutral-700" : "bg-neutral-950",
        "transition-all duration-300 ease-in-out",
        "w-64 h-full",
        "md:translate-x-0",
        "md:relative",
        "flex flex-col select-none",
        state === "collapsed" && "md:w-0",
        props.className
      )} 
      {...props}
    >
      <SidebarHeader className="flex-shrink-0 select-none" data-tauri-drag-region={isTauriApp}>
        <div className={cn(
          "flex items-center gap-2 px-2 pt-[5px] pb-2 ml-16 pointer-events-none",
          shouldHide && "justify-center pl-6"
        )}>
          <Image src="/dockly-app-icon.svg" alt="Dockly" width={24} height={24} className="-mt-1 pointer-events-none" draggable="false" />
          <Image 
            src="/dockly-logo-light-full.svg" 
            alt="Dockly" 
            width={100} 
            height={24}
            style={{ height: 'auto' }}
            className={cn(
              "transition-opacity duration-200 pointer-events-none",
              shouldHide && "opacity-0"
            )}
            draggable="false"
          />
        </div>
        <div className={cn(
          "transition-opacity duration-200",
          isTauriApp && "pointer-events-auto [data-tauri-drag-region=false]",
          shouldHide && "opacity-0"
        )}>
          <SearchForm onSearch={setSearchQuery} />
        </div>
      </SidebarHeader>
      <SidebarContent className="flex-1 overflow-y-auto">
        <SidebarGroup>
          <div className="flex items-center justify-between mb-1 pl-3 pr-2">
            <div 
              className="flex items-center cursor-pointer" 
              onClick={() => setIsProjectsExpanded(!isProjectsExpanded)}
            >
              <ChevronDown 
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  isProjectsExpanded ? "transform rotate-0" : "transform -rotate-90"
                )} 
              />
              <SidebarGroupLabel className={cn(
                "transition-opacity duration-200 py-0",
                shouldHide && "opacity-0"
              )}>
                Projects {filteredProjects.length !== projects.length && `(${filteredProjects.length})`}
              </SidebarGroupLabel>
            </div>
            <div className="flex items-center">
            <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-6 w-6",
                  "transition-opacity duration-200",
                  shouldHide && "opacity-0",
                  isLoading && "animate-spin"
                )}
                onClick={refreshProjects}
                disabled={isLoading}
              >
                <RotateCw className="h-[12px] w-[12px] opacity-50 hover:opacity-0" />
              </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-6 w-6",
                "transition-opacity duration-200",
                shouldHide && "opacity-0"
              )}
              onClick={handleAddProject}
            >
              <Plus className="h-4 w-4" />
            </Button>
            </div>
          </div>
          <SidebarGroupContent className={cn(
            "transition-all duration-200",
            !isProjectsExpanded && "h-0 overflow-hidden"
          )}>
            <SidebarMenu>
              {filteredProjects.map((project) => (
                <ProjectDroppable key={project.id} project={project}>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      className={cn(
                        "flex items-center gap-2 w-full rounded-lg transition-colors hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-700 relative group",
                        selectedProjectId === project.id && "bg-neutral-800",
                        activeDroppableId === project.id && "ring-2 ring-blue-500"
                      )}
                    >
                      <div className="group relative">
                        <div
                          onClick={async (e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            
                            // Only switch if it's a different project
                            if (project.id !== selectedProjectId) {
                              // Update state first
                              selectProject(project.id);
                              
                              // Then update URL without triggering a navigation
                              router.replace(`/tasks?project=${project.id}`, {
                                scroll: false
                              });
                              
                              // Close mobile sidebar if on mobile
                              if (isMobile) {
                                setOpenMobile(false);
                              }
                            }
                          }}
                          onDoubleClick={(e) => handleStartEditing(project, e)}
                          className={cn(
                            "flex items-center gap-2 w-full relative",
                            "transition-all duration-150 ease-in-out",
                            "hover:bg-neutral-800/50 rounded-lg px-1 py-1.5",
                            project.id === selectedProjectId ? "bg-neutral-800 text-foreground" : "text-muted-foreground",
                            "group/project cursor-pointer"
                          )}
                        >
                          <div className={cn(
                            "transition-transform duration-300",
                            shouldHide && "transform translate-x-4"
                          )}>
                            <Folder className={cn(
                              "size-4",
                              project.id === selectedProjectId && "text-foreground"
                            )} />
                          </div>
                          {editingProjectId === project.id ? (
                            <div 
                              className="flex-1 min-w-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                ref={editInputRef}
                                type="text"
                                value={editingName}
                                onChange={(e) => {
                                  const newValue = e.target.value;
                                  cursorPositionRef.current = e.target.selectionStart ?? 0; // Use 0 as a default if null

                                  setEditingName(newValue);
                                }}
                                onBlur={() => handleFinishEditing(true)}
                                onKeyDown={handleKeyDown}
                                className={cn(
                                  "h-6 px-1 py-0 bg-neutral-900 rounded border-0",
                                  "focus:outline-none focus:ring-0 focus:ring-offset-0",
                                  "text-sm select-text w-full text-foreground"
                                )}
                                autoFocus
                              />
                            </div>
                          ) : (
                            <span className={cn(
                              "transition-opacity duration-200",
                              "truncate flex-1 pr-8",
                              shouldHide && "opacity-0",
                              project.id === selectedProjectId && "font-medium"
                            )}>
                              {project.title}
                            </span>
                          )}
                          {!shouldHide && !editingProjectId && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className={cn(
                                    "absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 opacity-0 group-hover/project:opacity-100 transition-opacity duration-150 ease-in-out",
                                    "hover:bg-red-500/10 hover:text-red-400"
                                  )}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Project</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete &ldquo;{project.title}&rdquo;? This action cannot be undone and will delete all tasks within this project.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel onClick={(e) => e.stopPropagation()}>
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteProject(project.id);
                                    }}
                                    className="bg-red-500 hover:bg-red-600"
                                  >
                                    Delete Project
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </ProjectDroppable>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Tools Section */}
        <SidebarGroup className="mt-4">
          <div className="flex items-center justify-between mb-1 pl-3 pr-2">
            <div 
              className="flex items-center cursor-pointer" 
              onClick={() => setIsToolsExpanded(!isToolsExpanded)}
            >
              <ChevronDown 
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  isToolsExpanded ? "transform rotate-0" : "transform -rotate-90"
                )} 
              />
              <SidebarGroupLabel className={cn(
                "transition-opacity duration-200 py-0",
                shouldHide && "opacity-0"
              )}>
                Tools
              </SidebarGroupLabel>
            </div>
          </div>
          <SidebarGroupContent className={cn(
            "transition-all duration-200",
            !isToolsExpanded && "h-0 overflow-hidden"
          )}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  className={cn(
                    "flex items-center gap-2 px-3 cursor-pointer w-full rounded-lg transition-colors hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-700",
                    pathname === '/calendar' && "bg-neutral-800"
                  )}
                >
                  <div
                    onClick={() => {
                      router.push('/calendar');
                      if (isMobile) {
                        setOpenMobile(false);
                      }
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full",
                      "transition-all duration-150 ease-in-out",
                      "hover:bg-neutral-800/50 rounded-lg px-1 py-1.5",
                      pathname === '/calendar' ? "bg-neutral-800 text-foreground" : "text-muted-foreground"
                    )}
                  >
                    <div className={cn(
                      "transition-transform duration-300",
                      shouldHide && "transform translate-x-4"
                    )}>
                      <Calendar className={cn(
                        "size-4",
                        pathname === '/calendar' && "text-foreground"
                      )} />
                    </div>
                    <span className={cn(
                      "transition-opacity duration-200",
                      shouldHide && "opacity-0",
                      pathname === '/calendar' && "font-medium"
                    )}>
                      Calendar
                    </span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <S_Footer className={cn(
        "transition-opacity duration-200 flex-shrink-0 cursor-pointer",
        shouldHide && "opacity-0"
      )} />
    </Sidebar>
  )
}
