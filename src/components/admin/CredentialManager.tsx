import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { KeyRound, Plus, Eye, EyeOff, Copy, Edit2, Trash2, Globe, User, Lock, Search, Building2, Shield, Clock, AlertCircle, X, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import type { Client, Business } from "@/lib/supabase-types";

interface Credential {
  id: string;
  client_id: string;
  business_id: string | null;
  credential_name: string;
  website: string | null;
  username: string;
  encrypted_password: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface CredentialManagerProps {
  clients: Client[];
  businesses: Business[];
}

const CredentialManager = ({ clients, businesses }: CredentialManagerProps) => {
  const { user } = useAuth();
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());

  // Form state
  const [form, setForm] = useState({
    client_id: "",
    business_id: "",
    credential_name: "",
    website: "",
    username: "",
    password: "",
    notes: "",
  });

  const fetchCredentials = async () => {
    setLoading(true);
    const { data } = await (supabase as any).from("credentials").select("*").order("created_at", { ascending: false });
    if (data) setCredentials(data);
    setLoading(false);
  };

  useState(() => { fetchCredentials(); });

  const filtered = useMemo(() => {
    if (!search) return credentials;
    const q = search.toLowerCase();
    return credentials.filter(c =>
      c.credential_name.toLowerCase().includes(q) ||
      c.username.toLowerCase().includes(q) ||
      (c.website || "").toLowerCase().includes(q) ||
      clients.find(cl => cl.id === c.client_id)?.client_name.toLowerCase().includes(q)
    );
  }, [credentials, search, clients]);

  const togglePassword = async (id: string) => {
    const next = new Set(visiblePasswords);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
      // Log access
      if (user) {
        await (supabase as any).from("credential_access_logs").insert({
          credential_id: id,
          user_id: user.id,
          action: "viewed_password",
        });
        await (supabase as any).from("activity_logs").insert({
          action: "Credential Viewed",
          detail: `Password viewed for credential ${credentials.find(c => c.id === id)?.credential_name}`,
          entity_type: "credential",
          entity_id: id,
        });
      }
    }
    setVisiblePasswords(next);
  };

  const copyToClipboard = async (text: string, label: string, credId: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
    if (user) {
      await (supabase as any).from("credential_access_logs").insert({
        credential_id: credId,
        user_id: user.id,
        action: `copied_${label.toLowerCase()}`,
      });
    }
  };

  const resetForm = () => {
    setForm({ client_id: "", business_id: "", credential_name: "", website: "", username: "", password: "", notes: "" });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!form.client_id || !form.credential_name || !form.username || !form.password) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const payload = {
        client_id: form.client_id,
        business_id: form.business_id || null,
        credential_name: form.credential_name,
        website: form.website || null,
        username: form.username,
        encrypted_password: btoa(form.password), // Base64 encode (in production use proper encryption)
        notes: form.notes || null,
        created_by: user?.id || null,
      };

      if (editingId) {
        const { error } = await (supabase as any).from("credentials").update(payload).eq("id", editingId);
        if (error) throw error;
        toast.success("Credential updated");
        await (supabase as any).from("activity_logs").insert({
          action: "Credential Updated",
          detail: form.credential_name,
          entity_type: "credential",
          entity_id: editingId,
        });
      } else {
        const { error } = await (supabase as any).from("credentials").insert(payload);
        if (error) throw error;
        toast.success("Credential saved");
        await (supabase as any).from("activity_logs").insert({
          action: "Credential Created",
          detail: form.credential_name,
          entity_type: "credential",
        });
      }

      resetForm();
      fetchCredentials();
    } catch (err: any) {
      toast.error("Failed: " + err.message);
    }
  };

  const handleEdit = (cred: Credential) => {
    setForm({
      client_id: cred.client_id,
      business_id: cred.business_id || "",
      credential_name: cred.credential_name,
      website: cred.website || "",
      username: cred.username,
      password: atob(cred.encrypted_password),
      notes: cred.notes || "",
    });
    setEditingId(cred.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this credential permanently?")) return;
    try {
      const { error } = await (supabase as any).from("credentials").delete().eq("id", id);
      if (error) throw error;
      toast.success("Credential deleted");
      await (supabase as any).from("activity_logs").insert({
        action: "Credential Deleted",
        detail: credentials.find(c => c.id === id)?.credential_name || "",
        entity_type: "credential",
        entity_id: id,
      });
      fetchCredentials();
    } catch (err: any) {
      toast.error("Failed: " + err.message);
    }
  };

  const getClientName = (id: string) => clients.find(c => c.id === id)?.client_name || "Unknown";
  const getBusinessName = (id: string | null) => id ? businesses.find(b => b.id === id)?.business_name || "" : "";

  const clientBusinesses = form.client_id
    ? businesses.filter(b => b.client_id === form.client_id && !b.deleted_at)
    : [];

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
              <KeyRound className="w-6 h-6 text-accent" />
              Credential Manager
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Securely store and manage client login credentials</p>
          </div>
          <Button onClick={() => { resetForm(); setShowForm(true); }} className="gap-2">
            <Plus className="w-4 h-4" /> Add Credential
          </Button>
        </div>

        {/* Security Notice */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-warning/6 border border-warning/15 mb-6">
          <Shield className="w-4 h-4 text-warning flex-shrink-0" />
          <p className="text-xs text-warning">All credential access is logged. Passwords are encoded at rest. Handle with care.</p>
        </div>

        {/* Search */}
        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search credentials..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>

        {/* Form Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="bg-card rounded-2xl border border-border/60 p-6 mb-6" style={{ boxShadow: "var(--shadow-lg)" }}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-semibold text-foreground">{editingId ? "Edit Credential" : "Add New Credential"}</h2>
                <button onClick={resetForm} className="p-1.5 rounded-lg hover:bg-muted"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Client *</label>
                  <select value={form.client_id} onChange={e => setForm({ ...form, client_id: e.target.value, business_id: "" })}
                    className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm">
                    <option value="">Select client</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.client_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Business</label>
                  <select value={form.business_id} onChange={e => setForm({ ...form, business_id: e.target.value })}
                    className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm" disabled={!form.client_id}>
                    <option value="">Select business</option>
                    {clientBusinesses.map(b => <option key={b.id} value={b.id}>{b.business_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Credential Name *</label>
                  <Input placeholder="e.g. GST Portal Login" value={form.credential_name} onChange={e => setForm({ ...form, credential_name: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Website / Portal</label>
                  <Input placeholder="https://gst.gov.in" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Username *</label>
                  <Input placeholder="Username or email" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Password *</label>
                  <Input type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Notes</label>
                  <textarea placeholder="Additional notes..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[60px] resize-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <Button variant="outline" onClick={resetForm}>Cancel</Button>
                <Button onClick={handleSave} className="gap-2"><Save className="w-4 h-4" />{editingId ? "Update" : "Save"}</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Credentials List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <KeyRound className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">No credentials stored yet</p>
            <p className="text-sm text-muted-foreground/60 mt-1">Click "Add Credential" to store your first login credential.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((cred) => {
              const isVisible = visiblePasswords.has(cred.id);
              return (
                <motion.div key={cred.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-card rounded-2xl border border-border/60 p-5 hover:border-accent/20 transition-all" style={{ boxShadow: "var(--shadow-card)" }}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                        <KeyRound className="w-5 h-5 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{cred.credential_name}</p>
                        <p className="text-[11px] text-muted-foreground">{getClientName(cred.client_id)}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => handleEdit(cred)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground" title="Edit">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(cred.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {cred.business_id && (
                    <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
                      <Building2 className="w-3 h-3" /> {getBusinessName(cred.business_id)}
                    </div>
                  )}

                  {cred.website && (
                    <div className="flex items-center gap-2 mb-2">
                      <Globe className="w-3.5 h-3.5 text-muted-foreground/50" />
                      <a href={cred.website} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline truncate">{cred.website}</a>
                    </div>
                  )}

                  <div className="space-y-2 mt-3 pt-3 border-t border-border/40">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-muted-foreground/50" />
                        <span className="text-xs text-foreground font-mono">{cred.username}</span>
                      </div>
                      <button onClick={() => copyToClipboard(cred.username, "Username", cred.id)}
                        className="p-1 rounded hover:bg-muted"><Copy className="w-3 h-3 text-muted-foreground" /></button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-muted-foreground/50" />
                        <span className="text-xs text-foreground font-mono">
                          {isVisible ? atob(cred.encrypted_password) : "••••••••"}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => togglePassword(cred.id)}
                          className="p-1 rounded hover:bg-muted">
                          {isVisible ? <EyeOff className="w-3 h-3 text-muted-foreground" /> : <Eye className="w-3 h-3 text-muted-foreground" />}
                        </button>
                        <button onClick={() => copyToClipboard(atob(cred.encrypted_password), "Password", cred.id)}
                          className="p-1 rounded hover:bg-muted"><Copy className="w-3 h-3 text-muted-foreground" /></button>
                      </div>
                    </div>
                  </div>

                  {cred.notes && (
                    <p className="text-[11px] text-muted-foreground mt-3 pt-2 border-t border-border/30 leading-relaxed">{cred.notes}</p>
                  )}

                  <div className="flex items-center gap-1.5 mt-3 text-[10px] text-muted-foreground/50">
                    <Clock className="w-3 h-3" />
                    Updated {new Date(cred.updated_at).toLocaleDateString()}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default CredentialManager;
