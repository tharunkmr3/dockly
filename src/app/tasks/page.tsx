import { TasksList } from "@/components/tasks-list"
import { TasksContent } from "@/components/tasks-content"
export default function TasksPage() {
    return (
        <div className="flex-1 flex min-h-0 bg-neutral-900 rounded-tl-xl border-l border-t border-border">
            <TasksList className="flex-shrink-0 h-full overflow-y-auto custom-scrollbar" />
            <TasksContent />
        </div>
    )
}