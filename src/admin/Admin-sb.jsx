"use client"

import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, ClipboardList, UserCog, Briefcase, UserSquare, Eye, EyeOff } from "lucide-react";

// ✅ The navigation items now point to distinct, logical views.
const navigationItems = [
  { href: "/admin?view=dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin?view=users", label: "All Users", icon: Users },
  { href: "/admin?view=clients", label: "Clients", icon: Briefcase }, // ✅ FIX: Points to the new 'clients' view
  { href: "/admin?view=users&role=MANAGER", label: "Managers", icon: UserSquare },
  { href: "/admin?view=assignment", label: "Assignment", icon: ClipboardList },
  { href: "/admin?view=users&role=ADMIN", label: "Admins", icon: UserCog }
];

export default function AdminSidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 bg-background border-r flex-shrink-0 hidden md:block">
      <div className="p-6">
        <Link to="/admin" className="text-2xl font-bold text-primary">
          Admin Portal
        </Link>
      </div>
      <nav className="px-4 space-y-1">
        {navigationItems.map((item) => {
          const isActive = location.pathname + location.search === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.href}
              className={cn(
                "flex items-center px-3 py-2.5 text-sm font-medium rounded-md hover:bg-muted",
                isActive ? "bg-muted text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="mr-3 h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}