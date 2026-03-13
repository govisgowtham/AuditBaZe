import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  BarChart3, Users, Building2, Shield, FolderOpen, ClipboardCheck, Ticket,
  LogOut, ChevronLeft, ChevronRight, FileText, Receipt, Settings,
  KeyRound, Fingerprint, LayoutDashboard, Layers,
  Menu, X
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export type AdminPage =
  | "dashboard" | "users" | "businesses" | "roles"
  | "invoice-settings" | "client-modules"
  | "documents" | "dsc" | "tickets"
  | "credentials"
  | "compliance";

interface AdminSidebarProps {
  activePage: AdminPage;
  onPageChange: (page: AdminPage) => void;
}

interface NavSection {
  title?: string;
  items: { icon: typeof BarChart3; label: string; page: AdminPage; badge?: number }[];
}

const sections: NavSection[] = [
  {
    items: [
      { icon: LayoutDashboard, label: "Dashboard", page: "dashboard" },
    ],
  },
  {
    title: "Management",
    items: [
      { icon: Users, label: "Users & Clients", page: "users" },
      { icon: Building2, label: "Businesses", page: "businesses" },
      { icon: Shield, label: "Roles & Permissions", page: "roles" },
      { icon: Receipt, label: "Invoice Settings", page: "invoice-settings" },
    ],
  },
  {
    title: "Client Modules",
    items: [
      { icon: FolderOpen, label: "Documents", page: "documents" },
      { icon: Fingerprint, label: "DSC Management", page: "dsc" },
      { icon: Ticket, label: "Tickets", page: "tickets" },
      { icon: KeyRound, label: "Credentials", page: "credentials" },
      { icon: ClipboardCheck, label: "Compliance", page: "compliance" },
    ],
  },
];

const AdminSidebar = ({ activePage, onPageChange }: AdminSidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { signOut, profile } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const handlePageChange = (page: AdminPage) => {
    onPageChange(page);
    setMobileOpen(false);
  };

  const displayName = profile?.full_name || "Admin";
  const initials = displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const sidebarContent = (isMobile: boolean) => (
    <>
      {/* Logo */}
      <div className={`flex items-center h-16 border-b border-sidebar-border ${collapsed && !isMobile ? "justify-center px-2" : "gap-3 px-5"}`}>
        <div className="w-9 h-9 rounded-lg bg-sidebar-primary/20 flex items-center justify-center flex-shrink-0">
          <FileText className="w-[18px] h-[18px] text-sidebar-primary" />
        </div>
        {(isMobile || !collapsed) && (
          <div className="overflow-hidden">
            <span className="text-[15px] font-bold text-sidebar-foreground tracking-tight whitespace-nowrap">AuditBaZe</span>
            <span className="block text-[10px] uppercase tracking-[0.15em] text-sidebar-foreground/40 font-medium">Admin</span>
          </div>
        )}
        {isMobile && (
          <button onClick={() => setMobileOpen(false)} className="ml-auto p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/40">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Collapse toggle - desktop only */}
      {!isMobile && (
        <div className="px-2 py-2 flex justify-end">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/40 hover:text-sidebar-foreground/70 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-2 overflow-y-auto space-y-1 scrollbar-none">
        {sections.map((section, si) => (
          <div key={si}>
            {section.title && (!collapsed || isMobile) && (
              <p className="px-3 pt-4 pb-1.5 text-[10px] uppercase tracking-[0.15em] font-semibold text-sidebar-foreground/30">
                {section.title}
              </p>
            )}
            {section.title && collapsed && !isMobile && <div className="mx-3 my-2 h-px bg-sidebar-border/60" />}
            {section.items.map((item) => {
              const isActive = activePage === item.page;
              return (
                <button
                  key={item.page}
                  onClick={() => handlePageChange(item.page)}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={`group w-full flex items-center gap-3 rounded-lg text-[13px] font-medium transition-all duration-200 relative ${
                    collapsed && !isMobile ? "justify-center px-2 py-2.5" : "px-3 py-2"
                  } ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-primary"
                      : "text-sidebar-foreground/50 hover:text-sidebar-foreground/80 hover:bg-sidebar-accent/50"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-lg bg-sidebar-accent"
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}
                  <item.icon className="w-[18px] h-[18px] flex-shrink-0 relative z-10" />
                  {(isMobile || !collapsed) && (
                    <span className="whitespace-nowrap relative z-10">{item.label}</span>
                  )}
                  {isActive && (isMobile || !collapsed) && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary relative z-10" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User section */}
      <div className="px-3 py-3 border-t border-sidebar-border">
        <div className={`flex items-center ${collapsed && !isMobile ? "justify-center" : "gap-3 px-2"}`}>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sidebar-primary/30 to-sidebar-primary/10 flex items-center justify-center ring-2 ring-sidebar-primary/20 flex-shrink-0">
            <span className="text-xs font-bold text-sidebar-primary">{initials}</span>
          </div>
          {(isMobile || !collapsed) && (
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-sidebar-foreground truncate">{displayName}</p>
              <p className="text-[11px] text-sidebar-foreground/40 truncate capitalize">{profile?.role || "Admin"}</p>
            </div>
          )}
          <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/40 hover:text-sidebar-foreground/70 transition-colors flex-shrink-0" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-primary text-primary-foreground shadow-lg"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="md:hidden fixed inset-y-0 left-0 z-50 w-[280px] flex flex-col bg-sidebar"
            >
              {sidebarContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1, width: collapsed ? 68 : 256 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="hidden md:flex flex-col bg-sidebar h-screen sticky top-0 z-40 select-none overflow-hidden"
      >
        {sidebarContent(false)}
      </motion.aside>
    </>
  );
};

export default AdminSidebar;
