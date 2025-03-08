'use client';

import { SidebarProvider } from "@/components/ui/sidebar";
import { TaskProvider, useTask } from "@/contexts/TaskContext";
import { AppSidebar } from "@/components/app-sidebar";
import { ProjectHeader } from "@/components/project-header";
import { DndContext, DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import { DragOverlay } from "@dnd-kit/core";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pin } from "lucide-react";
import { cn } from "@/lib/utils";
import { Database } from "@/types/database.types";


type Task = Database['public']['Tables']['tasks']['Row'];

function DragOverlayContent({ 
  task, 
  activeDroppableId,
  projects 
}: { 
  task: Task;
  activeDroppableId: string | null;
  projects: Database['public']['Tables']['projects']['Row'][];
}) {
  return (
    <div className="p-3 rounded-lg bg-neutral-800 shadow-lg border border-neutral-700 w-[300px]">
      <div className="flex gap-2">
        <button
          className={cn(
            "mt-1 flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
            task.status === "completed"
              ? "border-blue-500 bg-blue-500" 
              : "border-neutral-500/70"
          )}
        >
          {task.status === "completed" && (
            <Check className="h-4 w-4 text-background" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              {task.is_pinned && <Pin className="w-4 h-4 text-muted-foreground" />}
              <span className={cn(
                "text-sm font-medium truncate w-[174px]",
                task.status === "completed" && "text-muted-foreground line-through"
              )}>
                {task.title}
              </span>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0 mt-1">
              {new Date(task.created_at).toLocaleTimeString('en-US', { 
                hour: 'numeric',
                minute: '2-digit',
                hour12: true 
              })}
            </span>
          </div>
          <div className="flex items-center gap-2">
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
              {activeDroppableId && (
                <div className="text-xs text-blue-400 mt-1">
                  Moving to {projects.find(p => p.id === activeDroppableId)?.title}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DragDropProvider({ children }: { children: React.ReactNode }) {
  const [activeDroppableId, setActiveDroppableId] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const { updateTask, selectedTaskId, projects } = useTask();
  const router = useRouter();

  const handleDragStart = (event: DragStartEvent) => {
    // Reset droppable state
    setActiveDroppableId(null);
    if (event.active.data.current?.type === 'task') {
      setActiveTask(event.active.data.current.task);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    setActiveDroppableId(over?.id ? String(over.id) : null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDroppableId(null);
    setActiveTask(null);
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
          router.replace(`/tasks?project=${targetProjectId}&task=${task.id}`, {
            scroll: false
          });
        }
      }
    }
  };

  return (
    <DndContext
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div className="fixed inset-0 flex w-full bg-neutral-950 window-rounding select-none overflow-hidden">
        <AppSidebar activeDroppableId={activeDroppableId} />
        <div className="flex flex-col h-full flex-1 min-w-0 relative">
          <ProjectHeader className="flex-shrink-0" />
          <main className="flex-1 overflow-auto bg-neutral-900 rounded-tl-xl">
            {children}
          </main>
        </div>
      </div>
      <DragOverlay>
        {activeTask && (
          <DragOverlayContent 
            task={activeTask} 
            activeDroppableId={activeDroppableId}
            projects={projects}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <TaskProvider>
        <DragDropProvider>
          {children}
        </DragDropProvider>
      </TaskProvider>
    </SidebarProvider>
  );
} 