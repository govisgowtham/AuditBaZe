import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Building2, Search, Plus, Edit2, Trash2, X } from "lucide-react";

interface Business {
  id: string;
  name: string;
  gst: string;
  pan: string;
  client: string;
  structure: string;
  status: "Active" | "Inactive";
}

const initialBusinesses: Business[] = [
  { id: "1", name: "Acme Corp Pvt Ltd", gst: "27AABCA1234F1ZN", pan: "AABCA1234F", client: "Acme Corporation", structure: "Private Limited", status: "Active" },
  { id: "2", name: "TechSol Enterprises", gst: "29AADCT5678G1Z5", pan: "AADCT5678G", client: "Tech Solutions Pvt Ltd", structure: "LLP", status: "Active" },
  { id: "3", name: "Global Industries", gst: "07AAACG9012H1Z8", pan: "AAACG9012H", client: "Global Industries", structure: "Public Limited", status: "Inactive" },
  { id: "4", name: "Start Innovations", gst: "06AAFCS3456J1Z2", pan: "AAFCS3456J", client: "Start Innovations", structure: "Sole Proprietorship", status: "Active" },
];

const clients = ["Acme Corporation", "Tech Solutions Pvt Ltd", "Global Industries", "Start Innovations"];
const structureTypes = ["Private Limited", "Public Limited", "LLP", "Sole Proprietorship", "Partnership", "HUF"];

const BusinessManagement = () => {
  const [businesses, setBusinesses] = useState<Business[]>(initialBusinesses);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingBiz, setEditingBiz] = useState<Business | null>(null);

  const [formName, setFormName] = useState("");
  const [formGst, setFormGst] = useState("");
  const [formPan, setFormPan] = useState("");
  const [formClient, setFormClient] = useState(clients[0]);
  const [formStructure, setFormStructure] = useState(structureTypes[0]);
  const [formStatus, setFormStatus] = useState<"Active" | "Inactive">("Active");

  const filtered = businesses.filter(
    (b) => b.name.toLowerCase().includes(search.toLowerCase()) || b.client.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditingBiz(null);
    setFormName(""); setFormGst(""); setFormPan("");
    setFormClient(clients[0]); setFormStructure(structureTypes[0]); setFormStatus("Active");
    setShowModal(true);
  };

  const openEdit = (b: Business) => {
    setEditingBiz(b);
    setFormName(b.name); setFormGst(b.gst); setFormPan(b.pan);
    setFormClient(b.client); setFormStructure(b.structure); setFormStatus(b.status);
    setShowModal(true);
  };

  const handleSave = () => {
    if (editingBiz) {
      setBusinesses((prev) => prev.map((b) => b.id === editingBiz.id ? { ...b, name: formName, gst: formGst, pan: formPan, client: formClient, structure: formStructure, status: formStatus } : b));
    } else {
      setBusinesses((prev) => [{ id: Date.now().toString(), name: formName, gst: formGst, pan: formPan, client: formClient, structure: formStructure, status: formStatus }, ...prev]);
    }
    setShowModal(false);
  };

  const handleDelete = (id: string) => setBusinesses((prev) => prev.filter((b) => b.id !== id));

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
            <Building2 className="w-6 h-6 text-accent" />
            Business Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{businesses.length} registered businesses</p>
        </div>
        <Button onClick={openAdd} className="h-10 px-5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold text-sm shadow-sm">
          <Plus className="w-4 h-4" />
          Add Business
        </Button>
      </motion.div>

      {/* Search */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input
            placeholder="Search businesses or clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all"
          />
        </div>
      </motion.div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl border border-border/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/50">
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Business Name</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">GSTIN</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">PAN</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Client</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                <th className="text-right px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((biz, i) => (
                <motion.tr key={biz.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="border-b border-border/30 hover:bg-secondary/40 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-[13px] font-medium text-foreground">{biz.name}</p>
                        <p className="text-[11px] text-muted-foreground">{biz.structure}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-muted-foreground font-mono">{biz.gst}</td>
                  <td className="px-5 py-3.5 text-[13px] text-muted-foreground font-mono">{biz.pan}</td>
                  <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{biz.client}</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${biz.status === "Active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                      {biz.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => openEdit(biz)} className="p-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(biz.id)} className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No businesses found.</p>
          </div>
        )}
      </motion.div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="w-full max-w-lg bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">{editingBiz ? "Edit Business" : "Add New Business"}</h2>
                <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-secondary transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Select Client</label>
                  <select value={formClient} onChange={(e) => setFormClient(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
                    {clients.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Business Name</label>
                  <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Enter business name" className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Structure Type</label>
                  <select value={formStructure} onChange={(e) => setFormStructure(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
                    {structureTypes.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">PAN</label>
                    <input value={formPan} onChange={(e) => setFormPan(e.target.value.toUpperCase())} placeholder="AABCA1234F" maxLength={10} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">GSTIN</label>
                    <input value={formGst} onChange={(e) => setFormGst(e.target.value.toUpperCase())} placeholder="27AABCA1234F1ZN" maxLength={15} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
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
                <Button variant="outline" onClick={() => setShowModal(false)} className="rounded-xl border-border text-muted-foreground">Cancel</Button>
                <Button onClick={handleSave} disabled={!formName || !formPan} className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold shadow-sm disabled:opacity-40">
                  {editingBiz ? "Save Changes" : "Add Business"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BusinessManagement;
