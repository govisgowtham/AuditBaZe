import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Building2, Plus, Heart, X, AlertTriangle } from "lucide-react";
import type { Client, Business, Compliance } from "@/lib/supabase-types";

interface ClientBusinessViewProps {
  client: Client;
  businesses: Business[];
  compliance: Compliance[];
  onBack: () => void;
  onSelectBusiness: (business: Business) => void;
  onAddBusiness: (data: {
    client_id: string;
    business_name: string;
    business_type: string;
    gst_number: string;
    pan_number: string;
    phone: string;
    email: string;
  }) => void;
}

const structureTypes = ["Private Limited", "Public Limited", "LLP", "Sole Proprietorship", "Partnership", "HUF"];

const ClientBusinessView = ({ client, businesses, compliance, onBack, onSelectBusiness, onAddBusiness }: ClientBusinessViewProps) => {
  const [showModal, setShowModal] = useState(false);
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState(structureTypes[0]);
  const [formGst, setFormGst] = useState("");
  const [formPan, setFormPan] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");

  const clientBusinesses = businesses.filter((b) => b.client_id === client.id && !b.deleted_at);

  const getHealthScore = (businessId: string) => {
    const bizCompliance = compliance.filter((c) => c.business_id === businessId && c.is_required);
    if (bizCompliance.length === 0) return 100;
    const completed = bizCompliance.filter((c) => c.status === "Completed").length;
    return Math.round((completed / bizCompliance.length) * 100);
  };

  const hasOverdue = (businessId: string) =>
    compliance.some((c) => c.business_id === businessId && c.status === "Overdue");

  const healthColor = (score: number) =>
    score >= 80 ? "text-success bg-success/10" : score >= 50 ? "text-warning bg-warning/10" : "text-destructive bg-destructive/10";

  const handleSave = () => {
    if (!formName.trim() || !formPan.trim()) return;
    onAddBusiness({
      client_id: client.id,
      business_name: formName,
      business_type: formType,
      gst_number: formGst,
      pan_number: formPan,
      phone: formPhone,
      email: formEmail,
    });
    setShowModal(false);
    setFormName(""); setFormGst(""); setFormPan(""); setFormPhone(""); setFormEmail("");
  };

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Clients
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">{client.client_name}</h1>
            <p className="text-sm text-muted-foreground mt-1">{clientBusinesses.length} businesses registered</p>
          </div>
          <Button onClick={() => setShowModal(true)} className="h-10 px-5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold text-sm shadow-sm">
            <Plus className="w-4 h-4" />
            Add Business
          </Button>
        </div>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clientBusinesses.map((biz, i) => {
          const health = getHealthScore(biz.id);
          const overdue = hasOverdue(biz.id);
          return (
            <motion.div
              key={biz.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.03 }}
              onClick={() => onSelectBusiness(biz)}
              className="bg-card rounded-2xl border border-border/60 p-5 hover:border-accent/30 hover:shadow-md transition-all duration-300 cursor-pointer group relative"
            >
              {overdue && (
                <div className="absolute top-3 right-3">
                  <AlertTriangle className="w-4 h-4 text-destructive animate-pulse" />
                </div>
              )}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-foreground">{biz.business_name}</p>
                  <p className="text-[11px] text-muted-foreground">{biz.business_type}</p>
                </div>
              </div>
              <div className="space-y-2 mb-3">
                {biz.gst_number && (
                  <p className="text-[11px] text-muted-foreground">
                    <span className="font-medium">GST:</span> <span className="font-mono">{biz.gst_number}</span>
                  </p>
                )}
                {biz.pan_number && (
                  <p className="text-[11px] text-muted-foreground">
                    <span className="font-medium">PAN:</span> <span className="font-mono">{biz.pan_number}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${biz.status === "Active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                  {biz.status}
                </span>
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 ${healthColor(health)}`}>
                  <Heart className="w-3 h-3" />
                  {health}%
                </span>
              </div>
            </motion.div>
          );
        })}
        {clientBusinesses.length === 0 && (
          <div className="col-span-full text-center py-16">
            <Building2 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No businesses under this client yet.</p>
          </div>
        )}
      </div>

      {/* Add Business Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-lg bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">Add New Business</h2>
                <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Business Name *</label>
                  <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Enter business name" className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Structure Type</label>
                  <select value={formType} onChange={(e) => setFormType(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
                    {structureTypes.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">PAN *</label>
                    <input value={formPan} onChange={(e) => setFormPan(e.target.value.toUpperCase())} placeholder="AABCA1234F" maxLength={10} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">GSTIN</label>
                    <input value={formGst} onChange={(e) => setFormGst(e.target.value.toUpperCase())} placeholder="27AABCA1234F1ZN" maxLength={15} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phone</label>
                    <input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email</label>
                    <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="biz@email.com" className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
                <Button variant="outline" onClick={() => setShowModal(false)} className="rounded-xl">Cancel</Button>
                <Button onClick={handleSave} disabled={!formName.trim() || !formPan.trim()} className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold disabled:opacity-40">Add Business</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ClientBusinessView;
