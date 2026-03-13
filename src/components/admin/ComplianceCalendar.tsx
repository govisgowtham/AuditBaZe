import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, X, CheckCircle2, AlertTriangle, Clock, Eye } from "lucide-react";
import type { Client, Business, Compliance } from "@/lib/supabase-types";

interface ComplianceCalendarProps {
  compliance: Compliance[];
  businesses: Business[];
  clients: Client[];
}

const ComplianceCalendar = ({ compliance, businesses, clients }: ComplianceCalendarProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Compliance | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const monthName = currentDate.toLocaleString("default", { month: "long", year: "numeric" });

  const complianceByDate = useMemo(() => {
    const map: Record<string, Compliance[]> = {};
    compliance.forEach((c) => {
      if (c.next_due_date) {
        const key = c.next_due_date;
        if (!map[key]) map[key] = [];
        map[key].push(c);
      }
    });
    return map;
  }, [compliance]);

  const getBusinessName = (businessId: string) =>
    businesses.find((b) => b.id === businessId)?.business_name || "Unknown";

  const getClientName = (businessId: string) => {
    const biz = businesses.find((b) => b.id === businessId);
    if (!biz) return "Unknown";
    return clients.find((c) => c.id === biz.client_id)?.client_name || "Unknown";
  };

  const getDayColor = (dateStr: string) => {
    const items = complianceByDate[dateStr];
    if (!items) return "";
    if (items.some((c) => c.status === "Overdue")) return "bg-destructive/15 text-destructive font-bold";
    if (items.some((c) => c.status === "Due Soon")) return "bg-warning/15 text-warning font-bold";
    if (items.every((c) => c.status === "Completed")) return "bg-success/15 text-success font-bold";
    return "bg-accent/10 text-accent font-semibold";
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "Completed": return "bg-success/10 text-success";
      case "Overdue": return "bg-destructive/10 text-destructive";
      case "Due Soon": return "bg-warning/10 text-warning";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const selectedItems = selectedDate ? complianceByDate[selectedDate] || [] : [];

  return (
    <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border/50">
        <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-secondary transition-colors">
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <h3 className="text-lg font-bold text-foreground">{monthName}</h3>
        <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-secondary transition-colors">
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-border/30">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="text-center py-3 text-[12px] font-semibold text-muted-foreground uppercase tracking-wider">{d}</div>
        ))}
      </div>

      {/* Days - larger cells */}
      <div className="grid grid-cols-7">
        {days.map((day, i) => {
          if (day === null) return <div key={`empty-${i}`} className="min-h-[100px] border-b border-r border-border/20" />;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const items = complianceByDate[dateStr] || [];
          const hasItems = items.length > 0;
          const color = getDayColor(dateStr);
          const isSelected = selectedDate === dateStr;
          const isToday = new Date().toISOString().split("T")[0] === dateStr;

          return (
            <div
              key={dateStr}
              onClick={() => hasItems && setSelectedDate(isSelected ? null : dateStr)}
              className={`min-h-[100px] border-b border-r border-border/20 p-2 transition-all ${hasItems ? "cursor-pointer hover:bg-secondary/40" : ""} ${isSelected ? "ring-2 ring-accent/40 ring-inset bg-accent/5" : ""} ${isToday ? "bg-primary/5" : ""}`}
            >
              <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-[13px] ${color} ${isToday ? "ring-2 ring-primary/30" : ""}`}>
                {day}
              </span>
              {hasItems && (
                <div className="mt-1 space-y-0.5">
                  {items.slice(0, 3).map((c, j) => (
                    <div key={j} className={`text-[10px] px-1.5 py-0.5 rounded truncate ${
                      c.status === "Overdue" ? "bg-destructive/10 text-destructive" :
                      c.status === "Completed" ? "bg-success/10 text-success" :
                      c.status === "Due Soon" ? "bg-warning/10 text-warning" :
                      "bg-accent/10 text-accent"
                    }`}>
                      {c.compliance_type} – {getBusinessName(c.business_id).split(" ")[0]}
                    </div>
                  ))}
                  {items.length > 3 && (
                    <span className="text-[9px] text-muted-foreground font-medium">+{items.length - 3} more</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Date Details */}
      <AnimatePresence>
        {selectedDate && selectedItems.length > 0 && !selectedTask && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-border/50 overflow-hidden">
            <div className="px-5 py-3 flex items-center justify-between bg-secondary/20">
              <p className="text-[14px] font-semibold text-foreground">{selectedDate} — {selectedItems.length} task{selectedItems.length !== 1 ? "s" : ""}</p>
              <button onClick={() => setSelectedDate(null)} className="p-1 rounded hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="px-5 pb-4 space-y-2">
              {selectedItems.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/40 hover:bg-secondary/60 cursor-pointer transition-colors" onClick={() => setSelectedTask(c)}>
                  {c.status === "Completed" ? <CheckCircle2 className="w-4 h-4 text-success" /> :
                   c.status === "Overdue" ? <AlertTriangle className="w-4 h-4 text-destructive" /> :
                   <Clock className="w-4 h-4 text-warning" />}
                  <div className="flex-1">
                    <p className="text-[13px] font-medium text-foreground">{c.compliance_type} — {getBusinessName(c.business_id)}</p>
                    <p className="text-[11px] text-muted-foreground">{getClientName(c.business_id)} · {c.frequency}</p>
                  </div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusBadge(c.status)}`}>{c.status}</span>
                  <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task Detail View */}
      <AnimatePresence>
        {selectedTask && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-border/50 overflow-hidden">
            <div className="px-5 py-3 flex items-center justify-between bg-accent/5">
              <p className="text-[14px] font-semibold text-foreground">Task Details</p>
              <button onClick={() => setSelectedTask(null)} className="p-1 rounded hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="px-5 pb-5">
              <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-xl bg-secondary/30">
                <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Client</p><p className="text-[13px] font-medium text-foreground">{getClientName(selectedTask.business_id)}</p></div>
                <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Business</p><p className="text-[13px] font-medium text-foreground">{getBusinessName(selectedTask.business_id)}</p></div>
                <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Compliance Type</p><p className="text-[13px] font-medium text-foreground">{selectedTask.compliance_type}</p></div>
                <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Due Date</p><p className="text-[13px] font-medium text-foreground">{selectedTask.next_due_date || "—"}</p></div>
                <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Frequency</p><p className="text-[13px] font-medium text-foreground">{selectedTask.frequency}</p></div>
                <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Status</p><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${statusBadge(selectedTask.status)}`}>{selectedTask.status}</span></div>
                {selectedTask.notes && <div className="sm:col-span-2"><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Notes</p><p className="text-[13px] text-foreground">{selectedTask.notes}</p></div>}
                {selectedTask.completed_by && <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Completed By</p><p className="text-[13px] text-foreground">{selectedTask.completed_by}</p></div>}
                {selectedTask.completed_at && <div><p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Completed At</p><p className="text-[13px] text-foreground">{new Date(selectedTask.completed_at).toLocaleDateString()}</p></div>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ComplianceCalendar;
