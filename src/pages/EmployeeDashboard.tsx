import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FileText, Search, Bell, Upload, LogOut, FolderOpen, Clock, CheckCircle2,
  User, ChevronRight, Building2, AlertTriangle, Heart,
  LayoutDashboard, Users, ClipboardCheck, Ticket, Menu, X, ChevronLeft,
  Download, Trash2, AlertCircle, KeyRound, Fingerprint, Receipt, Eye
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import NotificationBell from "@/components/NotificationBell";
import { toast } from "sonner";
import InvoiceViewSheet from "@/components/InvoiceViewSheet";
import type { Client, Business, Compliance, DocumentFolder, DocumentSubfolder, DocumentFile } from "@/lib/supabase-types";

type EmployeePage = "dashboard" | "clients" | "documents" | "compliance" | "tickets" | "credentials" | "dsc" | "invoices";

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const { signOut, profile } = useAuth();
  const { canView, canCreate, canEdit, canDelete, loading: permLoading } = usePermissions();
  const [activePage, setActivePage] = useState<EmployeePage>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [compliance, setCompliance] = useState<Compliance[]>([]);
  const [folders, setFolders] = useState<DocumentFolder[]>([]);
  const [subfolders, setSubfolders] = useState<DocumentSubfolder[]>([]);
  const [files, setFiles] = useState<DocumentFile[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<DocumentFolder | null>(null);
  const [docView, setDocView] = useState<"clients" | "businesses" | "subfolders">("clients");
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadSubfolderId, setUploadSubfolderId] = useState<string | null>(null);
  const [viewInvoice, setViewInvoice] = useState<any | null>(null);

  const navItems = useMemo(() => {
    const items: { icon: typeof LayoutDashboard; label: string; page: EmployeePage }[] = [
      { icon: LayoutDashboard, label: "Dashboard", page: "dashboard" },
      { icon: Users, label: "Clients", page: "clients" },
      { icon: FolderOpen, label: "Documents", page: "documents" },
      { icon: ClipboardCheck, label: "Compliance", page: "compliance" },
      { icon: Ticket, label: "Tickets", page: "tickets" },
    ];
    if (canView("credentials") || canView("credential")) items.push({ icon: KeyRound, label: "Credentials", page: "credentials" });
    if (canView("dsc") || canView("dsc management")) items.push({ icon: Fingerprint, label: "DSC", page: "dsc" });
    if (canView("invoices") || canView("invoice")) items.push({ icon: Receipt, label: "Invoices", page: "invoices" });
    return items;
  }, [canView, permLoading]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, bRes, compRes, fRes, sfRes, dfRes, tRes, invRes, credRes] = await Promise.all([
        (supabase as any).from("clients").select("*").order("client_name"),
        (supabase as any).from("businesses").select("*").order("business_name"),
        (supabase as any).from("compliance").select("*").order("next_due_date", { ascending: true }),
        (supabase as any).from("document_folders").select("*"),
        (supabase as any).from("document_subfolders").select("*"),
        (supabase as any).from("document_files").select("*"),
        (supabase as any).from("tickets").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("invoices").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("credentials").select("*").order("created_at", { ascending: false }),
      ]);
      if (cRes.data) setClients(cRes.data);
      if (bRes.data) setBusinesses(bRes.data);
      if (compRes.data) setCompliance(compRes.data);
      if (fRes.data) setFolders(fRes.data);
      if (sfRes.data) setSubfolders(sfRes.data);
      if (dfRes.data) setFiles(dfRes.data);
      if (tRes.data) setTickets(tRes.data);
      if (invRes.data) setInvoices(invRes.data);
      if (credRes.data) setCredentials(credRes.data);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const activeBusinesses = businesses.filter((b) => !b.deleted_at);
  const overdueCount = compliance.filter((c) => c.status === "Overdue").length;
  const dueSoonCount = compliance.filter((c) => c.status === "Due Soon").length;

  const avgHealth = useMemo(() => {
    if (activeBusinesses.length === 0) return 100;
    const scores = activeBusinesses.map((b) => {
      const req = compliance.filter((c) => c.business_id === b.id && c.is_required);
      if (req.length === 0) return 100;
      return Math.round((req.filter((c) => c.status === "Completed").length / req.length) * 100);
    });
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [activeBusinesses, compliance]);

  const handleLogout = async () => { await signOut(); navigate("/login"); };
  const handleNav = (page: EmployeePage) => { setActivePage(page); setMobileOpen(false); };

  const handleUploadClick = (subfolderId: string) => {
    setUploadSubfolderId(subfolderId);
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadSubfolderId) return;
    setUploading(uploadSubfolderId);
    try {
      const filePath = `${selectedFolder?.business_id}/${uploadSubfolderId}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("documents").upload(filePath, file);
      if (uploadError) throw uploadError;
      const { error: dbError } = await (supabase as any).from("document_files").insert({
        subfolder_id: uploadSubfolderId, file_name: file.name, file_path: filePath,
        file_size: file.size, mime_type: file.type, status: "Uploaded",
      });
      if (dbError) throw dbError;
      toast.success("File uploaded successfully");
      fetchData();
    } catch (err: any) { toast.error("Upload failed: " + err.message); }
    finally {
      setUploading(null); setUploadSubfolderId(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownload = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage.from("documents").download(filePath);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      const a = document.createElement("a"); a.href = url; a.download = fileName; a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) { toast.error("Download failed: " + err.message); }
  };

  const displayName = profile?.full_name || "Employee";
  const initials = displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const sidebarContent = (isMobile: boolean) => (
    <>
      <div className="flex items-center h-16 border-b border-sidebar-border gap-3 px-5">
        <div className="w-9 h-9 rounded-lg bg-sidebar-primary/20 flex items-center justify-center flex-shrink-0">
          <FileText className="w-[18px] h-[18px] text-sidebar-primary" />
        </div>
        <div>
          <span className="text-[15px] font-bold text-sidebar-foreground tracking-tight whitespace-nowrap">AuditBaZe</span>
          <span className="block text-[10px] uppercase tracking-[0.15em] text-sidebar-foreground/40 font-medium">Employee</span>
        </div>
        {isMobile && <button onClick={() => setMobileOpen(false)} className="ml-auto p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/40"><X className="w-5 h-5" /></button>}
      </div>
      <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto scrollbar-none">
        {navItems.map((item) => {
          const isActive = activePage === item.page;
          return (
            <button key={item.page} onClick={() => handleNav(item.page)}
              className={`group w-full flex items-center gap-3 rounded-lg text-[13px] font-medium transition-all duration-200 px-3 py-2.5 relative ${
                isActive ? "bg-sidebar-accent text-sidebar-primary" : "text-sidebar-foreground/50 hover:text-sidebar-foreground/80 hover:bg-sidebar-accent/50"
              }`}>
              <item.icon className="w-[18px] h-[18px] flex-shrink-0 relative z-10" />
              <span className="relative z-10">{item.label}</span>
              {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary relative z-10" />}
            </button>
          );
        })}
      </nav>
      <div className="px-3 py-3 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sidebar-primary/30 to-sidebar-primary/10 flex items-center justify-center ring-2 ring-sidebar-primary/20 flex-shrink-0">
            <span className="text-xs font-bold text-sidebar-primary">{initials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-sidebar-foreground truncate">{displayName}</p>
            <p className="text-[11px] text-sidebar-foreground/40 truncate">Employee</p>
          </div>
          <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/40 hover:text-sidebar-foreground/70 transition-colors flex-shrink-0" title="Logout"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </>
  );

  // ─── Dashboard ───
  const renderDashboard = () => (
    <div className="px-4 md:px-6 lg:px-8 py-6 space-y-6 max-w-[1440px]">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-2">
        <h1 className="text-xl lg:text-2xl font-bold text-foreground mb-1">Welcome back, {displayName}! 👋</h1>
        <p className="text-sm text-muted-foreground">Here's an overview of your assigned clients and pending tasks.</p>
      </motion.div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
        {[
          { label: "Assigned Clients", value: clients.length.toString(), icon: User, color: "bg-accent/10 text-accent" },
          { label: "Businesses", value: activeBusinesses.length.toString(), icon: Building2, color: "bg-primary/10 text-primary" },
          { label: "Due Soon", value: dueSoonCount.toString(), icon: Clock, color: "bg-warning/10 text-warning" },
          { label: "Overdue", value: overdueCount.toString(), icon: AlertTriangle, color: overdueCount > 0 ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success" },
          { label: "Avg Health", value: `${avgHealth}%`, icon: Heart, color: avgHealth >= 80 ? "bg-success/10 text-success" : avgHealth >= 50 ? "bg-warning/10 text-warning" : "bg-destructive/10 text-destructive" },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
            className="bg-card rounded-[10px] p-4 md:p-5 border border-border/60">
            <div className={`inline-flex p-2 rounded-lg ${stat.color} mb-3`}><stat.icon className="w-5 h-5" /></div>
            <div className="text-xl md:text-2xl font-bold text-foreground">{stat.value}</div>
            <div className="text-[11px] md:text-sm text-muted-foreground">{stat.label}</div>
          </motion.div>
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="lg:col-span-2 bg-card rounded-[10px] border border-border/60" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="p-5 border-b border-border/50"><h2 className="text-[15px] font-semibold text-foreground">Assigned Clients</h2></div>
          {loading ? (
            <div className="flex items-center justify-center py-16"><div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /></div>
          ) : (
            <div className="divide-y divide-border/40">
              {clients.map((client) => {
                const clientBiz = activeBusinesses.filter((b) => b.client_id === client.id);
                return (
                  <div key={client.id} onClick={() => { setSelectedClient(client); setActivePage("clients"); }}
                    className="p-4 hover:bg-muted/50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center"><span className="text-sm font-semibold text-primary">{client.client_name.charAt(0)}</span></div>
                      <div className="flex-1 min-w-0"><p className="font-medium text-foreground text-sm">{client.client_name}</p><p className="text-xs text-muted-foreground">{clientBiz.length} businesses</p></div>
                      {client.has_missing_docs && <span className="w-2 h-2 rounded-full bg-destructive" />}
                      <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                    </div>
                  </div>
                );
              })}
              {clients.length === 0 && <div className="text-center py-12"><User className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" /><p className="text-sm text-muted-foreground">No clients assigned to you yet.</p></div>}
            </div>
          )}
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-card rounded-[10px] border border-border/60" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="p-5 border-b border-border/50"><h2 className="text-[15px] font-semibold text-foreground">Compliance Status</h2></div>
          <div className="p-4 space-y-3">
            {compliance.filter((c) => c.status !== "Completed").slice(0, 6).map((c) => {
              const biz = businesses.find((b) => b.id === c.business_id);
              return (
                <div key={c.id} className="p-3 rounded-lg bg-muted/50 border border-border/30">
                  <div className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 ${c.status === "Overdue" ? "bg-destructive" : c.status === "Due Soon" ? "bg-warning" : "bg-accent"}`} />
                    <div className="flex-1"><p className="text-sm font-medium text-foreground">{c.compliance_type}</p><p className="text-xs text-muted-foreground">{biz?.business_name || "—"} · Due: {c.next_due_date || "—"}</p></div>
                  </div>
                </div>
              );
            })}
            {compliance.filter((c) => c.status !== "Completed").length === 0 && (
              <div className="text-center py-6"><CheckCircle2 className="w-8 h-8 text-success/50 mx-auto mb-2" /><p className="text-sm text-muted-foreground">All compliance items up to date!</p></div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );

  // ─── Clients ───
  const renderClients = () => (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
      <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3"><Users className="w-5 h-5 text-accent" />Assigned Clients</h1>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clients.map((client) => {
          const bizCount = activeBusinesses.filter(b => b.client_id === client.id).length;
          return (
            <div key={client.id} className="bg-card rounded-[10px] border border-border/60 p-5 hover:border-accent/30 transition-all cursor-pointer"
              onClick={() => { setSelectedClient(client); setDocView("businesses"); setActivePage("documents"); }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center"><span className="text-sm font-bold text-accent">{client.client_name.charAt(0)}</span></div>
                <div className="flex-1"><p className="text-[14px] font-semibold text-foreground">{client.client_name}</p><p className="text-[11px] text-muted-foreground">{bizCount} businesses · {client.email || "No email"}</p></div>
                <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
              </div>
            </div>
          );
        })}
        {clients.length === 0 && <div className="col-span-full text-center py-16"><User className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" /><p className="text-sm text-muted-foreground">No clients assigned.</p></div>}
      </div>
    </div>
  );

  // ─── Documents ───
  const renderDocuments = () => {
    const hasRedDot = (subfolderId: string) => {
      const sf = subfolders.find((s) => s.id === subfolderId);
      if (!sf?.is_required) return false;
      return files.filter((f) => f.subfolder_id === subfolderId && !f.deleted_at).length === 0;
    };

    if (docView === "subfolders" && selectedFolder) {
      const sfs = subfolders.filter(s => s.folder_id === selectedFolder.id);
      return (
        <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
          <button onClick={() => setDocView("businesses")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4"><ChevronLeft className="w-4 h-4" />Back</button>
          <h1 className="text-xl font-bold text-foreground mb-6">{selectedBusiness?.business_name} — Documents</h1>
          <div className="space-y-3">
            {sfs.map(sf => {
              const sfFiles = files.filter(f => f.subfolder_id === sf.id && !f.deleted_at);
              const red = hasRedDot(sf.id);
              return (
                <div key={sf.id} className="bg-card rounded-[10px] border border-border/60 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-4">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${red ? "bg-destructive/10" : "bg-accent/10"}`}><FolderOpen className={`w-4 h-4 ${red ? "text-destructive" : "text-accent"}`} /></div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-[13px] font-semibold text-foreground">{sf.subfolder_name}</p>
                        {sf.is_required && red && <AlertCircle className="w-3.5 h-3.5 text-destructive" />}
                        {sf.is_required && !red && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
                      </div>
                      <p className="text-[11px] text-muted-foreground">{sfFiles.length} files{sf.is_required ? " · Required" : ""}</p>
                    </div>
                    <Button size="sm" onClick={() => handleUploadClick(sf.id)} disabled={uploading === sf.id}
                      className="h-8 px-3 rounded-lg bg-accent/10 text-accent hover:bg-accent/20 text-xs font-medium" variant="ghost">
                      {uploading === sf.id ? <div className="w-3.5 h-3.5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      Upload
                    </Button>
                  </div>
                  {sfFiles.length > 0 && (
                    <div className="border-t border-border/30">
                      {sfFiles.map(file => (
                        <div key={file.id} className="flex items-center gap-3 px-5 py-2.5 hover:bg-muted/30 transition-colors">
                          <FileText className="w-3.5 h-3.5 text-muted-foreground/50" />
                          <span className="text-[12px] text-foreground flex-1 truncate">{file.file_name}</span>
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${file.status === "Uploaded" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{file.status}</span>
                          <button onClick={() => handleDownload(file.file_path, file.file_name)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"><Download className="w-3 h-3" /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (docView === "businesses" && selectedClient) {
      const clientBiz = activeBusinesses.filter(b => b.client_id === selectedClient.id);
      return (
        <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
          <button onClick={() => { setDocView("clients"); setSelectedClient(null); }} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4"><ChevronLeft className="w-4 h-4" />Back</button>
          <h1 className="text-xl font-bold text-foreground mb-6">{selectedClient.client_name} — Businesses</h1>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {clientBiz.map(biz => {
              const folder = folders.find(f => f.business_id === biz.id);
              return (
                <div key={biz.id} onClick={() => { setSelectedBusiness(biz); if (folder) setSelectedFolder(folder); setDocView("subfolders"); }}
                  className="bg-card rounded-[10px] border border-border/60 p-5 hover:border-accent/30 transition-all cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><Building2 className="w-5 h-5 text-primary" /></div>
                    <div className="flex-1"><p className="text-[14px] font-semibold text-foreground">{biz.business_name}</p><p className="text-[11px] text-muted-foreground">{biz.business_type}</p></div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
        <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3"><FolderOpen className="w-5 h-5 text-accent" />Documents</h1>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {clients.map(client => (
            <div key={client.id} onClick={() => { setSelectedClient(client); setDocView("businesses"); }}
              className="bg-card rounded-[10px] border border-border/60 p-5 hover:border-accent/30 transition-all cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center"><Users className="w-5 h-5 text-accent" /></div>
                <div className="flex-1"><p className="text-[14px] font-semibold text-foreground">{client.client_name}</p><p className="text-[11px] text-muted-foreground">{activeBusinesses.filter(b => b.client_id === client.id).length} businesses</p></div>
                <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ─── Compliance ───
  const renderCompliance = () => (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
      <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3"><ClipboardCheck className="w-5 h-5 text-accent" />Compliance Tracker</h1>
      <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px]">
            <thead><tr className="border-b border-border/50">
              <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Type</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Business</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Due Date</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
            </tr></thead>
            <tbody>
              {compliance.map(c => {
                const biz = businesses.find(b => b.id === c.business_id);
                return (
                  <tr key={c.id} className="border-b border-border/20 hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3 text-[13px] font-medium text-foreground">{c.compliance_type}</td>
                    <td className="px-5 py-3 text-[13px] text-muted-foreground">{biz?.business_name || "—"}</td>
                    <td className="px-5 py-3 text-[13px] text-muted-foreground">{c.next_due_date || "—"}</td>
                    <td className="px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                      c.status === "Completed" ? "bg-success/10 text-success" : c.status === "Overdue" ? "bg-destructive/10 text-destructive" : c.status === "Due Soon" ? "bg-warning/10 text-warning" : "bg-accent/10 text-accent"
                    }`}>{c.status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ─── Tickets ───
  const renderTickets = () => (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
      <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3"><Ticket className="w-5 h-5 text-accent" />Tickets</h1>
      <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
        {tickets.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px]">
              <thead><tr className="border-b border-border/50">
                <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Ticket</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Work</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Date</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Amount</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
              </tr></thead>
              <tbody>
                {tickets.map((t: any) => (
                  <tr key={t.id} className="border-b border-border/20 hover:bg-muted/30">
                    <td className="px-5 py-3 text-[13px] font-semibold text-accent">{t.ticket_number}</td>
                    <td className="px-5 py-3 text-[13px] text-foreground">{t.work_type}</td>
                    <td className="px-5 py-3 text-[13px] text-muted-foreground">{t.work_date}</td>
                    <td className="px-5 py-3 text-[13px] font-medium text-foreground">₹{Number(t.amount).toLocaleString()}</td>
                    <td className="px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${t.status === "Completed" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{t.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center"><Ticket className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No tickets found.</p></div>
        )}
      </div>
    </div>
  );

  // ─── Credentials (read-only for employees) ───
  const renderCredentials = () => (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
      <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3"><KeyRound className="w-5 h-5 text-accent" />Credentials</h1>
      {credentials.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {credentials.map((cred: any) => {
            const biz = businesses.find(b => b.id === cred.business_id);
            return (
              <div key={cred.id} className="bg-card rounded-[10px] border border-border/60 p-4" style={{ boxShadow: "var(--shadow-card)" }}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center"><KeyRound className="w-4 h-4 text-accent" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground truncate">{cred.credential_name}</p>
                    {biz && <p className="text-[11px] text-muted-foreground truncate">{biz.business_name}</p>}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">Username: <span className="font-mono text-foreground">{cred.username}</span></div>
                {cred.website && <div className="text-xs text-muted-foreground mt-1 truncate">Site: <span className="text-accent">{cred.website}</span></div>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-card rounded-[10px] border border-border/60 p-12 text-center"><KeyRound className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No credentials available.</p></div>
      )}
    </div>
  );

  // ─── DSC ───
  const renderDSC = () => {
    const dscItems = compliance.filter(c => {
      const t = c.compliance_type.toLowerCase();
      return t.includes("dsc") || t.includes("certificate") || t.includes("license");
    });
    return (
      <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
        <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3"><Fingerprint className="w-5 h-5 text-accent" />DSC & Certificates</h1>
        {dscItems.length > 0 ? (
          <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px]">
                <thead><tr className="border-b border-border/50">
                  <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Type</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Business</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Expiry</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                </tr></thead>
                <tbody>
                  {dscItems.map(c => {
                    const biz = businesses.find(b => b.id === c.business_id);
                    return (
                      <tr key={c.id} className="border-b border-border/20 hover:bg-muted/30">
                        <td className="px-5 py-3 text-[13px] font-medium text-foreground">{c.compliance_type}</td>
                        <td className="px-5 py-3 text-[13px] text-muted-foreground">{biz?.business_name || "—"}</td>
                        <td className="px-5 py-3 text-[13px] text-muted-foreground">{c.expiry_date || c.next_due_date || "—"}</td>
                        <td className="px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${c.status === "Completed" ? "bg-success/10 text-success" : c.status === "Overdue" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning"}`}>{c.status}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-card rounded-[10px] border border-border/60 p-12 text-center"><Fingerprint className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No DSC records found.</p></div>
        )}
      </div>
    );
  };

  // ─── Invoices ───
  const renderInvoices = () => {
    if (permLoading) return <div className="flex items-center justify-center py-16"><div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /></div>;
    if (!canView("invoices") && !canView("invoice")) return <PermissionDenied />;
    if (viewInvoice) {
      const client = clients.find(c => c.id === viewInvoice.client_id);
      const biz = businesses.find(b => b.client_id === viewInvoice.client_id);
      return <InvoiceViewSheet invoice={viewInvoice} client={client} business={biz} onClose={() => setViewInvoice(null)} />;
    }
    return (
      <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
        <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3"><Receipt className="w-5 h-5 text-accent" />Invoices</h1>
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /></div>
        ) : (
          <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
            {invoices.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px]">
                  <thead><tr className="border-b border-border/50">
                    <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Invoice #</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Client</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Date</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Amount</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr></thead>
                  <tbody>
                    {invoices.map((inv: any) => {
                      const client = clients.find(c => c.id === inv.client_id);
                      return (
                        <tr key={inv.id} className="border-b border-border/20 hover:bg-muted/30">
                          <td className="px-5 py-3 text-[13px] font-semibold text-accent">{inv.invoice_number}</td>
                          <td className="px-5 py-3 text-[13px] text-muted-foreground">{client?.client_name || "—"}</td>
                          <td className="px-5 py-3 text-[13px] text-muted-foreground">{inv.invoice_date}</td>
                          <td className="px-5 py-3 text-[13px] font-medium text-foreground">₹{Number(inv.total_amount).toLocaleString()}</td>
                          <td className="px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${inv.status === "Paid" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{inv.status}</span></td>
                          <td className="px-5 py-3">
                            <Button size="sm" variant="ghost" className="h-7 text-xs gap-1.5" onClick={() => setViewInvoice(inv)}><Eye className="w-3 h-3" />View</Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center"><Receipt className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No invoices found.</p></div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard": return renderDashboard();
      case "clients": return renderClients();
      case "documents": return renderDocuments();
      case "compliance": return renderCompliance();
      case "tickets": return renderTickets();
      case "credentials": return (canView("credentials") || canView("credential")) ? renderCredentials() : <PermissionDenied />;
      case "dsc": return (canView("dsc") || canView("dsc management")) ? renderDSC() : <PermissionDenied />;
      case "invoices": return (canView("invoices") || canView("invoice")) ? renderInvoices() : <PermissionDenied />;
      default: return renderDashboard();
    }
  };

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      <button onClick={() => setMobileOpen(true)} className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-primary text-primary-foreground shadow-lg"><Menu className="w-5 h-5" /></button>
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="md:hidden fixed inset-y-0 left-0 z-50 w-[280px] flex flex-col bg-sidebar">{sidebarContent(true)}</motion.aside>
          </>
        )}
      </AnimatePresence>
      <aside className="hidden md:flex flex-col bg-sidebar h-screen w-64 flex-shrink-0 sticky top-0 select-none overflow-hidden">{sidebarContent(false)}</aside>
      <main className="flex-1 min-w-0 overflow-y-auto">
        <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-xl border-b border-border">
          <div className="flex items-center justify-between px-6 lg:px-8 h-16">
            <div className="ml-12 md:ml-0"><h2 className="text-lg font-semibold text-foreground capitalize">{activePage}</h2></div>
            <div className="flex items-center gap-2"><NotificationBell /></div>
          </div>
        </header>
        <motion.div key={activePage} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>{renderPage()}</motion.div>
      </main>
    </div>
  );
};

const PermissionDenied = () => (
  <div className="text-center py-16">
    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4"><AlertTriangle className="w-6 h-6 text-muted-foreground" /></div>
    <h3 className="text-lg font-semibold text-foreground mb-1">Access Restricted</h3>
    <p className="text-sm text-muted-foreground">You don't have permission to access this module. Contact your administrator.</p>
  </div>
);

export default EmployeeDashboard;
