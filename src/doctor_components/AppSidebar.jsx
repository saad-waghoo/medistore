import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  LogOut,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/doctor_components/ui/sidebar";

const menuItems = [
  { title: "Dashboard", url: "/doctor", icon: LayoutDashboard },
  { title: "My Patients", url: "/doctor/patients", icon: Users },
  { title: "Appointments", url: "/doctor/appointments", icon: Calendar },
  { title: "Prescriptions", url: "/doctor/prescriptions", icon: FileText },
];

export function AppSidebar() {
  const { open } = useSidebar();

  const handleLogout = () => {
    // Clear doctor session
    localStorage.removeItem("medistore:doctor");
    localStorage.removeItem("medistore:user");
    // Redirect to login
    window.location.href = "/login";
  };

  return (
    <Sidebar className="border-r border-sidebar-border">
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-xl font-bold">
          <span className="text-primary">Medi</span>
          <span className="text-foreground">Store</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Doctor Portal</p>
      </div>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/doctor"}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-sidebar-accent text-sidebar-foreground"
                        }`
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

        <div className="mt-auto p-4">
          <SidebarMenuButton asChild>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-sidebar-accent text-sidebar-foreground w-full"
            >
              <LogOut className="h-5 w-5" />
              {open && <span>Logout</span>}
            </button>
          </SidebarMenuButton>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}