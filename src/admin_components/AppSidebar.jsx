import { LayoutDashboard, Users, FileEdit, ScrollText, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/admin_components/ui/sidebar";

const items = [
  { title: "Admin Dashboard", url: "/admin", icon: LayoutDashboard },
  { title: "Manage Users", url: "/admin/users", icon: Users },
  { title: "Edit Records", url: "/admin/records", icon: FileEdit },
  { title: "System Logs", url: "/admin/logs", icon: ScrollText },
];

export function AppSidebar() {
  const { open } = useSidebar();
  const { logout } = useAuth();

  return (
    <Sidebar className={open ? "w-64" : "w-16"} collapsible="icon">
      <div className="p-6 border-b border-sidebar-border flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <span className="text-primary-foreground text-xl font-bold">+</span>
        </div>
        {open && (
          <span className="font-semibold text-lg">
            Medi<span className="text-primary">Store</span>
          </span>
        )}
      </div>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end
                      className={({ isActive }) =>
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                          : "hover:bg-muted/50 text-sidebar-foreground"
                      }
                    >
                      <item.icon className="h-5 w-5" />
                      {open && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Logout Button */}
      <div className="mt-auto p-4 border-t border-sidebar-border">
        <SidebarMenuButton asChild>
          <button 
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-red-50 hover:text-red-600 text-sidebar-foreground w-full"
          >
            <LogOut className="h-5 w-5" />
            {open && <span>Logout</span>}
          </button>
        </SidebarMenuButton>
      </div>
    </Sidebar>
  );
}
