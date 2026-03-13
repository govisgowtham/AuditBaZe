import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { FileText, Clock, CheckCircle2, AlertCircle, Bell, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Client, Business } from "@/lib/supabase-types";

interface DocumentRequest {
  id: string;
  client_id: string;
  business_id: string | null;
  document_name: string;
  document_type: string | null;
  status: string;
  created_at: string;
  fulfilled_at: string | null;
  reminder_count: number;
  last_reminder_at: string | null;
  notes: string | null;
  message: string | null;
}

interface DocumentRequestTrackerProps {
  clients: Client[];
  businesses: Business[];
}

const STATUS_CONFIG: Record<string, { color: string; icon: typeof Clock }> = {
  Pending: { color: "bg-warning/10 text-warning", icon: Clock },
  "Reminder Sent": { color: "bg-primary/10 text-primary", icon: Bell },
  Uploaded: { color: "bg-success/10 text-success", icon: CheckCircle2 },
  Completed: { color: "bg-success/10 text-success", icon: CheckCircle2 },
};

const DocumentRequestTracker = ({ clients, businesses }: DocumentRequestTrackerProps) => {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    const { data } = await (supabase as any)
      .from("document_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (data) setRequests(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("doc-requests-tracker")
      .on("postgres_changes", { event: "*", schema: "public", table: "document_requests" }, () => {
        fetchRequests();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchRequests]);

  return (
    <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <FileText className="w-4 h-4 text-accent" />
          Document Requests
        </h3>
        <Button variant="ghost" size="sm" onClick={fetchRequests} className="h-7 px-2">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-border/40">
              <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Document</th>
              <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Client</th>
              <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Business</th>
              <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Requested</th>
              <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Reminders</th>
              <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => {
              const client = clients.find((c) => c.id === req.client_id);
              const biz = businesses.find((b) => b.id === req.business_id);
              const cfg = STATUS_CONFIG[req.status] || STATUS_CONFIG.Pending;
              const StatusIcon = cfg.icon;
              return (
                <tr key={req.id} className="border-b border-border/20 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <p className="text-[13px] font-medium text-foreground">{req.document_name}</p>
                    {req.document_type && <p className="text-[11px] text-muted-foreground">{req.document_type}</p>}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-muted-foreground">{client?.client_name || "—"}</td>
                  <td className="px-4 py-3 text-[13px] text-muted-foreground">{biz?.business_name || "—"}</td>
                  <td className="px-4 py-3 text-[12px] text-muted-foreground">{new Date(req.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-[12px] text-muted-foreground">{req.reminder_count}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
                      <StatusIcon className="w-3 h-3" />
                      {req.status}
                    </span>
                  </td>
                </tr>
              );
            })}
            {requests.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="text-center py-12">
                  <AlertCircle className="w-8 h-8 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No document requests yet.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DocumentRequestTracker;
