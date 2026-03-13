import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Users, Building2, FileText, AlertTriangle, CheckCircle2, Clock,
  Heart, Calendar, Activity, Bell, Plus, TrendingUp,
  Ticket, Receipt, UserCheck, Upload, ArrowUpRight, ArrowDownRight,
  AlertCircle, Fingerprint, ClipboardCheck, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateBackendGuide } from "@/lib/generate-backend-guide";
import type { Client, Business, Compliance, ActivityLog, DocumentSubfolder, DocumentFile } from "@/lib/supabase-types";
import type { AdminPage } from "./AdminSidebar";
import type { TicketRecord } from "./TicketModule";
import type { InvoiceRecord } from "./InvoiceModule";

interface DashboardHomeProps {
  clients: Client[];
  businesses: Business[];
  compliance: Compliance[];
  activityLogs: ActivityLog[];
  subfolders: DocumentSubfolder[];
  files: DocumentFile[];
  onNavigate?: (page: AdminPage) => void;
  tickets?: TicketRecord[];
  invoices?: InvoiceRecord[];
}

function useAnimatedCount(target: number, duration = 800) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === 0) { setCount(0); return; }
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}

const StatCard = ({ label, value, icon: Icon, trend, trendUp, color, delay, onClick }: {
  label: string; value: number; icon: typeof Users; trend?: string; trendUp?: boolean; color: string; delay: number; onClick?: () => void;
}) => {
  const animatedValue = useAnimatedCount(value);
  const colorMap: Record<string, { bg: string; text: string; ring: string }> = {
    primary: { bg: "bg-primary/8", text: "text-primary", ring: "ring-primary/10" },
    accent: { bg: "bg-accent/8", text: "text-accent", ring: "ring-accent/10" },
    success: { bg: "bg-success/8", text: "text-success", ring: "ring-success/10" },
    warning: { bg: "bg-warning/8", text: "text-warning", ring: "ring-warning/10" },
    destructive: { bg: "bg-destructive/8", text: "text-destructive", ring: "ring-destructive/10" },
  };
  const c = colorMap[color] || colorMap.accent;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
      onClick={onClick}
      className={`stat-card group ${onClick ? "cursor-pointer" : ""}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center ${c.bg} ring-1 ${c.ring} transition-transform duration-300 group-hover:scale-110`}>
          <Icon className={`w-[18px] h-[18px] ${c.text}`} />
        </div>
        {trend && (
          <div className={`flex items-center gap-0.5 text-[11px] font-semibold ${trendUp ? "text-success" : "text-destructive"}`}>
            {trendUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {trend}
          </div>
        )}
      </div>
      <div className="text-[28px] font-bold text-foreground leading-none mb-1 tracking-tight">{animatedValue}</div>
      <div className="text-[12px] text-muted-foreground font-medium">{label}</div>
    </motion.div>
  );
};

const CircularProgress = ({ value, label, color, size = 80 }: { value: number; label: string; color: string; size?: number }) => {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  const colorMap: Record<string, string> = {
    accent: "stroke-accent", success: "stroke-success", warning: "stroke-warning", destructive: "stroke-destructive", primary: "stroke-primary"
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="6" />
          <motion.circle
            cx={size / 2} cy={size / 2} r={radius} fill="none"
            className={colorMap[color] || "stroke-accent"}
            strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold text-foreground">{value}%</span>
        </div>
      </div>
      <span className="text-[11px] font-medium text-muted-foreground text-center leading-tight">{label}</span>
    </div>
  );
};

// Guide generation moved to src/lib/generate-backend-guide.ts

