'use client';

import {SidebarProvider, useSidebar} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ProjectHeader } from "@/components/project-header";
import { TasksList } from "@/components/tasks-list";
import { Task } from "@/components/task";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { TaskProvider, useTask } from "@/contexts/TaskContext";
import * as React from "react";
import { cn } from "@/lib/utils";
import { WindowControls } from "./window-controls";

export function MainLayout() {
  return (
    <SidebarProvider>
      <TaskProvider>
        <MainLayoutContent />
      </TaskProvider>
    </SidebarProvider>
  );
}

function MainLayoutContent() {
  const { state } = useSidebar();
  
  return (
    <div className="fixed inset-0 flex w-full bg-neutral-950 window-rounding">
      <WindowControls />
      <div className={cn(
        "fixed top-0 left-0 h-full z-10",
        state === "collapsed" && "md:w-0"
      )}>
        <AppSidebar/>
      </div>
      <MainContent className={cn(
        "flex-1 min-w-0",
        state === "expanded" && "md:ml-64"
      )} />
    </div>
  );
}

function MainContent({ className }: { className?: string }) {
  const { addTask, tasks, selectedTaskId, groups, selectedProjectId } = useTask();
  const taskRefs = React.useRef<{ [key: string]: HTMLDivElement | null }>({});
  const tasksContainerRef = React.useRef<HTMLDivElement>(null);

  // Handle ref callback
  const setTaskRef = React.useCallback((el: HTMLDivElement | null, taskId: string) => {
    if (taskRefs.current) {
      taskRefs.current[taskId] = el;
    }
  }, []);

  // Filter tasks by selected project and group them by groupId
  const groupedTasks = React.useMemo(() => {
    const filteredTasks = tasks.filter(task => task.projectId === selectedProjectId);
    return filteredTasks.reduce((acc, task) => {
      const groupId = task.groupId || 'inbox';
      if (!acc[groupId]) {
        acc[groupId] = [];
      }
      acc[groupId].push(task);
      return acc;
    }, {} as { [key: string]: typeof tasks });
  }, [tasks, selectedProjectId]);

  // Scroll to selected task
  React.useEffect(() => {
    if (selectedTaskId && taskRefs.current[selectedTaskId] && tasksContainerRef.current) {
      const container = tasksContainerRef.current;
      const element = taskRefs.current[selectedTaskId];
      const elementRect = element.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      
      container.scrollTo({
        top: element.offsetTop - containerRect.height / 2 + elementRect.height / 2,
        behavior: 'smooth'
      });
    }
  }, [selectedTaskId]);

  return (
    <div className={cn(
      "flex flex-col h-full",
      "transition-all duration-300 ease-in-out",
      className
    )}>
      <ProjectHeader className="flex-shrink-0" />
      <div className="flex-1 flex min-h-0 bg-neutral-900 rounded-tl-xl border-l border-t border-border">
        <TasksList className="flex-shrink-0 h-full overflow-y-auto custom-scrollbar" />
        <div className="flex-1 flex flex-col min-h-0 relative">
          <div 
            ref={tasksContainerRef}
            className="flex-1 overflow-y-auto custom-scrollbar"
          >
            <div className="p-4 md:p-4 pb-24">
              {groups.map((group) => {
                const groupTasks = groupedTasks[group.id] || [];
                if (groupTasks.length === 0) return null;
                
                return (
                  <div key={group.id} className="mb-8">
                    <h1 className="text-2xl font-semibold mb-4 text-neutral-200">{group.title}</h1>
                    <div className="space-y-4">
                      {groupTasks.map((task) => (
                        <React.Fragment key={task.id}>
                          <div 
                            ref={(el) => setTaskRef(el, task.id)}
                            className={cn(
                              "rounded-lg transition-colors bg-neutral-800/50 shadow-lg"
                            )}
                          >
                            <Task taskId={task.id} />
                          </div>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 py-4 md:py-6 bg-gradient-to-t from-neutral-900 to-transparent">
            <div className="flex justify-center px-4">
              <Button 
                variant="default" 
                size="lg"
                className="shadow-lg hover:shadow-xl transition-shadow bg-neutral-800 text-foreground hover:bg-neutral-700/70 rounded-full w-full md:w-auto"
                onClick={() => addTask("inbox")}
              >
                <Plus className="h-5 w-5 mr-2" />
                Add new task
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 