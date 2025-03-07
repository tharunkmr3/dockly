'use client';

import * as React from "react";
import { useTask } from "@/contexts/TaskContext";
import { useRouter } from "next/navigation";
import { Task } from "@/components/task";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface TasksContentProps {
  className?: string;
}

export function TasksContent({ className }: TasksContentProps) {
  const { addTask, tasks, selectedTaskId, selectedProjectId } = useTask();
  const router = useRouter();

  // Filter tasks by selected project
  const filteredTasks = React.useMemo(() => {
    return tasks.filter(task => task.project_id === selectedProjectId);
  }, [tasks, selectedProjectId]);

  return (
    <div className={cn(
      "flex-1 flex flex-col min-h-0 relative",
      className
    )}>
      <div className="flex-1 overflow-y-auto custom-scrollbar pb-24">
        <div className="p-4 md:p-4 pb-24">
          <div className="space-y-4">
            {filteredTasks.map((task) => (
              <React.Fragment key={task.id}>
                <div 
                  className={cn(
                    "rounded-lg transition-colors",
                    task.id === selectedTaskId 
                      ? "bg-neutral-800 shadow-lg" 
                      : "bg-neutral-800/50"
                  )}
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
          onClick={async () => {
            if (selectedProjectId) {
              const newTask = await addTask(selectedProjectId);
              if (newTask) {
                // Update URL and ensure task is selected
                router.push(`/?project=${selectedProjectId}&task=${newTask.id}`);
                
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
            }
          }}
          className="rounded-full h-12 px-4 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white hover:opacity-90 transition-opacity shadow-lg"
        >
          <Plus className="mr-2 h-5 w-5" /> Add New Task
        </Button>
      </div>
    </div>
  );
} 