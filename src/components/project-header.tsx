'use client';

import { useState } from 'react';
import { Search, Share2 } from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

import {
    SidebarInset,
    SidebarTrigger,
  } from "@/components/ui/sidebar";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/ui/sidebar";

interface ProjectHeaderProps {
  className?: string;
}

export function ProjectHeader({ className }: ProjectHeaderProps) {
    const [currentSection, setCurrentSection] = useState<'home' | 'projects'>('home');
    const { state } = useSidebar();
  
    return (
        <header className={cn(
          "flex w-full py-2 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12 sticky top-0 z-10 bg-neutral-950",
          "transition-all duration-200 titlebar select-none",
          state === "collapsed" && "pl-16",
          className
        )} id="titlebar" data-tauri-drag-region>
          <div className="flex items-center justify-between gap-4 px-3 w-full pointer-events-none">
            <div className="flex items-center gap-4">
              <div className="pointer-events-auto [data-tauri-drag-region=false]">
                <SidebarInset><SidebarTrigger/><div className='w-[1px] h-4 bg-gray-700'></div></SidebarInset>
              </div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="pointer-events-auto">
                    <BreadcrumbLink 
                      href="#" 
                      onClick={() => setCurrentSection('home')}
                      className={currentSection === 'home' ? 'font-bold' : ''}
                    >
                      Projects
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem className="pointer-events-auto">
                    <BreadcrumbLink 
                      href="#" 
                      onClick={() => setCurrentSection('projects')}
                      className={currentSection === 'projects' ? 'font-bold' : ''}
                    >
                      Project Name
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
            <div className="flex items-center gap-2 pointer-events-auto [data-tauri-drag-region=false]">
              <div className="relative max-w-sm w-72">
                <Search className="absolute left-2 top-1/2 h-3 w-4 -translate-y-1/2 text-muted-foreground rounded-lg" />
                <Input
                  type="search"
                  placeholder="Search tasks..."
                  className="pl-8 bg-neutral-800 rounded-lg focus-visible:ring-0.5 focus-visible:ring-offset-0.5 h-8"
                />
              </div>
              <Button variant="outline" className="shrink-0 h-8">
                <Share2 className="h-4" /> 
                <span>Share</span>
              </Button>
            </div>
          </div>
        </header>
    );
  }