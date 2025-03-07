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
    return tasks.filter(task => task.project_id === selectedProjectId);
  }, [tasks, selectedProjectId]);

  return (
    <div className="flex-1 flex min-h-0 bg-neutral-900 rounded-tl-xl border-l border-t border-border">
      <TasksList className="flex-shrink-0 h-full overflow-y-auto custom-scrollbar" />
      <div className="flex-1 flex flex-col min-h-0 relative">
        <div 
          ref={tasksContainerRef}
          className="flex-1 overflow-y-auto custom-scrollbar pb-24"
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
            onClick={async () => {
              if (selectedProjectId) {
                const newTask = await addTask(selectedProjectId);
                if (newTask) {
                  router.push(`/?project=${selectedProjectId}&task=${newTask.id}`);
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