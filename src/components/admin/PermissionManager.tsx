import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Shield, Check, X, Save, Users, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Profile } from "@/lib/supabase-types";

const MODULES = ["documents", "businesses", "compliance", "tickets", "invoices", "credentials", "dsc", "mail", "requester", "reports"];
const PERMISSIONS = ["can_view", "can_create", "can_edit", "can_delete", "can_share"] as const;
const PERM_LABELS: Record<string, string> = {
  can_view: "View", can_create: "Create", can_edit: "Edit", can_delete: "Delete", can_share: "Share"
};

interface ModulePermission {
  module: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_share: boolean;
}

const PermissionManager = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [permissions, setPermissions] = useState<ModulePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const { data } = await (supabase as any).from("profiles").select("*").in("role", ["employee", "client"]).order("full_name");
    if (data) setUsers(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const fetchPermissions = useCallback(async (userId: string) => {
    const { data } = await (supabase as any).from("user_module_permissions").select("*").eq("user_id", userId);
    const existing = data || [];
    const perms: ModulePermission[] = MODULES.map((mod) => {
      const found = existing.find((e: any) => e.module === mod);
      return found ? { module: mod, can_view: found.can_view, can_create: found.can_create, can_edit: found.can_edit, can_delete: found.can_delete, can_share: found.can_share }
        : { module: mod, can_view: false, can_create: false, can_edit: false, can_delete: false, can_share: false };
    });
    setPermissions(perms);
  }, []);

  const handleSelectUser = (user: Profile) => {
    setSelectedUser(user);
    fetchPermissions(user.user_id);
  };

  const togglePerm = (module: string, perm: typeof PERMISSIONS[number]) => {
    setPermissions((prev) => prev.map((p) => p.module === module ? { ...p, [perm]: !p[perm] } : p));
  };

  const handleSave = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      for (const perm of permissions) {
        await (supabase as any).from("user_module_permissions").upsert({
          user_id: selectedUser.user_id,
          module: perm.module,
          can_view: perm.can_view,
          can_create: perm.can_create,
          can_edit: perm.can_edit,
          can_delete: perm.can_delete,
          can_share: perm.can_share,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,module" });
      }
      toast.success("Permissions saved successfully");
    } catch (err: any) {
      toast.error("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleAllModule = (module: string, value: boolean) => {
    setPermissions((prev) => prev.map((p) =>
      p.module === module ? { ...p, can_view: value, can_create: value, can_edit: value, can_delete: value, can_share: value } : p
    ));
  };

  return (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
          <Shield className="w-6 h-6 text-accent" />
          Dynamic Permissions
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Assign module-level permissions to each user individually.</p>
      </motion.div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        {/* User list */}
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
          className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="p-4 border-b border-border/50">
            <h2 className="text-[14px] font-semibold text-foreground flex items-center gap-2"><Users className="w-4 h-4 text-accent" />Select User</h2>
          </div>
          <div className="max-h-[60vh] overflow-y-auto divide-y divide-border/30">
            {loading ? (
              <div className="flex items-center justify-center py-12"><div className="w-5 h-5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /></div>
            ) : users.map((user) => (
              <button key={user.id} onClick={() => handleSelectUser(user)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${selectedUser?.id === user.id ? "bg-accent/10" : "hover:bg-muted/50"}`}>
                <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-accent">{(user.full_name || "?")[0].toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{user.full_name || "Unnamed"}</p>
                  <p className="text-[11px] text-muted-foreground capitalize">{user.role}</p>
                </div>
              </button>
            ))}
            {!loading && users.length === 0 && <div className="text-center py-8 text-sm text-muted-foreground">No users found</div>}
          </div>
        </motion.div>

        {/* Permissions matrix */}
        <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
          className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
          {selectedUser ? (
            <>
              <div className="p-4 border-b border-border/50 flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-[14px] font-semibold text-foreground">{selectedUser.full_name}</h2>
                  <p className="text-[11px] text-muted-foreground capitalize">{selectedUser.role} · Permissions</p>
                </div>
                <Button onClick={handleSave} disabled={saving} size="sm" className="bg-accent hover:bg-accent/90 text-accent-foreground">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/40">
                      <th className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Module</th>
                      {PERMISSIONS.map((p) => (
                        <th key={p} className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{PERM_LABELS[p]}</th>
                      ))}
                      <th className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">All</th>
                    </tr>
                  </thead>
                  <tbody>
                    {permissions.map((perm) => {
                      const allOn = PERMISSIONS.every((p) => perm[p]);
                      return (
                        <tr key={perm.module} className="border-b border-border/20 last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 text-[13px] font-medium text-foreground capitalize">{perm.module}</td>
                          {PERMISSIONS.map((p) => (
                            <td key={p} className="px-3 py-3 text-center">
                              <button onClick={() => togglePerm(perm.module, p)}
                                className={`w-8 h-8 rounded-lg border-2 inline-flex items-center justify-center transition-all ${
                                  perm[p] ? "bg-accent/10 border-accent/40 text-accent hover:bg-accent/20" : "bg-muted/30 border-border/50 text-muted-foreground/30 hover:border-border"
                                }`}>
                                {perm[p] ? <Check className="w-4 h-4" /> : <X className="w-3.5 h-3.5" />}
                              </button>
                            </td>
                          ))}
                          <td className="px-3 py-3 text-center">
                            <button onClick={() => toggleAllModule(perm.module, !allOn)}
                              className={`w-8 h-8 rounded-lg border-2 inline-flex items-center justify-center transition-all ${
                                allOn ? "bg-success/10 border-success/40 text-success" : "bg-muted/30 border-border/50 text-muted-foreground/30"
                              }`}>
                              {allOn ? <Check className="w-4 h-4" /> : <X className="w-3.5 h-3.5" />}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20">
              <Shield className="w-12 h-12 text-muted-foreground/20 mb-4" />
              <p className="text-sm text-muted-foreground">Select a user to manage permissions</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default PermissionManager;
