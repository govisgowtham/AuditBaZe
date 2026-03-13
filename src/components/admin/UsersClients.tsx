import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Users, Search, Plus, Trash2, X, Mail, User, Shield, Building2,
  Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Link2, Unlink, Phone,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Client } from "@/lib/supabase-types";

interface UserRecord {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string;
  role: "admin" | "employee" | "client";
  client_id: string | null;
  auth_status: string;
  account_status: string;
  phone: string | null;
  created_at: string;
}

interface Assignment {
  id: string;
  employee_user_id: string;
  client_id: string;
}

const UsersClients = () => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // New user form
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formRole, setFormRole] = useState<"admin" | "employee" | "client">("employee");
  const [formPassword, setFormPassword] = useState("");
  const [formClientId, setFormClientId] = useState<string>("");
  const [formPhone, setFormPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-create-user", {
        body: { action: "list_users" },
      });
      if (error) throw error;
      if (data?.users) setUsers(data.users);
    } catch (err: any) {
      console.error("Failed to fetch users:", err);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchClients = useCallback(async () => {
    const { data } = await (supabase as any).from("clients").select("*").order("client_name");
    if (data) setClients(data);
  }, []);

  const fetchAssignments = useCallback(async () => {
    try {
      const { data } = await supabase.functions.invoke("admin-create-user", {
        body: { action: "get_assignments" },
      });
      if (data?.employeeAssignments) setAssignments(data.employeeAssignments);
    } catch {}
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchClients();
    fetchAssignments();
  }, [fetchUsers, fetchClients, fetchAssignments]);

  const filtered = users.filter((u) => {
    const matchSearch = (u.full_name || "").toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const openAdd = () => {
    setSelectedUser(null);
    setFormName("");
    setFormEmail("");
    setFormRole("employee");
    setFormPassword("");
    setFormClientId("");
    setFormPhone("");
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formEmail.trim() || !formPassword) {
      toast.error("Please fill all required fields");
      return;
    }
    if (formPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setSaving(true);
    try {
      const body: any = {
        action: "create_user",
        email: formEmail,
        password: formPassword,
        full_name: formName,
        role: formRole,
        phone: formPhone || null,
      };
      if (formRole === "client" && formClientId) {
        body.client_id = formClientId;
      }

      const { data, error } = await supabase.functions.invoke("admin-create-user", { body });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`${formRole.charAt(0).toUpperCase() + formRole.slice(1)} account created. Status: Pending Verification.`);
      setShowModal(false);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to create user");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      const { data, error } = await supabase.functions.invoke("admin-create-user", {
        body: { action: "delete_user", user_id: userId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("User deleted");
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete user");
    }
  };

  const handleActivateUser = async (userId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("admin-create-user", {
        body: { action: "activate_user", user_id: userId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("User activated successfully");
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to activate user");
    }
  };

  const handleAssignClient = async (employeeUserId: string, clientId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("admin-create-user", {
        body: { action: "assign_employee_client", employee_user_id: employeeUserId, client_id: clientId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("Client assigned to employee");
      fetchAssignments();
    } catch (err: any) {
      toast.error(err.message || "Failed to assign client");
    }
  };

  const handleUnassignClient = async (employeeUserId: string, clientId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("admin-create-user", {
        body: { action: "unassign_employee_client", employee_user_id: employeeUserId, client_id: clientId },
      });
      if (error) throw error;
      toast.success("Client unassigned");
      fetchAssignments();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const getAssignedClients = (userId: string) => {
    return assignments
      .filter((a) => a.employee_user_id === userId)
      .map((a) => clients.find((c) => c.id === a.client_id))
      .filter(Boolean) as Client[];
  };

  const getUnassignedClients = (userId: string) => {
    const assignedIds = assignments.filter((a) => a.employee_user_id === userId).map((a) => a.client_id);
    return clients.filter((c) => !assignedIds.includes(c.id));
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "Active": return "bg-success/10 text-success";
      case "Pending Verification": return "bg-warning/10 text-warning";
      case "Inactive": return "bg-muted text-muted-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const roleColor = (r: string) => {
    switch (r) {
      case "admin": return "bg-primary/10 text-primary";
      case "employee": return "bg-accent/10 text-accent";
      case "client": return "bg-warning/10 text-warning";
      default: return "";
    }
  };

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Users & Clients</h1>
          <p className="text-sm text-muted-foreground mt-1">{users.length} total users across all roles</p>
        </div>
        <Button onClick={openAdd} className="h-10 px-5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold text-sm shadow-sm">
          <Plus className="w-4 h-4" />
          Add New User
        </Button>
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-secondary/70 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
        </div>
        <div className="flex gap-2">
          {["all", "admin", "employee", "client"].map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                roleFilter === r ? "bg-accent text-accent-foreground shadow-sm" : "bg-secondary/60 text-muted-foreground hover:bg-secondary"
              }`}>
              {r === "all" ? "All" : r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl border border-border/60 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Name</th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Email</th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Role</th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Assignments</th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user, i) => {
                  const assignedClients = getAssignedClients(user.user_id);
                  return (
                    <motion.tr key={user.user_id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                      className="border-b border-border/30 hover:bg-secondary/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-semibold text-accent">{(user.full_name || "U").charAt(0)}</span>
                          </div>
                          <div>
                            <span className="text-[13px] font-medium text-foreground block">{user.full_name || "—"}</span>
                            {user.phone && <span className="text-[11px] text-muted-foreground">{user.phone}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{user.email}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full capitalize ${roleColor(user.role)}`}>{user.role}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${statusColor(user.auth_status)}`}>{user.auth_status}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        {user.role === "employee" && (
                          <div className="flex flex-wrap gap-1">
                            {assignedClients.length > 0 ? (
                              assignedClients.map((c) => (
                                <span key={c.id} className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-accent/10 text-accent">
                                  {c.client_name}
                                  <button onClick={() => handleUnassignClient(user.user_id, c.id)} className="hover:text-destructive">
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-muted-foreground/50">No clients assigned</span>
                            )}
                          </div>
                        )}
                        {user.role === "client" && user.client_id && (
                          <span className="text-[11px] text-muted-foreground">
                            {clients.find((c) => c.id === user.client_id)?.client_name || "—"}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {user.auth_status === "Pending Verification" && (
                            <button onClick={() => handleActivateUser(user.user_id)}
                              className="p-2 rounded-lg hover:bg-success/10 transition-colors text-muted-foreground hover:text-success" title="Activate user">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {user.role === "employee" && (
                            <button onClick={() => { setSelectedUser(user); setShowAssignModal(true); }}
                              className="p-2 rounded-lg hover:bg-accent/10 transition-colors text-muted-foreground hover:text-accent" title="Assign clients">
                              <Link2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button onClick={() => handleDelete(user.user_id)}
                            className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No users found.</p>
          </div>
        )}
      </motion.div>

      {/* Create User Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">Add New User</h2>
                <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-secondary transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Full Name *</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                    <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Enter full name"
                      className="w-full h-10 pl-10 pr-4 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email *</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                    <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="Enter email"
                      className="w-full h-10 pl-10 pr-4 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                    <input type="tel" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="Enter phone number"
                      className="w-full h-10 pl-10 pr-4 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Role *</label>
                    <select value={formRole} onChange={(e) => setFormRole(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
                      <option value="admin">Admin</option>
                      <option value="employee">Employee</option>
                      <option value="client">Client</option>
                    </select>
                  </div>
                  {formRole === "client" && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Link to Client</label>
                      <select value={formClientId} onChange={(e) => setFormClientId(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all">
                        <option value="">Select client...</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>{c.client_name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Temporary Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                    <input type={showPassword ? "text" : "password"} value={formPassword} onChange={(e) => setFormPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full h-10 pl-10 pr-10 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-2 p-3 rounded-xl bg-accent/5 border border-accent/10">
                  <Shield className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Account will be created with <strong className="text-foreground">Pending Verification</strong> status.
                    The user must verify their email via OTP on first login to activate their account.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
                <Button variant="outline" onClick={() => setShowModal(false)} className="rounded-xl">Cancel</Button>
                <Button onClick={handleSave} disabled={saving}
                  className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold shadow-sm">
                  {saving ? "Creating..." : "Create User"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Clients Modal */}
      <AnimatePresence>
        {showAssignModal && selectedUser && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Assign Clients</h2>
                  <p className="text-xs text-muted-foreground">{selectedUser.full_name} ({selectedUser.email})</p>
                </div>
                <button onClick={() => setShowAssignModal(false)} className="p-2 rounded-lg hover:bg-secondary transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              <div className="p-4 max-h-96 overflow-y-auto">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Assigned</p>
                {getAssignedClients(selectedUser.user_id).length > 0 ? (
                  <div className="space-y-2 mb-4">
                    {getAssignedClients(selectedUser.user_id).map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-accent/5 border border-accent/10">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-accent" />
                          <span className="text-sm font-medium text-foreground">{c.client_name}</span>
                        </div>
                        <button onClick={() => handleUnassignClient(selectedUser.user_id, c.id)}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                          <Unlink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground/50 mb-4">No clients assigned yet.</p>
                )}

                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Available</p>
                {getUnassignedClients(selectedUser.user_id).length > 0 ? (
                  <div className="space-y-2">
                    {getUnassignedClients(selectedUser.user_id).map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border/50">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">{c.client_name}</span>
                        </div>
                        <button onClick={() => handleAssignClient(selectedUser.user_id, c.id)}
                          className="p-1.5 rounded-lg hover:bg-accent/10 text-muted-foreground hover:text-accent transition-colors">
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground/50">All clients have been assigned.</p>
                )}
              </div>

              <div className="px-6 py-4 border-t border-border">
                <Button variant="outline" onClick={() => setShowAssignModal(false)} className="w-full rounded-xl">Done</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UsersClients;
