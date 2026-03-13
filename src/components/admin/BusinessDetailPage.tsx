import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Building2, Heart, Edit2, Trash2, X, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import type { Business, Compliance } from "@/lib/supabase-types";

interface BusinessDetailPageProps {
  business: Business;
  compliance: Compliance[];
  onBack: () => void;
  onEdit: (id: string, data: Partial<Business>) => void;
  onSoftDelete: (id: string) => void;
}

const structureTypes = ["Private Limited", "Public Limited", "LLP", "Sole Proprietorship", "Partnership", "HUF"];

const BusinessDetailPage = ({ business, compliance, onBack, onEdit, onSoftDelete }: BusinessDetailPageProps) => {
  const [editing, setEditing] = useState(false);
  const [formName, setFormName] = useState(business.business_name);
  const [formType, setFormType] = useState(business.business_type || "");
  const [formGst, setFormGst] = useState(business.gst_number || "");
  const [formPan, setFormPan] = useState(business.pan_number || "");
  const [formPhone, setFormPhone] = useState(business.phone || "");
  const [formEmail, setFormEmail] = useState(business.email || "");
  const [formStatus, setFormStatus] = useState(business.status);

  const bizCompliance = compliance.filter((c) => c.business_id === business.id);
  const requiredCompliance = bizCompliance.filter((c) => c.is_required);
  const completedCount = requiredCompliance.filter((c) => c.status === "Completed").length;
  const healthScore = requiredCompliance.length > 0 ? Math.round((completedCount / requiredCompliance.length) * 100) : 100;

  const healthColor = healthScore >= 80 ? "text-success" : healthScore >= 50 ? "text-warning" : "text-destructive";

  const statusIcon = (status: string) => {
    switch (status) {
      case "Completed": return <CheckCircle2 className="w-3.5 h-3.5 text-success" />;
      case "Overdue": return <AlertTriangle className="w-3.5 h-3.5 text-destructive" />;
      case "Due Soon": return <Clock className="w-3.5 h-3.5 text-warning" />;
      default: return <Clock className="w-3.5 h-3.5 text-muted-foreground" />;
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

  const handleSave = () => {
    onEdit(business.id, {
      business_name: formName,
      business_type: formType,
      gst_number: formGst,
      pan_number: formPan,
      phone: formPhone,
      email: formEmail,
      status: formStatus,
    });
    setEditing(false);
  };

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Businesses
        </button>

        {/* Header */}
        <div className="bg-card rounded-2xl border border-border/60 p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Building2 className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground tracking-tight">{business.business_name}</h1>
                <p className="text-sm text-muted-foreground mt-0.5">{business.business_type}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${business.status === "Active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{business.status}</span>
                  <span className={`text-sm font-bold flex items-center gap-1.5 ${healthColor}`}>
                    <Heart className="w-4 h-4" />
                    {healthScore}% Health
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(true)} className="rounded-xl text-sm">
                <Edit2 className="w-3.5 h-3.5" />
                Edit
              </Button>
              <Button variant="outline" onClick={() => onSoftDelete(business.id)} className="rounded-xl text-sm text-destructive hover:text-destructive border-destructive/20 hover:bg-destructive/5">
                <Trash2 className="w-3.5 h-3.5" />
                Archive
              </Button>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-border/50">
            {[
              { label: "PAN", value: business.pan_number },
              { label: "GSTIN", value: business.gst_number },
              { label: "Phone", value: business.phone },
              { label: "Email", value: business.email },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1">{item.label}</p>
                <p className="text-[13px] font-medium text-foreground font-mono">{item.value || "—"}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Compliance Status */}
        <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
          <div className="px-5 py-4 border-b border-border/50">
            <h2 className="text-[15px] font-semibold text-foreground">Compliance Status</h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">{bizCompliance.length} compliance items tracked</p>
          </div>
          <div>
            {bizCompliance.map((c) => (
              <div key={c.id} className="flex items-center gap-4 px-5 py-3.5 border-b border-border/30 last:border-0 hover:bg-secondary/30 transition-colors">
                {statusIcon(c.status)}
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-foreground">{c.compliance_type}</p>
                  <p className="text-[11px] text-muted-foreground">{c.frequency} · Due: {c.next_due_date || "N/A"}</p>
                </div>
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${statusBadge(c.status)}`}>
                  {c.status}
                </span>
              </div>
            ))}
            {bizCompliance.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">No compliance items found.</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-lg bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Edit Business</h2>
              <button onClick={() => setEditing(false)} className="p-2 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Business Name</label>
                <input value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Structure Type</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
                  {structureTypes.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">PAN</label>
                  <input value={formPan} onChange={(e) => setFormPan(e.target.value.toUpperCase())} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">GSTIN</label>
                  <input value={formGst} onChange={(e) => setFormGst(e.target.value.toUpperCase())} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phone</label>
                  <input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email</label>
                  <input value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</label>
                <div className="flex gap-3">
                  {(["Active", "Inactive"] as const).map((s) => (
                    <button key={s} onClick={() => setFormStatus(s)} className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all border ${formStatus === s ? (s === "Active" ? "bg-success/10 border-success/30 text-success" : "bg-muted border-border text-muted-foreground") : "bg-secondary/30 border-border/50 text-muted-foreground hover:bg-secondary/60"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
              <Button variant="outline" onClick={() => setEditing(false)} className="rounded-xl">Cancel</Button>
              <Button onClick={handleSave} className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold">Save Changes</Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default BusinessDetailPage;
