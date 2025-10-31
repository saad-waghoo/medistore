import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const SidebarMenu = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col", className)} {...props} />
));
SidebarMenu.displayName = "SidebarMenu";

const SidebarMenuItem = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("group/menu-item relative flex items-center", className)} {...props} />
));
SidebarMenuItem.displayName = "SidebarMenuItem";

const SidebarMenuButton = React.forwardRef(({ className, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      ref={ref}
      className={cn(
        "peer/menu-button flex h-9 w-full cursor-pointer items-center justify-start gap-2 rounded-md px-2 text-sm outline-none ring-sidebar-ring transition-colors duration-200 ease-linear hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground",
        "group-data-[collapsible=icon]/sidebar-wrapper:h-9 group-data-[collapsible=icon]/sidebar-wrapper:w-9 group-data-[collapsible=icon]/sidebar-wrapper:justify-center group-data-[collapsible=icon]/sidebar-wrapper:px-0",
        className
      )}
      {...props}
    />
  );
});
SidebarMenuButton.displayName = "SidebarMenuButton";

const SidebarMenuBadge = React.forwardRef(({ className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      "ml-auto shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs",
      "bg-sidebar-accent text-sidebar-accent-foreground group-hover/menu-item:bg-sidebar group-hover/menu-item:text-sidebar-foreground",
      "peer-data-[active=true]/menu-button:bg-sidebar peer-data-[active=true]/menu-button:text-sidebar-foreground",
      "group-data-[collapsible=icon]/sidebar-wrapper:absolute group-data-[collapsible=icon]/sidebar-wrapper:right-1 group-data-[collapsible=icon]/sidebar-wrapper:top-1 group-data-[collapsible=icon]/sidebar-wrapper:p-0 group-data-[collapsible=icon]/sidebar-wrapper:text-[0.625rem] group-data-[collapsible=icon]/sidebar-wrapper:h-4 group-data-[collapsible=icon]/sidebar-wrapper:w-4 group-data-[collapsible=icon]/sidebar-wrapper:justify-center group-data-[collapsible=icon]/sidebar-wrapper:items-center group-data-[collapsible=icon]/sidebar-wrapper:flex",
      className
    )}
    {...props}
  />
));
SidebarMenuBadge.displayName = "SidebarMenuBadge";

const SidebarMenuAction = React.forwardRef((props, ref) => <div ref={ref} {...props} />);
SidebarMenuAction.displayName = "SidebarMenuAction";

const SidebarMenuSkeleton = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center gap-2 p-2", className)} {...props}>
    <Skeleton className="size-4 shrink-0" />
    <Skeleton className="h-4 w-full" />
  </div>
));
SidebarMenuSkeleton.displayName = "SidebarMenuSkeleton";

const SidebarMenuSub = React.forwardRef((props, ref) => <div ref={ref} {...props} />);
SidebarMenuSub.displayName = "SidebarMenuSub";

const SidebarMenuSubButton = React.forwardRef((props, ref) => <button ref={ref} {...props} />);
SidebarMenuSubButton.displayName = "SidebarMenuSubButton";

const SidebarMenuSubItem = React.forwardRef((props, ref) => <div ref={ref} {...props} />);
SidebarMenuSubItem.displayName = "SidebarMenuSubItem";

export {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
  SidebarMenuAction,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
};