const DashboardHome = ({ clients, businesses, compliance, activityLogs, subfolders, files, onNavigate, tickets = [], invoices = [] }: DashboardHomeProps) => {
  const activeBusinesses = businesses.filter((b) => !b.deleted_at);

  const overdueCount = compliance.filter((c) => c.status === "Overdue").length;
  const dueSoonCount = compliance.filter((c) => c.status === "Due Soon").length;
  const completedCount = compliance.filter((c) => c.status === "Completed").length;
  const totalCompliance = compliance.length;

  const missingDocCount = subfolders.filter((sf) => {
    if (!sf.is_required) return false;
    return files.filter((f) => f.subfolder_id === sf.id && !f.deleted_at).length === 0;
  }).length;

  const gstProgress = useMemo(() => {
    const gst = compliance.filter(c => c.compliance_type.toLowerCase().includes("gst"));
    if (gst.length === 0) return 0;
    return Math.round((gst.filter(c => c.status === "Completed").length / gst.length) * 100);
  }, [compliance]);

  const itProgress = useMemo(() => {
    const it = compliance.filter(c => c.compliance_type.toLowerCase().includes("it") || c.compliance_type.toLowerCase().includes("income"));
    if (it.length === 0) return 0;
    return Math.round((it.filter(c => c.status === "Completed").length / it.length) * 100);
  }, [compliance]);

  const rocProgress = useMemo(() => {
    const roc = compliance.filter(c => c.compliance_type.toLowerCase().includes("roc") || c.compliance_type.toLowerCase().includes("annual"));
    if (roc.length === 0) return 0;
    return Math.round((roc.filter(c => c.status === "Completed").length / roc.length) * 100);
  }, [compliance]);

  const docCompletion = useMemo(() => {
    const required = subfolders.filter(sf => sf.is_required);
    if (required.length === 0) return 100;
    const filled = required.filter(sf => files.some(f => f.subfolder_id === sf.id && !f.deleted_at));
    return Math.round((filled.length / required.length) * 100);
  }, [subfolders, files]);

  const upcoming7Days = useMemo(() => {
    const today = new Date();
    const in7 = new Date(today);
    in7.setDate(in7.getDate() + 7);
    return compliance
      .filter((c) => {
        if (!c.next_due_date || c.status === "Completed") return false;
        const d = new Date(c.next_due_date);
        return d >= today && d <= in7;
      })
      .sort((a, b) => new Date(a.next_due_date!).getTime() - new Date(b.next_due_date!).getTime())
      .slice(0, 5);
  }, [compliance]);

  const handleDownloadGuide = () => {
    const guide = generateBackendGuide();
    const blob = new Blob([guide], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CA_DOC_VAULT_BACKEND_GUIDE.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getBusinessName = (id: string) => businesses.find((b) => b.id === id)?.business_name || "Unknown";

  const stats = [
    { label: "Total Clients", value: clients.length, icon: Users, color: "accent", trend: "+12%", trendUp: true, page: "users" as AdminPage },
    { label: "Total Businesses", value: activeBusinesses.length, icon: Building2, color: "primary", trend: "+8%", trendUp: true, page: "businesses" as AdminPage },
    { label: "Pending Documents", value: missingDocCount, icon: FileText, color: missingDocCount > 0 ? "warning" : "success", page: "documents" as AdminPage },
    { label: "Active Tickets", value: tickets.filter(t => t.status !== "Completed").length, icon: Ticket, color: "accent", page: "tickets" as AdminPage },
    { label: "Invoices Generated", value: invoices.length, icon: Receipt, color: "primary", page: "invoice-settings" as AdminPage },
    { label: "Employee Tasks", value: overdueCount + dueSoonCount, icon: UserCheck, color: overdueCount > 0 ? "destructive" : "success", page: "compliance" as AdminPage },
  ];

  const dscExpiring = useMemo(() => {
    return compliance.filter((c) => {
      const dateField = c.expiry_date || c.next_due_date;
      if (!dateField || c.status === "Completed") return false;
      const days = Math.ceil((new Date(dateField).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return days <= 30 && (c.compliance_type.includes("DSC") || c.compliance_type.includes("Certificate") || c.compliance_type.includes("License"));
    }).length;
  }, [compliance]);

  const alerts = [
    ...(missingDocCount > 0 ? [{ icon: FileText, label: `${missingDocCount} Missing Documents`, type: "destructive" as const, page: "documents" as AdminPage }] : []),
    ...(overdueCount > 0 ? [{ icon: AlertTriangle, label: `${overdueCount} Overdue Compliance`, type: "destructive" as const, page: "compliance" as AdminPage }] : []),
    ...(dueSoonCount > 0 ? [{ icon: Clock, label: `${dueSoonCount} Upcoming Deadlines`, type: "warning" as const, page: "compliance" as AdminPage }] : []),
    ...(dscExpiring > 0
      ? [{ icon: Fingerprint, label: `${dscExpiring} Expiring DSCs/Certificates`, type: "warning" as const, page: "dsc" as AdminPage }]
      : [{ icon: Fingerprint, label: "No expiring DSCs", type: "success" as const, page: "dsc" as AdminPage }]),
  ];

  const quickActions = [
    { icon: Plus, label: "Add Client", color: "bg-primary text-primary-foreground", page: "users" as AdminPage },
    { icon: Upload, label: "Upload Document", color: "bg-accent text-accent-foreground", page: "documents" as AdminPage },
    { icon: Ticket, label: "Create Ticket", color: "bg-primary text-primary-foreground", page: "tickets" as AdminPage },
    { icon: Receipt, label: "Generate Invoice", color: "bg-accent text-accent-foreground", page: "invoice-settings" as AdminPage },
  ];

  return (
    <div className="min-h-screen">
      {/* Top Bar */}
      <header className="module-page-header">
        <div className="flex items-center justify-between px-6 lg:px-8 h-16">
          <div className="flex items-center gap-3 flex-1 max-w-md ml-12 md:ml-0">
            <h2 className="text-lg font-semibold text-foreground hidden lg:block">Dashboard</h2>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative p-2.5 rounded-[10px] hover:bg-muted transition-colors">
              <Bell className="w-[18px] h-[18px] text-muted-foreground" />
              {(overdueCount > 0 || dueSoonCount > 0) && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full ring-2 ring-background animate-pulse" />
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="px-4 md:px-6 lg:px-8 py-6 space-y-6 max-w-[1440px]">
        {/* Welcome Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-[14px] p-6 lg:p-8"
          style={{ background: "linear-gradient(135deg, hsl(195 76% 18%) 0%, hsl(195 60% 24%) 50%, hsl(207 69% 35%) 100%)" }}
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-[120px] -translate-y-1/3 translate-x-1/4" />
          <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-accent/10 rounded-full blur-[80px]" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.15em] font-semibold text-white/50">Dashboard Overview</span>
              <span className="text-white/20">·</span>
              <span className="text-[11px] text-white/30 font-medium">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</span>
            </div>
            <h1 className="text-xl lg:text-[28px] font-bold text-white tracking-tight mb-1.5">Welcome back</h1>
            <p className="text-white/40 text-sm max-w-lg leading-relaxed">
              {overdueCount > 0 && <><span className="text-destructive-foreground font-semibold">{overdueCount} overdue</span> compliance items. </>}
              {dueSoonCount > 0 && <><span className="text-warning-foreground font-semibold">{dueSoonCount} due soon</span>. </>}
              {missingDocCount > 0 && <><span className="text-accent-foreground font-semibold">{missingDocCount} missing docs</span>.</>}
              {overdueCount === 0 && dueSoonCount === 0 && missingDocCount === 0 && "All systems green. No pending actions."}
            </p>
          </div>
        </motion.div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
          {stats.map((stat, i) => (
            <StatCard key={stat.label} {...stat} delay={0.1 + i * 0.06} onClick={() => onNavigate?.(stat.page)} />
          ))}
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-5">
          {/* Compliance Progress */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="lg:col-span-1 bg-card rounded-[10px] border border-border/60 p-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <h2 className="text-[15px] font-semibold text-foreground mb-5 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-accent" />
              Compliance Progress
            </h2>
            <div className="grid grid-cols-2 gap-5">
              <CircularProgress value={gstProgress} label="GST Filing" color="accent" />
              <CircularProgress value={itProgress} label="IT Returns" color="primary" />
              <CircularProgress value={rocProgress} label="ROC Compliance" color="warning" />
              <CircularProgress value={docCompletion} label="Doc Completion" color="success" />
            </div>
          </motion.div>

          {/* Alerts Panel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-1 bg-card rounded-[10px] border border-border/60 p-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <h2 className="text-[15px] font-semibold text-foreground mb-4 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-destructive" />
              Smart Alerts
            </h2>
            <div className="space-y-2.5">
              {alerts.map((alert, i) => {
                const typeClasses: Record<string, string> = {
                  destructive: "bg-destructive/6 border-destructive/15 text-destructive",
                  warning: "bg-warning/6 border-warning/15 text-warning",
                  success: "bg-success/6 border-success/15 text-success",
                };
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + i * 0.08 }}
                    onClick={() => onNavigate?.(alert.page)}
                    className={`flex items-center gap-3 p-3 rounded-[10px] border cursor-pointer hover:scale-[1.02] transition-transform ${typeClasses[alert.type]}`}
                  >
                    <div className="relative">
                      <alert.icon className="w-4 h-4" />
                      {alert.type === "destructive" && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-destructive rounded-full animate-pulse" />
                      )}
                    </div>
                    <span className="text-[12px] font-medium">{alert.label}</span>
                  </motion.div>
                );
              })}
            </div>

            {/* Upcoming deadlines */}
            <div className="mt-5 pt-4 border-t border-border/40">
              <h3 className="text-[12px] font-semibold text-foreground mb-2.5 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-accent" />
                Next 7 Days
              </h3>
              {upcoming7Days.length > 0 ? (
                <div className="space-y-1.5">
                  {upcoming7Days.map((c) => (
                    <div key={c.id} className="flex items-center gap-2.5 p-2 rounded-lg bg-muted/50">
                      <Clock className="w-3 h-3 text-warning flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium text-foreground truncate">{c.compliance_type}</p>
                        <p className="text-[10px] text-muted-foreground">{getBusinessName(c.business_id)}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground flex-shrink-0">{c.next_due_date?.split("-").reverse().join("/")}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">No upcoming deadlines.</p>
              )}
            </div>
          </motion.div>

          {/* Activity Timeline + Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="lg:col-span-1 space-y-5"
          >
            {/* Quick Actions */}
            <div className="bg-card rounded-[10px] border border-border/60 p-5" style={{ boxShadow: "var(--shadow-card)" }}>
              <h2 className="text-[15px] font-semibold text-foreground mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {quickActions.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => onNavigate?.(action.page)}
                    className={`flex items-center gap-2 p-3 rounded-[10px] text-[12px] font-semibold transition-all duration-200 hover:-translate-y-0.5 btn-shine ${action.color}`}
                    style={{ boxShadow: "var(--shadow-sm)" }}
                  >
                    <action.icon className="w-4 h-4" />
                    {action.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Activity Timeline */}
            <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="px-5 py-4 border-b border-border/50">
                <h2 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
                  <Activity className="w-4 h-4 text-accent" />
                  Recent Activity
                </h2>
              </div>
              <div className="p-4">
                {activityLogs.length > 0 ? (
                  <div className="relative">
                    <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border" />
                    <div className="space-y-4">
                      {activityLogs.slice(0, 6).map((item, i) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.6 + i * 0.06 }}
                          className="flex items-start gap-3 relative"
                        >
                          <div className="w-[15px] h-[15px] rounded-full bg-accent/15 border-2 border-accent flex items-center justify-center flex-shrink-0 relative z-10">
                            <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                          </div>
                          <div className="flex-1 min-w-0 -mt-0.5">
                            <p className="text-[12px] font-medium text-foreground">{item.action}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {item.detail && <>{item.detail} · </>}
                              {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-[12px] text-muted-foreground text-center py-6">No recent activity.</p>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Compliance Overview Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-card rounded-[10px] border border-border/60 p-6"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <h2 className="text-[15px] font-semibold text-foreground mb-5 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-accent" />
            Compliance Overview
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { label: "Completed", count: completedCount, color: "bg-success", total: totalCompliance },
              { label: "Due Soon", count: dueSoonCount, color: "bg-warning", total: totalCompliance },
              { label: "Overdue", count: overdueCount, color: "bg-destructive", total: totalCompliance },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[13px] font-medium text-foreground">{item.label}</span>
                  <span className="text-[13px] font-bold text-foreground">{item.count}<span className="text-muted-foreground font-normal">/{item.total}</span></span>
                </div>
                <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${item.color}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${item.total > 0 ? (item.count / item.total) * 100 : 0}%` }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.6 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Download Backend Guide */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-card rounded-[10px] border border-border/60 p-6 flex flex-col sm:flex-row items-center gap-4"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-[14px] font-semibold text-foreground">Backend Integration Guide</h3>
            <p className="text-[12px] text-muted-foreground mt-0.5">Complete documentation for database, APIs, storage, auth & deployment.</p>
          </div>
          <Button onClick={handleDownloadGuide} className="rounded-xl gap-2 flex-shrink-0">
            <Download className="w-4 h-4" />
            Download Guide
          </Button>
        </motion.div>
      </div>
    </div>
  );
};

export default DashboardHome;
