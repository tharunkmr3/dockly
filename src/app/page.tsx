'use client';

// Add diagnostic logging at the top of the file
console.log('Page component initializing');

import {SidebarProvider, useSidebar} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ProjectHeader } from "@/components/project-header";
import { Task } from "@/components/task";
import { TaskProvider, useTask } from "@/contexts/TaskContext";
import * as React from "react";
import { cn } from "@/lib/utils";
import { useRouter, usePathname } from "next/navigation";
import { Check } from 'lucide-react';
import { DndContext, DragOverlay } from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent, DragOverEvent } from "@dnd-kit/core";
import { Pin } from "lucide-react";
import type { Database } from "@/types/database.types";
import TasksPage from "@/app/tasks/page";
import SettingsPage from "@/app/settings/page";
import AccountPage from "@/app/account/page";
type Task = Database['public']['Tables']['tasks']['Row'];

export default function Home() {
  return (
    <SidebarProvider>
      <TaskProvider>
        <MainLayout />
      </TaskProvider>
    </SidebarProvider>
  );
}

function MainLayout() {
  const { state } = useSidebar();
  const { updateTask, selectedTaskId, projects } = useTask();
  const router = useRouter();
  const pathname = usePathname();
  const [activeTask, setActiveTask] = React.useState<Task | null>(null);
  const [activeDroppable, setActiveDroppable] = React.useState<string | null>(null);

  const handleDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === 'task') {
      setActiveTask(event.active.data.current.task);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null);
    setActiveDroppable(null);
    const { active, over } = event;

    if (over && active.data.current?.type === 'task') {
      const task = active.data.current.task;
      const targetProjectId = over.id;
      
      // Only update if dropping to a different project
      if (task.project_id !== targetProjectId) {
        await updateTask({
          ...task,
          project_id: targetProjectId
        });
        // Optionally update the URL if the current task was moved
        if (selectedTaskId === task.id) {
          router.push(`/?project=${targetProjectId}&task=${task.id}`);
        }
      }
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    setActiveDroppable(over?.id ? String(over.id) : null);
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

  // Render the appropriate content based on the current route
  const renderContent = () => {
    switch (pathname) {
      case '/':
      case '/tasks':
        return <TasksPage />;
      case '/settings':
        return <SettingsPage />;
      case '/account':
        return <AccountPage />;
      default:
        return <TasksPage />; // Default to TasksPage
    }
  };
  
  return (
    <DndContext 
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div className="fixed inset-0 flex w-full bg-neutral-950 window-rounding select-none">
        <div className={cn(
          "fixed top-0 left-0 h-full z-[100]",
          state === "collapsed" && "md:w-0"
        )}>
          <AppSidebar activeDroppableId={activeDroppable} />
        </div>
        <div className={cn(
          "flex flex-col h-full flex-1 min-w-0 relative",
          "transition-all duration-300 ease-in-out",
          state === "expanded" && "md:ml-64"
        )}>
          <ProjectHeader className="flex-shrink-0" />
          {renderContent()}
        </div>
      </div>
      <DragOverlay>
        {activeTask && (
          <div className="p-3 rounded-lg bg-neutral-800 shadow-lg border border-neutral-700 w-[300px]">
            <div className="flex gap-2">
              <button
                className={cn(
                  "mt-1 flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
                  activeTask.status === "completed"
                    ? "border-blue-500 bg-blue-500" 
                    : "border-neutral-500/70"
                )}
              >
                {activeTask.status === "completed" && (
                  <Check className="h-4 w-4 text-background" />
                )}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {activeTask.is_pinned && <Pin className="w-4 h-4 text-muted-foreground" />}
                    <span className={cn(
                      "text-sm font-medium truncate",
                      activeTask.status === "completed" && "text-muted-foreground line-through"
                    )}>
                      {activeTask.title}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0 mt-1">
                    {new Date(activeTask.created_at).toLocaleTimeString('en-US', { 
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true 
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    {activeTask.description ? (
                      <div className="text-xs text-muted-foreground opacity-70 line-clamp-1">
                        {activeTask.description.replace(/<[^>]*>/g, '')}
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground opacity-70 line-clamp-1">
                        No description added
                      </div>
                    )}
                    {activeDroppable && (
                      <div className="text-xs text-blue-400 mt-1">
                        Moving to {projects.find(p => p.id === activeDroppable)?.title}
                      </div>
                    )}
                  </div>
                  <span className={cn("h-2 w-2 rounded-full inline-block", getStatusColor(activeTask.status))} />
                </div>
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

