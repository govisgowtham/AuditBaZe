import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Users, Search, Plus, ChevronRight, X, Heart } from "lucide-react";
import type { Client, Business, Compliance } from "@/lib/supabase-types";

interface ClientListProps {
  clients: Client[];
  businesses: Business[];
  compliance: Compliance[];
  onSelectClient: (client: Client) => void;
  onAddClient: (data: { client_name: string; email: string; phone: string }) => void;
  loading: boolean;
}

const ClientList = ({ clients, businesses, compliance, onSelectClient, onAddClient, loading }: ClientListProps) => {
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");

  const filtered = clients.filter(
    (c) => c.client_name.toLowerCase().includes(search.toLowerCase()) || (c.email || "").toLowerCase().includes(search.toLowerCase())
  );

  const getBusinessCount = (clientId: string) =>
    businesses.filter((b) => b.client_id === clientId && !b.deleted_at).length;

  const getHealthScore = (clientId: string) => {
    const clientBizIds = businesses.filter((b) => b.client_id === clientId && !b.deleted_at).map((b) => b.id);
    const clientCompliance = compliance.filter((c) => clientBizIds.includes(c.business_id) && c.is_required);
    if (clientCompliance.length === 0) return 100;
    const completed = clientCompliance.filter((c) => c.status === "Completed").length;
    return Math.round((completed / clientCompliance.length) * 100);
  };

  const healthColor = (score: number) =>
    score >= 80 ? "text-success bg-success/10" : score >= 50 ? "text-warning bg-warning/10" : "text-destructive bg-destructive/10";

  const handleSave = () => {
    if (!formName.trim()) return;
    onAddClient({ client_name: formName, email: formEmail, phone: formPhone });
    setShowModal(false);
    setFormName(""); setFormEmail(""); setFormPhone("");
  };

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
            <Users className="w-6 h-6 text-accent" />
            Clients & Businesses
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{clients.length} clients registered</p>
        </div>
        <Button onClick={() => setShowModal(true)} className="h-10 px-5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold text-sm shadow-sm">
          <Plus className="w-4 h-4" />
          Add Client
        </Button>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input placeholder="Search clients..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
        </div>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((client, i) => {
            const bizCount = getBusinessCount(client.id);
            const health = getHealthScore(client.id);
            return (
              <motion.div
                key={client.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.03 }}
                onClick={() => onSelectClient(client)}
                className="bg-card rounded-2xl border border-border/60 p-5 hover:border-accent/30 hover:shadow-md transition-all duration-300 cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-accent">{client.client_name.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-foreground">{client.client_name}</p>
                      <p className="text-[11px] text-muted-foreground">{client.email || "No email"}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-accent transition-colors" />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-medium text-muted-foreground bg-secondary/60 px-2.5 py-1 rounded-full">
                    {bizCount} {bizCount === 1 ? "business" : "businesses"}
                  </span>
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 ${healthColor(health)}`}>
                    <Heart className="w-3 h-3" />
                    {health}%
                  </span>
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ml-auto ${client.status === "Active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                    {client.status}
                  </span>
                </div>
              </motion.div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-16">
              <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No clients found.</p>
            </div>
          )}
        </div>
      )}

      {/* Add Client Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Add New Client</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Client Name *</label>
                <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Enter client name" className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email</label>
                <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="client@email.com" className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phone</label>
                <input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
              <Button variant="outline" onClick={() => setShowModal(false)} className="rounded-xl">Cancel</Button>
              <Button onClick={handleSave} disabled={!formName.trim()} className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold disabled:opacity-40">Add Client</Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ClientList;
