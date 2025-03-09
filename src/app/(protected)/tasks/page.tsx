'use client';

import { TasksList } from "@/components/tasks-list";
import { Task } from "@/components/task";
import { useTask } from "@/contexts/TaskContext";

export default function TasksPage() {
  const { selectedTaskId } = useTask();

  return (
    <div 
      className="flex-1 flex h-full bg-neutral-900 rounded-tl-xl border-l border-t border-border overflow-hidden"
    >
      <TasksList className="flex-shrink-0 h-full overflow-y-auto custom-scrollbar" />
      {selectedTaskId && (
        <div className="flex-1 h-full overflow-y-auto custom-scrollbar">
          <Task taskId={selectedTaskId} isSelected={true} />
        </div>
      )}
    </div>
  );
}