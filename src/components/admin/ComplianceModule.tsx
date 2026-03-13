import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ClipboardCheck, Calendar as CalIcon, List, CheckCircle2, Clock, AlertTriangle, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import ComplianceCalendar from "./ComplianceCalendar";
import type { Client, Business, Compliance, Profile } from "@/lib/supabase-types";

interface ComplianceModuleProps {
  clients: Client[];
  businesses: Business[];
  compliance: Compliance[];
  profiles?: Profile[];
  onRefresh: () => void;
}

const ComplianceModule = ({ clients, businesses, compliance, profiles = [], onRefresh }: ComplianceModuleProps) => {
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [filterClient, setFilterClient] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    client_id: "", business_id: "", compliance_type: "", description: "",
    next_due_date: "", frequency: "Monthly", assigned_employee_id: "",
  });

  const filteredCompliance = useMemo(() => {
    return compliance.filter((c) => {
      const biz = businesses.find((b) => b.id === c.business_id);
      if (!biz || biz.deleted_at) return false;
      if (filterClient !== "all" && biz.client_id !== filterClient) return false;
      if (filterStatus !== "all" && c.status !== filterStatus) return false;
      return true;
    });
  }, [compliance, businesses, filterClient, filterStatus]);

  const getBusinessName = (businessId: string) =>
    businesses.find((b) => b.id === businessId)?.business_name || "Unknown";

  const getClientName = (businessId: string) => {
    const biz = businesses.find((b) => b.id === businessId);
    if (!biz) return "Unknown";
    return clients.find((c) => c.id === biz.client_id)?.client_name || "Unknown";
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "Completed": return <CheckCircle2 className="w-4 h-4 text-success" />;
      case "Overdue": return <AlertTriangle className="w-4 h-4 text-destructive" />;
      case "Due Soon": return <Clock className="w-4 h-4 text-warning" />;
      default: return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "Completed": return "bg-success/10 text-success";
      case "Overdue": return "bg-destructive/10 text-destructive";
      case "Due Soon": return "bg-warning/10 text-warning";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const handleMarkCompleted = async (id: string) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { data: profile } = await (supabase as any).from("profiles").select("full_name").eq("user_id", userData.user?.id).single();
      const completedByName = profile?.full_name || "Admin";

      const { error } = await (supabase as any).from("compliance").update({
        status: "Completed",
        last_filed_date: new Date().toISOString().split("T")[0],
        completed_at: new Date().toISOString(),
        completed_by: completedByName,
      }).eq("id", id);
      if (error) throw error;

      // Send notification to client
      supabase.functions.invoke("compliance-reminder", {
        body: { compliance_id: id, completed_by_name: completedByName },
      }).catch(() => {});

      toast.success("Marked as completed");
      onRefresh();
    } catch (err: any) {
      toast.error("Failed: " + err.message);
    }
  };

  const clientBusinesses = useMemo(() => {
    if (!form.client_id) return [];
    return businesses.filter((b) => b.client_id === form.client_id && !b.deleted_at);
  }, [form.client_id, businesses]);

  const employees = useMemo(() => profiles.filter((p) => p.role === "employee"), [profiles]);

  const handleCreateTask = async () => {
    if (!form.business_id || !form.compliance_type || !form.next_due_date) {
      toast.error("Business, type, and due date are required"); return;
    }
    try {
      const { error } = await (supabase as any).from("compliance").insert({
        business_id: form.business_id,
        compliance_type: form.compliance_type,
        frequency: form.frequency,
        next_due_date: form.next_due_date,
        notes: form.description || null,
        assigned_employee_id: form.assigned_employee_id || null,
        status: "Upcoming",
        is_required: true,
      });
      if (error) throw error;
      toast.success("Compliance task created");
      setShowCreate(false);
      setForm({ client_id: "", business_id: "", compliance_type: "", description: "", next_due_date: "", frequency: "Monthly", assigned_employee_id: "" });
      onRefresh();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const counts = useMemo(() => ({
    total: filteredCompliance.length,
    completed: filteredCompliance.filter((c) => c.status === "Completed").length,
    dueSoon: filteredCompliance.filter((c) => c.status === "Due Soon").length,
    overdue: filteredCompliance.filter((c) => c.status === "Overdue").length,
    upcoming: filteredCompliance.filter((c) => c.status === "Upcoming").length,
  }), [filteredCompliance]);

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
              <ClipboardCheck className="w-6 h-6 text-accent" />
              Compliance Center
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{counts.total} compliance items tracked</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowCreate(true)} className="rounded-xl text-sm h-9">
              <Plus className="w-4 h-4" />Create Task
            </Button>
            <Button variant={viewMode === "list" ? "default" : "outline"} onClick={() => setViewMode("list")} className="rounded-xl text-sm h-9">
              <List className="w-4 h-4" />List
            </Button>
            <Button variant={viewMode === "calendar" ? "default" : "outline"} onClick={() => setViewMode("calendar")} className="rounded-xl text-sm h-9">
              <CalIcon className="w-4 h-4" />Calendar
            </Button>
          </div>
        </div>

        {/* Create Task Form */}
        {showCreate && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl border border-border/60 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-semibold text-foreground">Create Compliance Task</h2>
              <button onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Client *</label>
                <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value, business_id: "" })} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  <option value="">Select Client</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Business *</label>
                <select value={form.business_id} onChange={(e) => setForm({ ...form, business_id: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  <option value="">Select Business</option>
                  {clientBusinesses.map((b) => <option key={b.id} value={b.id}>{b.business_name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Compliance Type *</label>
                <select value={form.compliance_type} onChange={(e) => setForm({ ...form, compliance_type: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  <option value="">Select Type</option>
                  {["GST", "GSTR-1", "GSTR-3B", "ITR", "TDS", "PT", "ROC", "DSC", "FSSAI", "PAN", "License", "Other"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Due Date *</label>
                <Input type="date" value={form.next_due_date} onChange={(e) => setForm({ ...form, next_due_date: e.target.value })} className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Frequency</label>
                <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  {["Monthly", "Quarterly", "Yearly", "One-time"].map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Assigned Employee</label>
                <select value={form.assigned_employee_id} onChange={(e) => setForm({ ...form, assigned_employee_id: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  <option value="">Select Employee</option>
                  {employees.map((p) => <option key={p.user_id} value={p.user_id}>{p.full_name}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Task details..." className="w-full h-20 px-3 py-2 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <Button variant="outline" onClick={() => setShowCreate(false)} className="rounded-xl">Cancel</Button>
              <Button onClick={handleCreateTask} className="rounded-xl">Create Task</Button>
            </div>
          </motion.div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Completed", count: counts.completed, color: "text-success bg-success/10" },
            { label: "Due Soon", count: counts.dueSoon, color: "text-warning bg-warning/10" },
            { label: "Overdue", count: counts.overdue, color: "text-destructive bg-destructive/10" },
            { label: "Upcoming", count: counts.upcoming, color: "text-muted-foreground bg-muted" },
          ].map((item) => (
            <div key={item.label} className="bg-card rounded-2xl border border-border/60 p-4">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1">{item.label}</p>
              <p className={`text-2xl font-bold ${item.color.split(" ")[0]}`}>{item.count}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <select value={filterClient} onChange={(e) => setFilterClient(e.target.value)} className="h-9 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
            <option value="all">All Clients</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="h-9 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
            <option value="all">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Due Soon">Due Soon</option>
            <option value="Overdue">Overdue</option>
            <option value="Upcoming">Upcoming</option>
          </select>
        </div>

        {viewMode === "calendar" ? (
          <ComplianceCalendar
            compliance={filteredCompliance}
            businesses={businesses}
            clients={clients}
          />
        ) : (
          <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Type</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Business</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Client</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Frequency</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Due Date</th>
                    <th className="text-right px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCompliance.map((c, i) => (
                    <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="border-b border-border/30 hover:bg-secondary/30 transition-colors">
                      <td className="px-5 py-3.5">{statusIcon(c.status)}</td>
                      <td className="px-5 py-3.5 text-[13px] font-medium text-foreground">{c.compliance_type}</td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{getBusinessName(c.business_id)}</td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{getClientName(c.business_id)}</td>
                      <td className="px-5 py-3.5 text-[11px] text-muted-foreground">{c.frequency}</td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{c.next_due_date || "—"}</td>
                      <td className="px-5 py-3.5 text-right">
                        {c.status !== "Completed" && (
                          <Button size="sm" variant="ghost" onClick={() => handleMarkCompleted(c.id)} className="h-7 px-3 text-[11px] rounded-lg text-success hover:bg-success/10">
                            <CheckCircle2 className="w-3 h-3" />
                            Complete
                          </Button>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredCompliance.length === 0 && (
              <div className="text-center py-12">
                <ClipboardCheck className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No compliance items match your filters.</p>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default ComplianceModule;
