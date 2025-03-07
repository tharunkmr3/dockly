'use client';

import { SidebarProvider } from "@/components/ui/sidebar";
import { TaskProvider } from "@/contexts/TaskContext";
import { AppSidebar } from "@/components/app-sidebar";
import { ProjectHeader } from "@/components/project-header";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <TaskProvider>
        <div className="fixed inset-0 flex w-full bg-neutral-950 window-rounding select-none">
          <AppSidebar />
          <div className="flex flex-col h-full flex-1 min-w-0 relative">
            <ProjectHeader className="flex-shrink-0" />
            <main className="flex-1 overflow-auto">
              {children}
            </main>
          </div>
        </div>
      </TaskProvider>
    </SidebarProvider>
  );
} 