'use client';

import * as React from "react";
import { Search, Share2, Loader2, Trash2 } from 'lucide-react';
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

import {
    SidebarInset,
    SidebarTrigger,
  } from "@/components/ui/sidebar";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn, isTauri } from "@/lib/utils";
import { useSidebar } from "@/components/ui/sidebar";
import { useTask } from "@/contexts/TaskContext";
import { ShareDialog } from "@/components/share-dialog";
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

interface ProjectHeaderProps {
  className?: string;
}

export function ProjectHeader({ className }: ProjectHeaderProps) {
    const { state } = useSidebar();
    const { projects, tasks, selectedProjectId, selectedTaskId, isSaving, deleteTask } = useTask();
    const [searchQuery, setSearchQuery] = React.useState("");
    const [showSaving, setShowSaving] = React.useState(false);
    const searchResultsRef = React.useRef<HTMLDivElement>(null);
    const savingTimeoutRef = React.useRef<NodeJS.Timeout>();
    const router = useRouter();
    const pathname = usePathname();
    const isTauriApp = isTauri();
  
    const currentProject = projects.find(p => p.id === selectedProjectId);
    const currentTask = selectedTaskId && selectedProjectId ? 
      tasks.find(t => t.id === selectedTaskId && t.project_id === selectedProjectId) : null;

    // Get the current page name for non-task pages
    const getCurrentPageName = () => {
      if (pathname === '/tasks') return null;
      switch (pathname) {
        case '/account':
          return 'Account Settings';
        case '/settings':
          return 'Settings';
        default:
          const pageName = pathname.split('/').pop();
          return pageName ? pageName.charAt(0).toUpperCase() + pageName.slice(1) : '';
      }
    };

    const currentPageName = getCurrentPageName();

    // Group tasks by project for search results
    const searchResults = React.useMemo(() => {
      if (!searchQuery.trim()) return [];
      
      const query = searchQuery.toLowerCase();
      const results: { projectId: string; projectTitle: string; tasks: typeof tasks }[] = [];
      
      // Create a map of project tasks
      const projectTasksMap = new Map<string, typeof tasks>();
      
      // First, filter all tasks that match the search query
      const matchingTasks = tasks.filter(task => 
        task.title.toLowerCase().includes(query)
      );

      // Group matching tasks by their project
      matchingTasks.forEach(task => {
        const projectTasks = projectTasksMap.get(task.project_id) || [];
        projectTasksMap.set(task.project_id, [...projectTasks, task]);
      });

      // Convert map to results array
      projectTasksMap.forEach((projectTasks, projectId) => {
        const project = projects.find(p => p.id === projectId);
        if (project) {
          results.push({
            projectId: project.id,
            projectTitle: project.title,
            tasks: projectTasks
          });
        }
      });
      
      return results;
    }, [searchQuery, projects, tasks]);

    const handleTaskSelect = (e: React.MouseEvent, projectId: string, taskId: string) => {
      e.preventDefault();
      e.stopPropagation();
      // Instead of directly updating state, navigate to the URL
      router.push(`/tasks?project=${projectId}&task=${taskId}`);
      setSearchQuery("");
    };

    // Handle navigation to the first project when clicking Home
    const handleHomeClick = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (projects.length > 0) {
        // Sort projects by creation date (newest first) to match sidebar order
        const sortedProjects = [...projects].sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        router.push(`/tasks?project=${sortedProjects[0].id}`);
      }
    };

    // Close search results when clicking outside
    React.useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (searchResultsRef.current && !searchResultsRef.current.contains(event.target as Node)) {
          setSearchQuery("");
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Handle the delayed showing of saving indicator
    React.useEffect(() => {
        if (isSaving) {
            savingTimeoutRef.current = setTimeout(() => {
                setShowSaving(true);
            }, 2000);
        } else {
            if (savingTimeoutRef.current) {
                clearTimeout(savingTimeoutRef.current);
            }
            setShowSaving(false);
        }

        return () => {
            if (savingTimeoutRef.current) {
                clearTimeout(savingTimeoutRef.current);
            }
        };
    }, [isSaving]);
  
    return (
        <header className={cn(
          "flex w-full py-2 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12 sticky top-0 z-10 bg-neutral-950",
          "transition-all duration-200",
          isTauriApp && "titlebar select-none",
          state === "collapsed" && "pl-16",
          className
        )} id="titlebar" data-tauri-drag-region={isTauriApp}>
          <div className={cn(
            "flex items-center justify-between gap-4 px-3 w-full",
            isTauriApp && "pointer-events-none"
          )}>
            <div className="flex items-center gap-4">
              {isTauriApp && (
                <div className="pointer-events-auto [data-tauri-drag-region=false]">
                  <SidebarInset><SidebarTrigger/><div className='w-[1px] h-4 bg-gray-700'></div></SidebarInset>
                </div>
              )}
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="pointer-events-auto">
                    <BreadcrumbLink 
                      href="/tasks"
                      onClick={handleHomeClick}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Home
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  {currentPageName ? (
                    <BreadcrumbItem>
                      <BreadcrumbLink 
                        href={pathname}
                        className="font-medium truncate max-w-[100px]"
                      >
                        {currentPageName}
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                  ) : (
                    <BreadcrumbItem>
                      {selectedProjectId && (
                        <BreadcrumbLink 
                          asChild
                          className="font-medium truncate max-w-[100px]"
                        >
                          <Link href={`/tasks?project=${selectedProjectId}`}>
                            {currentProject?.title || 'Default Project'}
                          </Link>
                        </BreadcrumbLink>
                      )}
                      {!selectedProjectId && (
                        <BreadcrumbLink 
                          href="#"
                          className="font-medium truncate max-w-[150px]"
                        >
                          Default Project
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  )}
                  {currentTask && !currentPageName && (
                    <>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        <BreadcrumbLink 
                          asChild
                          className="font-medium truncate max-w-[150px]"
                        >
                          <Link href={`/tasks?project=${selectedProjectId}&task=${selectedTaskId}`}>
                            {currentTask.title}
                          </Link>
                        </BreadcrumbLink>
                      </BreadcrumbItem>
                    </>
                  )}
                </BreadcrumbList>
              </Breadcrumb>
            </div>
            <div className={cn(
              "flex items-center gap-2",
              isTauriApp && "pointer-events-auto [data-tauri-drag-region=false]"
            )}>
              {showSaving && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Saving</span>
                </div>
              )}
              <div className="relative max-w-sm w-60">
                <Search className="absolute left-2 top-1/2 h-3 w-4 -translate-y-1/2 text-muted-foreground rounded-lg" />
                <Input
                  type="search"
                  placeholder="Search tasks..."
                  className="pl-8 bg-neutral-800 rounded-lg focus-visible:ring-0.5 focus-visible:ring-offset-0.5 h-8"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchResults.length > 0 && searchQuery.trim() && (
                  <div 
                    ref={searchResultsRef}
                    className="absolute top-full left-0 right-0 mt-1 bg-neutral-900 border border-border rounded-lg shadow-lg overflow-hidden max-h-[300px] overflow-y-auto"
                  >
                    {searchResults.map(({ projectId, projectTitle, tasks }) => (
                      <div key={projectId} className="py-1">
                        <div className="px-2 py-1 text-xs font-medium text-muted-foreground bg-neutral-800/50">
                          {projectTitle}
                        </div>
                        {tasks.map((task) => (
                          <div
                            key={`search-${projectId}-${task.id}`}
                            onClick={(e) => handleTaskSelect(e, projectId, task.id)}
                            className="flex items-center gap-2 px-2 py-1.5 hover:bg-neutral-800 cursor-pointer"
                          >
                            <div className={cn(
                              "w-4 h-4 rounded-full border flex items-center justify-center",
                              task.status === "completed" ? "border-green-500 bg-green-500" : "border-neutral-500"
                            )}>
                              {task.status === "completed" && (
                                <Search className="h-3 w-3 text-background" />
                              )}
                            </div>
                            <span className={cn(
                              "text-sm",
                              task.status === "completed" && "line-through text-muted-foreground"
                            )}>
                              {task.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {selectedTaskId && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Task</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete this task? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={async () => {
                          if (selectedTaskId) {
                            await deleteTask(selectedTaskId);
                            // After deleting, navigate to the project without the task
                            if (selectedProjectId) {
                              router.replace(`/tasks?project=${selectedProjectId}`, {
                                scroll: false
                              });
                            }
                          }
                        }}
                        className="bg-red-500 hover:bg-red-600"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <ShareDialog projectId={selectedProjectId} taskId={selectedTaskId}>
                <Button variant="outline" className="shrink-0 h-8">
                  <Share2 className="h-4" />
                </Button>
              </ShareDialog>
            </div>
          </div>
        </header>
    );
  }