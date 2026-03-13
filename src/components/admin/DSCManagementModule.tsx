import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Fingerprint, Plus, Calendar as CalIcon, List, CheckCircle2, Clock,
  AlertTriangle, X, Search, Filter, Edit2, Trash2, Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import ComplianceCalendar from "./ComplianceCalendar";
import type { Client, Business, Compliance } from "@/lib/supabase-types";

interface DSCManagementModuleProps {
  clients: Client[];
  businesses: Business[];
  compliance: Compliance[];
  onRefresh: () => void;
}

const COMPLIANCE_TYPES = [
  "DSC (Digital Signature Certificate)",
  "GST Certificate",
  "GSTR-1 Filing",
  "GSTR-3B Filing",
  "PAN Document",
  "Trade License",
  "Shop License",
  "FSSAI License",
  "Import/Export License",
  "Professional Tax",
  "TDS Filing",
  "ITR Filing",
  "ROC Filing",
  "Other",
];

const getRemainingDays = (expiryDate: string | null): number | null => {
  if (!expiryDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const getStatusColor = (days: number | null) => {
  if (days === null) return { bg: "bg-muted", text: "text-muted-foreground", label: "No Date" };
  if (days < 0) return { bg: "bg-destructive/10", text: "text-destructive", label: "Expired" };
  if (days < 7) return { bg: "bg-destructive/10", text: "text-destructive", label: "Critical" };
  if (days < 30) return { bg: "bg-orange-500/10", text: "text-orange-500", label: "Urgent" };
  if (days < 60) return { bg: "bg-warning/10", text: "text-warning", label: "Attention" };
  return { bg: "bg-success/10", text: "text-success", label: "Safe" };
};

const getDotColor = (days: number | null) => {
  if (days === null) return "bg-muted-foreground";
  if (days < 7) return "bg-destructive";
  if (days < 30) return "bg-orange-500";
  if (days < 60) return "bg-warning";
  return "bg-success";
};

const DSCManagementModule = ({ clients, businesses, compliance, onRefresh }: DSCManagementModuleProps) => {
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [filterClient, setFilterClient] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<Compliance | null>(null);

  // Form state
  const [formClientId, setFormClientId] = useState("");
  const [formBusinessId, setFormBusinessId] = useState("");
  const [formType, setFormType] = useState("");
  const [formDocName, setFormDocName] = useState("");
  const [formExpiryDate, setFormExpiryDate] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formFrequency, setFormFrequency] = useState("Yearly");
  const [saving, setSaving] = useState(false);

  const clientBusinesses = useMemo(() => {
    if (!formClientId) return [];
    return businesses.filter((b) => b.client_id === formClientId && !b.deleted_at);
  }, [formClientId, businesses]);

  const filteredCompliance = useMemo(() => {
    return compliance.filter((c) => {
      const biz = businesses.find((b) => b.id === c.business_id);
      if (!biz || biz.deleted_at) return false;
      if (filterClient !== "all" && biz.client_id !== filterClient) return false;
      if (filterStatus !== "all" && c.status !== filterStatus) return false;
      if (filterType !== "all" && c.compliance_type !== filterType) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const clientName = clients.find((cl) => cl.id === biz.client_id)?.client_name || "";
        if (
          !c.compliance_type.toLowerCase().includes(q) &&
          !biz.business_name.toLowerCase().includes(q) &&
          !clientName.toLowerCase().includes(q) &&
          !(c.document_name || "").toLowerCase().includes(q)
        ) return false;
      }
      return true;
    });
  }, [compliance, businesses, clients, filterClient, filterStatus, filterType, searchQuery]);

  const getBusinessName = (businessId: string) =>
    businesses.find((b) => b.id === businessId)?.business_name || "Unknown";

  const getClientName = (businessId: string) => {
    const biz = businesses.find((b) => b.id === businessId);
    if (!biz) return "Unknown";
    return clients.find((c) => c.id === biz.client_id)?.client_name || "Unknown";
  };

  const getGSTNumber = (businessId: string) =>
    businesses.find((b) => b.id === businessId)?.gst_number || "—";

  const getPANNumber = (businessId: string) =>
    businesses.find((b) => b.id === businessId)?.pan_number || "—";

  const counts = useMemo(() => {
    const items = filteredCompliance;
    let critical = 0, urgent = 0, attention = 0, safe = 0, expired = 0;
    items.forEach((c) => {
      const days = getRemainingDays(c.expiry_date || c.next_due_date);
      if (days === null) return;
      if (days < 0) expired++;
      else if (days < 7) critical++;
      else if (days < 30) urgent++;
      else if (days < 60) attention++;
      else safe++;
    });
    return { total: items.length, critical, urgent, attention, safe, expired, completed: items.filter(c => c.status === "Completed").length };
  }, [filteredCompliance]);

  const handleCreate = async () => {
    if (!formBusinessId || !formType || !formExpiryDate) {
      toast.error("Please fill all required fields");
      return;
    }
    setSaving(true);
    try {
      const { error } = await (supabase as any).from("compliance").insert({
        business_id: formBusinessId,
        compliance_type: formType,
        document_name: formDocName || null,
        expiry_date: formExpiryDate,
        next_due_date: formExpiryDate,
        frequency: formFrequency,
        notes: formNotes || null,
        status: "Upcoming",
        is_required: true,
      });
      if (error) throw error;
      toast.success("Compliance task created");
      resetForm();
      onRefresh();
    } catch (err: any) {
      toast.error("Failed: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setShowCreateForm(false);
    setFormClientId("");
    setFormBusinessId("");
    setFormType("");
    setFormDocName("");
    setFormExpiryDate("");
    setFormNotes("");
    setFormFrequency("Yearly");
  };

  const handleMarkCompleted = async (id: string) => {
    try {
      const { error } = await (supabase as any).from("compliance").update({
        status: "Completed",
        last_filed_date: new Date().toISOString().split("T")[0],
        completed_at: new Date().toISOString(),
        completed_by: "Admin",
      }).eq("id", id);
      if (error) throw error;
      toast.success("Marked as completed");
      setSelectedItem(null);
      onRefresh();
    } catch (err: any) {
      toast.error("Failed: " + err.message);
    }
  };

  const uniqueTypes = useMemo(() => {
    const types = new Set(compliance.map((c) => c.compliance_type));
    return Array.from(types).sort();
  }, [compliance]);

  return (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
              <Fingerprint className="w-6 h-6 text-accent" />
              DSC & Compliance Management
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{counts.total} compliance items tracked</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setShowCreateForm(true)} className="rounded-xl text-sm h-9 bg-accent text-accent-foreground hover:bg-accent/90">
              <Plus className="w-4 h-4" /> Add Task
            </Button>
            <Button variant={viewMode === "list" ? "default" : "outline"} onClick={() => setViewMode("list")} className="rounded-xl text-sm h-9">
              <List className="w-4 h-4" /> List
            </Button>
            <Button variant={viewMode === "calendar" ? "default" : "outline"} onClick={() => setViewMode("calendar")} className="rounded-xl text-sm h-9">
              <CalIcon className="w-4 h-4" /> Calendar
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {[
            { label: "Expired", count: counts.expired, color: "text-destructive bg-destructive/10" },
            { label: "Critical (<7d)", count: counts.critical, color: "text-destructive bg-destructive/10" },
            { label: "Urgent (7-30d)", count: counts.urgent, color: "text-orange-500 bg-orange-500/10" },
            { label: "Attention (30-60d)", count: counts.attention, color: "text-warning bg-warning/10" },
            { label: "Safe (>60d)", count: counts.safe, color: "text-success bg-success/10" },
            { label: "Completed", count: counts.completed, color: "text-success bg-success/10" },
          ].map((item) => (
            <div key={item.label} className="bg-card rounded-2xl border border-border/60 p-3 md:p-4">
              <p className="text-[10px] md:text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1">{item.label}</p>
              <p className={`text-xl md:text-2xl font-bold ${item.color.split(" ")[0]}`}>{item.count}</p>
            </div>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search compliance..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>
          <select value={filterClient} onChange={(e) => setFilterClient(e.target.value)} className="h-9 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30">
            <option value="all">All Clients</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="h-9 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30">
            <option value="all">All Types</option>
            {uniqueTypes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="h-9 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30">
            <option value="all">All Statuses</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Due Soon">Due Soon</option>
            <option value="Overdue">Overdue</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {/* Calendar View */}
        {viewMode === "calendar" ? (
          <ComplianceCalendar compliance={filteredCompliance} businesses={businesses} clients={clients} />
        ) : (
          /* List View */
          <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50">
                    {["Status", "Compliance Type", "Document", "Client", "Business", "GST No.", "Expiry Date", "Remaining", "Action"].map((h) => (
                      <th key={h} className="text-left px-3 md:px-5 py-3.5 text-[10px] md:text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredCompliance.map((c, i) => {
                    const dateField = c.expiry_date || c.next_due_date;
                    const days = getRemainingDays(dateField);
                    const statusColor = getStatusColor(days);
                    const dotColor = getDotColor(days);
                    return (
                      <motion.tr
                        key={c.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.015 }}
                        className="border-b border-border/30 hover:bg-secondary/30 transition-colors cursor-pointer"
                        onClick={() => setSelectedItem(c)}
                      >
                        <td className="px-3 md:px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className={`w-2.5 h-2.5 rounded-full ${c.status === "Completed" ? "bg-success" : dotColor}`} />
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${c.status === "Completed" ? "bg-success/10 text-success" : statusColor.bg + " " + statusColor.text}`}>
                              {c.status === "Completed" ? "Done" : statusColor.label}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 md:px-5 py-3.5 text-[12px] md:text-[13px] font-medium text-foreground">{c.compliance_type}</td>
                        <td className="px-3 md:px-5 py-3.5 text-[12px] md:text-[13px] text-muted-foreground">{c.document_name || "—"}</td>
                        <td className="px-3 md:px-5 py-3.5 text-[12px] md:text-[13px] text-muted-foreground">{getClientName(c.business_id)}</td>
                        <td className="px-3 md:px-5 py-3.5 text-[12px] md:text-[13px] text-muted-foreground">{getBusinessName(c.business_id)}</td>
                        <td className="px-3 md:px-5 py-3.5 text-[11px] text-muted-foreground font-mono">{getGSTNumber(c.business_id)}</td>
                        <td className="px-3 md:px-5 py-3.5 text-[12px] md:text-[13px] text-muted-foreground whitespace-nowrap">{dateField || "—"}</td>
                        <td className="px-3 md:px-5 py-3.5">
                          {days !== null && c.status !== "Completed" ? (
                            <span className={`text-[12px] font-bold ${statusColor.text}`}>
                              {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`}
                            </span>
                          ) : c.status === "Completed" ? (
                            <span className="text-[12px] text-success font-medium">✓</span>
                          ) : "—"}
                        </td>
                        <td className="px-3 md:px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                          {c.status !== "Completed" && (
                            <Button size="sm" variant="ghost" onClick={() => handleMarkCompleted(c.id)} className="h-7 px-3 text-[11px] rounded-lg text-success hover:bg-success/10">
                              <CheckCircle2 className="w-3 h-3" /> Complete
                            </Button>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredCompliance.length === 0 && (
              <div className="text-center py-12">
                <Fingerprint className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No compliance items match your filters.</p>
              </div>
            )}
          </div>
        )}

        {/* Create Task Modal */}
        <AnimatePresence>
          {showCreateForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
              onClick={() => resetForm()}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card rounded-2xl border border-border/60 w-full max-w-lg max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between px-6 py-4 border-b border-border/50">
                  <h2 className="text-[16px] font-semibold text-foreground">Create Compliance Task</h2>
                  <button onClick={() => resetForm()} className="p-1.5 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
                </div>
                <div className="px-6 py-5 space-y-4">
                  {/* Client */}
                  <div>
                    <label className="text-[12px] font-medium text-muted-foreground mb-1.5 block">Client *</label>
                    <select value={formClientId} onChange={(e) => { setFormClientId(e.target.value); setFormBusinessId(""); }} className="w-full h-10 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30">
                      <option value="">Select Client</option>
                      {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}
                    </select>
                  </div>
                  {/* Business */}
                  <div>
                    <label className="text-[12px] font-medium text-muted-foreground mb-1.5 block">Business *</label>
                    <select value={formBusinessId} onChange={(e) => setFormBusinessId(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30">
                      <option value="">Select Business</option>
                      {clientBusinesses.map((b) => <option key={b.id} value={b.id}>{b.business_name}</option>)}
                    </select>
                  </div>
                  {/* Compliance Type */}
                  <div>
                    <label className="text-[12px] font-medium text-muted-foreground mb-1.5 block">Compliance Type *</label>
                    <select value={formType} onChange={(e) => setFormType(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30">
                      <option value="">Select Type</option>
                      {COMPLIANCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  {/* Document Name */}
                  <div>
                    <label className="text-[12px] font-medium text-muted-foreground mb-1.5 block">Document Name</label>
                    <input value={formDocName} onChange={(e) => setFormDocName(e.target.value)} placeholder="e.g. GST Certificate FY 2025-26" className="w-full h-10 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30" />
                  </div>
                  {/* Expiry Date */}
                  <div>
                    <label className="text-[12px] font-medium text-muted-foreground mb-1.5 block">Expiry / Due Date *</label>
                    <input type="date" value={formExpiryDate} onChange={(e) => setFormExpiryDate(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30" />
                  </div>
                  {/* Frequency */}
                  <div>
                    <label className="text-[12px] font-medium text-muted-foreground mb-1.5 block">Frequency</label>
                    <select value={formFrequency} onChange={(e) => setFormFrequency(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30">
                      <option value="One-Time">One-Time</option>
                      <option value="Monthly">Monthly</option>
                      <option value="Quarterly">Quarterly</option>
                      <option value="Yearly">Yearly</option>
                    </select>
                  </div>
                  {/* Notes */}
                  <div>
                    <label className="text-[12px] font-medium text-muted-foreground mb-1.5 block">Notes</label>
                    <textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} rows={3} placeholder="Additional notes..." className="w-full px-3 py-2 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none" />
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-border/50 flex gap-3 justify-end">
                  <Button variant="outline" onClick={() => resetForm()} className="rounded-xl">Cancel</Button>
                  <Button onClick={handleCreate} disabled={saving} className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90">
                    {saving ? "Creating..." : "Create Task"}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Detail Modal */}
        <AnimatePresence>
          {selectedItem && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
              onClick={() => setSelectedItem(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card rounded-2xl border border-border/60 w-full max-w-md"
              >
                <div className="flex items-center justify-between px-6 py-4 border-b border-border/50">
                  <h2 className="text-[16px] font-semibold text-foreground">Compliance Details</h2>
                  <button onClick={() => setSelectedItem(null)} className="p-1.5 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
                </div>
                <div className="px-6 py-5 space-y-3">
                  {(() => {
                    const c = selectedItem;
                    const dateField = c.expiry_date || c.next_due_date;
                    const days = getRemainingDays(dateField);
                    const statusColor = getStatusColor(days);
                    return (
                      <>
                        <DetailRow label="Compliance Type" value={c.compliance_type} />
                        <DetailRow label="Document" value={c.document_name || "—"} />
                        <DetailRow label="Client" value={getClientName(c.business_id)} />
                        <DetailRow label="Business" value={getBusinessName(c.business_id)} />
                        <DetailRow label="GST Number" value={getGSTNumber(c.business_id)} />
                        <DetailRow label="PAN Number" value={getPANNumber(c.business_id)} />
                        <DetailRow label="Expiry Date" value={dateField || "—"} />
                        <DetailRow label="Remaining" value={days !== null ? (days < 0 ? `${Math.abs(days)} days overdue` : `${days} days`) : "—"} valueClass={statusColor.text} />
                        <DetailRow label="Frequency" value={c.frequency} />
                        <DetailRow label="Status" value={c.status} />
                        {c.notes && <DetailRow label="Notes" value={c.notes} />}
                        {c.completed_by && <DetailRow label="Completed By" value={c.completed_by} />}
                        {c.completed_at && <DetailRow label="Completed At" value={new Date(c.completed_at).toLocaleDateString()} />}
                        {c.uploaded_document && <DetailRow label="Uploaded Document" value={c.uploaded_document} />}
                      </>
                    );
                  })()}
                </div>
                {selectedItem.status !== "Completed" && (
                  <div className="px-6 py-4 border-t border-border/50 flex justify-end">
                    <Button onClick={() => handleMarkCompleted(selectedItem.id)} className="rounded-xl bg-success text-white hover:bg-success/90">
                      <CheckCircle2 className="w-4 h-4" /> Mark as Completed
                    </Button>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

const DetailRow = ({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) => (
  <div className="flex justify-between items-start gap-4">
    <span className="text-[12px] font-medium text-muted-foreground whitespace-nowrap">{label}</span>
    <span className={`text-[12px] font-medium text-right ${valueClass || "text-foreground"}`}>{value}</span>
  </div>
);

export default DSCManagementModule;
