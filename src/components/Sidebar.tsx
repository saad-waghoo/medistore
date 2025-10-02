import { NavLink } from "react-router-dom";
import { LayoutDashboard, FileText, Pill, Calendar, BarChart3, Cross } from "lucide-react";

const navigation = [
  { name: "Patient Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Medical records", href: "/medical-records", icon: FileText },
  { name: "Medications", href: "/medications", icon: Pill },
  { name: "Appointments", href: "/appointments", icon: Calendar },
  { name: "Health Analytics", href: "/health-analytics", icon: BarChart3 },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-card border-r border-border min-h-screen fixed left-0 top-0">
      <div className="p-6">
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Cross className="w-6 h-6" /> Medical Records
        </h1>
      </div>
      <nav className="px-3 space-y-1">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
