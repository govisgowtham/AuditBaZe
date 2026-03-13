import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Ticket, Plus, Edit2, Trash2, CheckCircle2, Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Client, Business, Profile } from "@/lib/supabase-types";

export interface TicketRecord {
  id: string;
  ticket_number: string;
  client_id: string;
  business_id: string | null;
  work_type: string;
  description: string | null;
  work_date: string;
  assigned_employee_id: string | null;
  amount: number;
  status: string;
  created_at: string;
  updated_at: string;
}

interface TicketModuleProps {
  clients: Client[];
  businesses: Business[];
  tickets: TicketRecord[];
  profiles?: Profile[];
  onRefresh: () => void;
}

const TicketModule = ({ clients, businesses, tickets, profiles = [], onRefresh }: TicketModuleProps) => {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [filterClient, setFilterClient] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [form, setForm] = useState({
    client_id: "", business_id: "", work_type: "", description: "",
    work_date: new Date().toISOString().split("T")[0], assigned_employee_id: "", amount: "",
  });

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (filterClient !== "all" && t.client_id !== filterClient) return false;
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      return true;
    });
  }, [tickets, filterClient, filterStatus]);

  const getClientName = (id: string) => clients.find((c) => c.id === id)?.client_name || "—";
  const getBusinessName = (id: string | null) => id ? businesses.find((b) => b.id === id)?.business_name || "—" : "—";
  const getEmployeeName = (id: string | null) => id ? profiles.find((p) => p.user_id === id)?.full_name || "—" : "—";

  const clientBusinesses = useMemo(() => {
    if (!form.client_id) return [];
    return businesses.filter((b) => b.client_id === form.client_id && !b.deleted_at);
  }, [form.client_id, businesses]);

  const employees = useMemo(() => profiles.filter((p) => p.role === "employee"), [profiles]);

  const resetForm = () => {
    setForm({ client_id: "", business_id: "", work_type: "", description: "", work_date: new Date().toISOString().split("T")[0], assigned_employee_id: "", amount: "" });
    setEditId(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!form.client_id || !form.work_type) { toast.error("Client and work type are required"); return; }
    try {
      const payload = {
        client_id: form.client_id,
        business_id: form.business_id || null,
        work_type: form.work_type,
        description: form.description || null,
        work_date: form.work_date,
        assigned_employee_id: form.assigned_employee_id || null,
        amount: parseFloat(form.amount) || 0,
      };
      if (editId) {
        const { error } = await (supabase as any).from("tickets").update(payload).eq("id", editId);
        if (error) throw error;
        toast.success("Ticket updated");
      } else {
        const { error } = await (supabase as any).from("tickets").insert(payload);
        if (error) throw error;
        toast.success("Ticket created");
      }
      resetForm();
      onRefresh();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const handleEdit = (t: TicketRecord) => {
    setForm({
      client_id: t.client_id, business_id: t.business_id || "", work_type: t.work_type,
      description: t.description || "", work_date: t.work_date, assigned_employee_id: t.assigned_employee_id || "",
      amount: String(t.amount),
    });
    setEditId(t.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this ticket?")) return;
    try {
      const { error } = await (supabase as any).from("tickets").delete().eq("id", id);
      if (error) throw error;
      toast.success("Ticket deleted");
      onRefresh();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const handleComplete = async (id: string) => {
    try {
      const { error } = await (supabase as any).from("tickets").update({ status: "Completed" }).eq("id", id);
      if (error) throw error;
      toast.success("Ticket completed");
      onRefresh();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "Completed": return "bg-success/10 text-success";
      case "In Progress": return "bg-warning/10 text-warning";
      default: return "bg-destructive/10 text-destructive";
    }
  };

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
              <Ticket className="w-6 h-6 text-accent" />Ticket Management
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{tickets.length} tickets total</p>
          </div>
          <Button onClick={() => { resetForm(); setShowForm(true); }} className="rounded-xl">
            <Plus className="w-4 h-4" />Create Ticket
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <select value={filterClient} onChange={(e) => setFilterClient(e.target.value)} className="h-9 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground">
            <option value="all">All Clients</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="h-9 px-3 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground">
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {/* Form */}
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl border border-border/60 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-semibold text-foreground">{editId ? "Edit Ticket" : "Create Ticket"}</h2>
              <button onClick={resetForm} className="p-1.5 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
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
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Business</label>
                <select value={form.business_id} onChange={(e) => setForm({ ...form, business_id: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  <option value="">Select Business</option>
                  {clientBusinesses.map((b) => <option key={b.id} value={b.id}>{b.business_name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Work Type *</label>
                <Input value={form.work_type} onChange={(e) => setForm({ ...form, work_type: e.target.value })} placeholder="e.g. GST Filing" className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Work Date</label>
                <Input type="date" value={form.work_date} onChange={(e) => setForm({ ...form, work_date: e.target.value })} className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Assigned Employee</label>
                <select value={form.assigned_employee_id} onChange={(e) => setForm({ ...form, assigned_employee_id: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  <option value="">Select Employee</option>
                  {employees.map((p) => <option key={p.user_id} value={p.user_id}>{p.full_name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Amount (₹)</label>
                <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="rounded-xl" />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Work description..." className="w-full h-20 px-3 py-2 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <Button variant="outline" onClick={resetForm} className="rounded-xl">Cancel</Button>
              <Button onClick={handleSave} className="rounded-xl">{editId ? "Update" : "Create"} Ticket</Button>
            </div>
          </motion.div>
        )}

        {/* Table */}
        <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  {["Ticket ID", "Client", "Business", "Work Type", "Date", "Employee", "Amount", "Status", "Actions"].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-border/30 hover:bg-secondary/30 transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-semibold text-accent">{t.ticket_number}</td>
                    <td className="px-5 py-3.5 text-[13px] text-foreground">{getClientName(t.client_id)}</td>
                    <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{getBusinessName(t.business_id)}</td>
                    <td className="px-5 py-3.5 text-[13px] font-medium text-foreground">{t.work_type}</td>
                    <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{t.work_date}</td>
                    <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{getEmployeeName(t.assigned_employee_id)}</td>
                    <td className="px-5 py-3.5 text-[13px] font-medium text-foreground">₹{Number(t.amount).toLocaleString()}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusBadge(t.status)}`}>{t.status}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex gap-1">
                        {t.status !== "Completed" && (
                          <button onClick={() => handleComplete(t.id)} className="p-1.5 rounded-lg hover:bg-success/10 text-muted-foreground hover:text-success" title="Complete">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button onClick={() => handleEdit(t)} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground" title="Edit">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(t.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12">
              <Ticket className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No tickets found.</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default TicketModule;
