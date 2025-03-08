'use client';

import { TasksList } from "@/components/tasks-list";
import { useTask } from "@/contexts/TaskContext";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import * as React from "react";
import { Task } from "@/components/task";

export function TasksContent() {
  const { addTask, tasks, selectedTaskId, selectedProjectId } = useTask();
  const router = useRouter();
  const taskRefs = React.useRef<{ [key: string]: HTMLDivElement | null }>({});
  const tasksContainerRef = React.useRef<HTMLDivElement>(null);

  // Filter tasks by selected project
  const filteredTasks = React.useMemo(() => {
    return tasks
      .filter(task => task.project_id === selectedProjectId)
      .sort((a, b) => {
        // First sort by pinned status
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;
        // Then sort by creation date (newest first)
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [tasks, selectedProjectId]);

  // Add effect to track task selection changes
  React.useEffect(() => {
    console.log('[TasksContent] Selected task changed:', { selectedTaskId });
  }, [selectedTaskId]);

  // Add effect to track project changes
  React.useEffect(() => {
    console.log('[TasksContent] Selected project changed:', { selectedProjectId });
  }, [selectedProjectId]);

  // Add effect to track filtered tasks changes
  React.useEffect(() => {
    console.log('[TasksContent] Filtered tasks updated:', { count: filteredTasks.length });
  }, [filteredTasks]);

  return (
    <div 
      className="flex-1 flex h-full bg-neutral-900 rounded-tl-xl border-l border-t border-border overflow-hidden"
    >
      <TasksList className="flex-shrink-0 h-full overflow-y-auto custom-scrollbar" />
      <div className="flex-1 flex flex-col h-full relative">
        <div 
          ref={tasksContainerRef}
          className="flex-1 h-full overflow-y-auto custom-scrollbar pb-24"
        >
          <div className="p-4 md:p-4 pb-24">
            <div className="space-y-4">
              {filteredTasks.map((task) => (
                <React.Fragment key={task.id}>
                  <div 
                    ref={(el) => {
                      taskRefs.current[task.id] = el;
                    }}
                    className="rounded-lg transition-colors bg-neutral-800/50"
                  >
                    <Task taskId={task.id} isSelected={task.id === selectedTaskId} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
        
        <div className="w-full p-8 items-center justify-center flex absolute bottom-0 bg-gradient-to-t from-neutral-900 to-transparent">
          <Button
            onClick={async (e) => {
              console.log('[TasksContent] Add new task clicked');
              e.preventDefault();
              if (selectedProjectId) {
                const newTask = await addTask(selectedProjectId);
                if (newTask) {
                  console.log('[TasksContent] New task created, navigating:', { taskId: newTask.id, selectedProjectId });
                  await router.replace(`/tasks?project=${selectedProjectId}&task=${newTask.id}`, {
                    scroll: false
                  });

                  // Focus the title input after navigation with multiple attempts
                  const focusInput = () => {
                    const titleInput = document.querySelector(`[data-task-id="${newTask.id}"] input[type="text"]`);
                    if (titleInput instanceof HTMLInputElement) {
                      titleInput.focus();
                      titleInput.select();
                      
                      // Ensure the task is visible
                      const taskElement = document.querySelector(`[data-task-id="${newTask.id}"]`);
                      if (taskElement && tasksContainerRef.current) {
                        tasksContainerRef.current.scrollTo({
                          top: 0,
                          behavior: 'smooth'
                        });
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
              }
            }}
            className="rounded-full h-12 px-4 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white hover:opacity-90 transition-opacity shadow-lg"
          >
            <Plus className="mr-2 h-5 w-5" /> Add New Task
          </Button>
        </div>
      </div>
    </div>
  );
} 