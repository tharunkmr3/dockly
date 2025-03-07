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
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from 'react';
import { useAuthContext } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Camera, User, Mail, Lock, Check } from 'lucide-react';
import { DndContext, DragOverlay } from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent, DragOverEvent } from "@dnd-kit/core";
import { Pin } from "lucide-react";
import type { Database } from "@/types/database.types";

type Task = Database['public']['Tables']['tasks']['Row'];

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
  const { updateTask, selectedTaskId, projects } = useTask();
  const router = useRouter();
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
  
  return (
    <DndContext 
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div className="fixed inset-0 flex w-full bg-neutral-950 window-rounding select-none">
        <WindowControls />
        <div className={cn(
          "fixed top-0 left-0 h-full z-[100]",
          state === "collapsed" && "md:w-0"
        )}>
          <AppSidebar activeDroppableId={activeDroppable} />
        </div>
        <MainContent className={cn(
          "flex-1 min-w-0 relative",
          state === "expanded" && "md:ml-64"
        )} />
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

// Form schema for account page
const profileFormSchema = z.object({
  name: z.string().min(2, {
    message: 'Name must be at least 2 characters.',
  }),
  email: z.string().email({
    message: 'Please enter a valid email address.',
  }).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, {
    message: 'Password must be at least 8 characters.',
  }).optional(),
  confirmPassword: z.string().optional(),
}).refine(data => !data.newPassword || data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
}).refine(data => !data.newPassword || data.currentPassword, {
  message: "Current password is required to set a new password",
  path: ['currentPassword'],
});

// Profile content component for the account page
function ProfileContent() {
  const { user } = useAuthContext();
  const [isLoading, setIsLoading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.user_metadata?.name || '',
      email: user?.email || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  // Fetch user profile information including avatar
  useEffect(() => {
    if (user) {
      form.setValue('name', user.user_metadata?.name || '');
      form.setValue('email', user.email || '');
      
      // Check if user has an avatar
      const fetchAvatar = async () => {
        try {
          if (user.user_metadata?.avatar_url) {
            setAvatarUrl(user.user_metadata.avatar_url);
          }
        } catch (error) {
          console.error('Error fetching avatar:', error);
        }
      };
      
      fetchAvatar();
    }
  }, [user, form]);

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    try {
      setIsLoading(true);
      
      // Upload file to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);
      
      if (uploadError) throw uploadError;
      
      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);
      
      // Update user metadata with avatar URL
      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      });
      
      if (updateError) throw updateError;
      
      setAvatarUrl(publicUrl);
      toast.success('Profile picture updated successfully');
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast.error('Failed to upload profile picture');
    } finally {
      setIsLoading(false);
      // Reset the file input
      event.target.value = '';
    }
  };

  const onSubmit = async (data: z.infer<typeof profileFormSchema>) => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // Update user's name
      const { error: nameError } = await supabase.auth.updateUser({
        data: { name: data.name }
      });
      
      if (nameError) throw nameError;
      
      // Update password if provided
      if (data.newPassword && data.currentPassword) {
        const { error: passwordError } = await supabase.auth.updateUser({
          password: data.newPassword
        });
        
        if (passwordError) throw passwordError;
      }
      
      toast.success('Profile updated successfully');
      
      // Reset password fields
      form.setValue('currentPassword', '');
      form.setValue('newPassword', '');
      form.setValue('confirmPassword', '');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Account Settings</CardTitle>
          <CardDescription>
            Manage your account information and preferences
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center mb-6">
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleAvatarUpload}
            />
            <div className="relative mb-4">
              <Avatar className="size-24 border-4 border-neutral-800">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt="Profile" />
                ) : (
                  <AvatarFallback className="text-lg">
                    {user?.user_metadata?.name?.slice(0, 2).toUpperCase() || user?.email?.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                )}
              </Avatar>
              <Button 
                size="icon" 
                className="absolute bottom-0 right-0 size-8 rounded-full"
                onClick={triggerFileInput}
                disabled={isLoading}
              >
                <Camera className="size-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Click the camera icon to upload a profile picture
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <User className="absolute left-3 top-2.5 size-5 text-muted-foreground" />
                        <Input className="pl-10" placeholder="Your name" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 size-5 text-muted-foreground" />
                        <Input className="pl-10" placeholder="Your email" {...field} disabled />
                      </div>
                    </FormControl>
                    <FormDescription>
                      Email cannot be changed
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="border-t border-neutral-800 pt-6 mt-6">
                <h3 className="font-medium mb-4">Change Password</h3>
                
                <FormField
                  control={form.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Lock className="absolute left-3 top-2.5 size-5 text-muted-foreground" />
                          <Input 
                            className="pl-10" 
                            type="password" 
                            placeholder="Your current password" 
                            {...field} 
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid gap-4 mt-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="New password" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="Confirm new password" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
              
              <CardFooter className="flex justify-end border-t border-neutral-800 pt-6 px-0">
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

function MainContent({ className }: { className?: string }) {
  const { addTask, tasks, selectedTaskId, selectedProjectId } = useTask();
  const router = useRouter();
  const taskRefs = React.useRef<{ [key: string]: HTMLDivElement | null }>({});
  const tasksContainerRef = React.useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const isAccountPage = pathname === '/account';

  // Handle ref callback
  const setTaskRef = React.useCallback((el: HTMLDivElement | null, taskId: string) => {
    if (taskRefs.current) {
      taskRefs.current[taskId] = el;
    }
  }, []);

  // Filter tasks by selected project
  const filteredTasks = React.useMemo(() => {
    return tasks.filter(task => task.project_id === selectedProjectId);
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
      
      {isAccountPage ? (
        <div className="flex-1 flex min-h-0 bg-neutral-900 rounded-tl-xl border-l border-t border-border overflow-y-auto">
          <ProfileContent />
        </div>
      ) : (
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
                        ref={(el) => setTaskRef(el, task.id)}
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
                className="rounded-full h-12 px-4 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700  text-white hover:opacity-90 transition-opacity shadow-lg"
              >
                <Plus className="mr-2 h-5 w-5" /> Add New Task
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 