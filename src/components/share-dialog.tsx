'use client';

import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { Check, Copy, Globe, Lock, Mail, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useTask } from '@/contexts/TaskContext';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

type ProjectShare = {
  id: string;
  project_id: string;
  shared_with_email: string;
  created_at: string;
  created_by: string;
};

type ShareDialogProps = {
  projectId: string | null;
  taskId?: string | null;
  children: React.ReactNode;
};

export function ShareDialog({ projectId, taskId, children }: ShareDialogProps) {
  const { projects, tasks, updateProjectVisibility, shareProjectWithUser, getProjectShares, removeProjectShare } = useTask();
  
  const [isOpen, setIsOpen] = useState(false);
  const [projectUrl, setProjectUrl] = useState('');
  const [taskUrl, setTaskUrl] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public' | 'shared'>('private');
  const [shares, setShares] = useState<ProjectShare[]>([]);
  const [email, setEmail] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('link');
  
  const currentProject = projects.find(p => p.id === projectId);
  const currentTask = tasks.find(t => t.id === taskId);
  
  const loadShares = useCallback(async () => {
    if (!projectId) return;
    
    try {
      setIsLoading(true);
      const projectShares = await getProjectShares(projectId);
      setShares(projectShares);
    } catch (error) {
      console.error('Error loading shares:', error);
    } finally {
      setIsLoading(false);
    }
  }, [projectId, getProjectShares]);
  
  useEffect(() => {
    if (isOpen && projectId) {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      
      // Set project URL
      setProjectUrl(`${baseUrl}/?project=${projectId}`);
      
      // Set task URL if taskId is provided
      if (taskId) {
        setTaskUrl(`${baseUrl}/?project=${projectId}&task=${taskId}`);
      } else {
        setTaskUrl('');
      }
      
      // Get current project visibility
      if (currentProject) {
        setVisibility(currentProject.visibility || 'private');
      }
      
      // Load shares
      loadShares();
    }
  }, [isOpen, projectId, taskId, currentProject, loadShares]);
  
  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setIsCopied(true);
    toast.success('Link copied to clipboard');
    
    setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  };
  
  const handleVisibilityChange = async (value: string) => {
    if (!projectId) return;
    
    try {
      setIsLoading(true);
      await updateProjectVisibility(projectId, value as 'private' | 'public' | 'shared');
      setVisibility(value as 'private' | 'public' | 'shared');
    } catch (error) {
      console.error('Error updating visibility:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleShareWithUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !email) return;
    
    try {
      setIsLoading(true);
      await shareProjectWithUser(projectId, email);
      setEmail('');
      await loadShares();
    } catch (error) {
      console.error('Error sharing with user:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleRemoveShare = async (shareId: string) => {
    try {
      setIsLoading(true);
      await removeProjectShare(shareId);
      await loadShares();
    } catch (error) {
      console.error('Error removing share:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share {currentTask ? 'Task' : 'Project'}</DialogTitle>
          <DialogDescription>
            {currentTask ? currentProject?.title +" / "+ currentTask.title : currentProject?.title}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <Tabs defaultValue="link" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="link">Get Link</TabsTrigger>
              <TabsTrigger value="permissions">Permissions</TabsTrigger>
            </TabsList>
            
            <TabsContent value="link" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="project-url">Project Link</Label>
                <div className="flex items-center space-x-2">
                  <Input
                    id="project-url"
                    value={projectUrl}
                    readOnly
                    className="flex-1 text-neutral-400"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => handleCopyUrl(projectUrl)}
                  >
                    {isCopied ? <Check className="h-4 w-4 text-neutral-400" /> : <Copy className="h-4 w-4 text-neutral-400" />}
                  </Button>
                </div>
              </div>
              
              {taskUrl && (
                <div className="space-y-2">
                  <Label htmlFor="task-url">Task Link</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="task-url"
                      value={taskUrl}
                      readOnly
                      className="flex-1 text-neutral-400"
                    />
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleCopyUrl(taskUrl)}
                    >
                      {isCopied ? <Check className="h-4 w-4 text-neutral-400" /> : <Copy className="h-4 w-4 text-neutral-400" />}
                    </Button>
                  </div>
                </div>
              )}
              
              <div className="space-y-2">
                <Label>Visibility</Label>
                <Select
                  value={visibility}
                  onValueChange={handleVisibilityChange}
                  disabled={isLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select visibility" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="private">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4" />
                        <span>Private</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="shared">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>Shared</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="public">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        <span>Public</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {visibility === 'private' && 'Only you can access this project'}
                  {visibility === 'shared' && 'Only people you share with can access this project'}
                  {visibility === 'public' && 'Anyone with the link can access this project'}
                </p>
              </div>
            </TabsContent>
            
            <TabsContent value="permissions" className="space-y-4 mt-4">
              <form onSubmit={handleShareWithUser} className="space-y-2">
                <Label htmlFor="email">Share with email</Label>
                <div className="flex items-center space-x-2">
                  <Input
                    id="email"
                    type="email"
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1"
                    required
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={isLoading || !email}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </form>
              
              <Separator />
              
              <div className="space-y-2">
                <Label>Shared with</Label>
                {shares.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Not shared with anyone yet</p>
                ) : (
                  <div className="space-y-2">
                    {shares.map((share) => (
                      <div key={share.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{share.shared_with_email}</span>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleRemoveShare(share.id)}
                          disabled={isLoading}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
} 