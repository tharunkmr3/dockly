import * as React from "react"
import Image from "next/image"
import {
  User,
  LogOut,
  CreditCard,
  Bell,
  Sparkles,
  ChevronsUpDown,
  Folder,
  Search
} from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarInput
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { useSidebar } from "@/components/ui/sidebar"
// This is sample data.
const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "https://github.com/shadcn.png",
  },
  versions: ["1.0.1", "1.1.0-alpha", "2.0.0-beta1"],
  navMain: [
    {
      title: "Your Projects",
      url: "#",
      icon: Folder,
      items: [
        {
          title: "Accessibility",
          url: "#",
        },
        {
          title: "Fast Refresh",
          url: "#",
        },
        {
          title: "Next.js Compiler",
          url: "#",
        },
        {
          title: "Supported Browsers",
          url: "#",
        },
        {
          title: "Turbopack",
          url: "#",
        },
      ],
    },
  ],
}


export function SearchForm({ ...props }: React.ComponentProps<"form">) {
  return (
    <form {...props}>
      <SidebarGroup className="py-0">
        <SidebarGroupContent className="relative">
          <Label htmlFor="search" className="sr-only">
            Search
          </Label>
          <SidebarInput
            id="search"
            placeholder="Search projects"
            className="pl-8 bg-neutral-800 rounded-lg focus-visible:ring-0.5 focus-visible:ring-offset-0.5 h-8"
          />
          <Search className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 select-none opacity-50" />
        </SidebarGroupContent>
      </SidebarGroup>
    </form>
  )
}
export function S_Footer({ className }: { className?: string }) {
  return (
    <SidebarFooter className={cn("border-t border-border pb-3", className)}>
        <SidebarMenu>
          <SidebarMenuItem>
            
          
    <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton asChild>
                  <a className="flex items-center gap-3">
                    <Avatar className="size-8 bg-sidebar-primary ring-1 ring-gray-700">
                      <AvatarImage src={data.user.avatar} alt={data.user.name} />
                      <AvatarFallback>{data.user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-0.5 text-left">
                      <span className="font-medium">{data.user.name}</span>
                      <span className="text-xs text-muted-foreground">{data.user.email}</span>
                    </div>
                    <ChevronsUpDown className="ml-auto" />
                  </a>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                side="right"
                align="start" 
                className="min-w-[200px] bg-background text-foreground border border-border shadow-lg"
              >
                <div className="flex items-center gap-3 p-3">
                  <Avatar className="size-10 bg-sidebar-primary ring-1 ring-gray-700">
                    <AvatarImage src={data.user.avatar} alt={data.user.name} />
                    <AvatarFallback>{data.user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{data.user.name}</span>
                    <span className="text-xs text-muted-foreground">{data.user.email}</span>
                  </div>
                </div>
                <DropdownMenuItem className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground">
                  <Sparkles className="size-4" />
                  Upgrade to Pro
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[hsl(var(--separator))]" />
                <DropdownMenuItem className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground">
                  <User className="size-4" />
                  Account
                </DropdownMenuItem>
                <DropdownMenuItem className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground">
                  <CreditCard className="size-4" />
                  Billing
                </DropdownMenuItem>
                <DropdownMenuItem className="flex items-center gap-2 focus:bg-accent focus:text-accent-foreground">
                  <Bell className="size-4" />
                  Notifications
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[hsl(var(--separator))]" />
                <DropdownMenuItem className="flex items-center gap-2 text-red-600 dark:text-red-400 focus:bg-accent focus:text-red-600 dark:focus:text-red-400">
                  <LogOut className="size-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

  )
}
    

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  
  const shouldHide = !isMobile && state === "collapsed";

  // Reset mobile sidebar state when transitioning to mobile view
  React.useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [isMobile, setOpenMobile]);
  
  return (
    <Sidebar 
      variant="sidebar"
      collapsible="offcanvas"
      className={cn(
        "group-data-[side=left]:border-r-0 group-data-[side=right]:border-l-0 h-full",
        isMobile ? "bg-neutral-700" : "bg-neutral-950",
        "transition-all duration-300 ease-in-out",
        "w-64 h-full",
        "md:translate-x-0",
        "md:relative",
        "flex flex-col",
        state === "collapsed" && "md:w-0",
        props.className
      )} 
      {...props}
    >
      <SidebarHeader className="flex-shrink-0 select-none" data-tauri-drag-region>
        <div className={cn(
          "flex items-center gap-2 px-2 pt-[5px] pb-2 ml-16 pointer-events-none",
          shouldHide && "justify-center pl-6"
        )}>
          <Image src="/dockly-app-icon.svg" alt="Dockly" width={24} height={24} className="-mt-1 pointer-events-none" draggable="false" />
          <Image 
            src="/dockly-logo-light-full.svg" 
            alt="Dockly" 
            width={100} 
            height={24}
            style={{ height: 'auto' }}
            className={cn(
              "transition-opacity duration-200 pointer-events-none",
              shouldHide && "opacity-0"
            )}
            draggable="false"
          />
        </div>
        <div className={cn(
          "transition-opacity duration-200 pointer-events-auto [data-tauri-drag-region=false]",
          shouldHide && "opacity-0"
        )}>
          <SearchForm />
        </div>
      </SidebarHeader>
      <SidebarContent className="flex-1 overflow-y-auto">
        {data.navMain.map((item) => (
          <SidebarGroup key={item.title} className="h-full">
            <SidebarGroupLabel className={cn(
              "transition-opacity duration-200",
              shouldHide && "opacity-0"
            )}>
              {item.title}
            </SidebarGroupLabel>
            <SidebarGroupContent className="h-full">
              <SidebarMenu className="h-full">
                {item.items.map((subItem) => (
                  <SidebarMenuItem key={subItem.title}>
                    <SidebarMenuButton 
                      asChild
                      tooltip={shouldHide ? subItem.title : undefined}
                    >
                      <a href={subItem.url} className="flex items-center gap-2">
                        <div className={cn(
                          "transition-transform duration-300",
                          shouldHide && "transform translate-x-4"
                        )}>
                          {item.icon && <item.icon className="size-4" />}
                        </div>
                        <span className={cn(
                          "transition-opacity duration-200",
                          shouldHide && "opacity-0"
                        )}>
                          {subItem.title}
                        </span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <S_Footer className={cn(
        "transition-opacity duration-200 flex-shrink-0",
        shouldHide && "opacity-0"
      )} />
    </Sidebar> 
  )
}
