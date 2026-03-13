import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  FileText, Search, Bell, Download, LogOut, FolderOpen, Calendar,
  User, FileSpreadsheet, Eye, AlertTriangle, CheckCircle2,
  Building2, Heart, Clock, LayoutDashboard, Ticket, Receipt, Menu, X,
  ChevronRight, FileWarning, Plus, Upload, Trash2, Share2,
  KeyRound, Fingerprint, Lock, EyeOff, Copy, Globe
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import NotificationBell from "@/components/NotificationBell";
import DocumentShareDialog from "@/components/admin/DocumentShareDialog";
import { toast } from "sonner";
import InvoiceViewSheet from "@/components/InvoiceViewSheet";
import type { Business, Compliance, DocumentFolder, DocumentSubfolder, DocumentFile } from "@/lib/supabase-types";

type ClientPage = "dashboard" | "documents" | "businesses" | "compliance" | "tickets" | "invoices" | "credentials" | "dsc";

const ClientDashboard = () => {
  const navigate = useNavigate();
  const { signOut, profile, user } = useAuth();
  const { canView, canCreate, canEdit, canDelete, canShare, loading: permLoading } = usePermissions();
  const [activePage, setActivePage] = useState<ClientPage>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [compliance, setCompliance] = useState<Compliance[]>([]);
  const [folders, setFolders] = useState<DocumentFolder[]>([]);
  const [subfolders, setSubfolders] = useState<DocumentSubfolder[]>([]);
  const [files, setFiles] = useState<DocumentFile[]>([]);
  const [sharedFiles, setSharedFiles] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<string>("all");
  const [shareFile, setShareFile] = useState<{ id: string; name: string } | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadSubfolderId, setUploadSubfolderId] = useState<string | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  const [viewInvoice, setViewInvoice] = useState<any | null>(null);

  const navItems = useMemo(() => {
    const items: { icon: typeof LayoutDashboard; label: string; page: ClientPage }[] = [
      { icon: LayoutDashboard, label: "Dashboard", page: "dashboard" },
      { icon: Building2, label: "Businesses", page: "businesses" },
    ];
    if (canView("documents")) items.push({ icon: FolderOpen, label: "Documents", page: "documents" });
    if (canView("compliance")) items.push({ icon: Calendar, label: "Compliance", page: "compliance" });
    if (canView("tickets")) items.push({ icon: Ticket, label: "Tickets", page: "tickets" });
    if (canView("invoices") || canView("invoice")) items.push({ icon: Receipt, label: "Invoices", page: "invoices" });
    if (canView("credentials") || canView("credential")) items.push({ icon: KeyRound, label: "Credentials", page: "credentials" });
    if (canView("dsc") || canView("dsc management")) items.push({ icon: Fingerprint, label: "DSC", page: "dsc" });
    return items;
  }, [canView, permLoading]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [bRes, compRes, fRes, sfRes, dfRes, tRes, invRes, credRes] = await Promise.all([
        (supabase as any).from("businesses").select("*").order("business_name"),
        (supabase as any).from("compliance").select("*").order("next_due_date", { ascending: true }),
        (supabase as any).from("document_folders").select("*"),
        (supabase as any).from("document_subfolders").select("*"),
        (supabase as any).from("document_files").select("*").is("deleted_at", null),
        (supabase as any).from("tickets").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("invoices").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("credentials").select("*").order("created_at", { ascending: false }),
      ]);
      if (bRes.data) setBusinesses(bRes.data);
      if (compRes.data) setCompliance(compRes.data);
      if (fRes.data) setFolders(fRes.data);
      if (sfRes.data) setSubfolders(sfRes.data);
      if (dfRes.data) setFiles(dfRes.data);
      if (tRes.data) setTickets(tRes.data);
      if (invRes.data) setInvoices(invRes.data);
      if (credRes.data) setCredentials(credRes.data);

      const { data: shares } = await (supabase as any)
        .from("document_shares").select("*, document_files(*)").eq("shared_with", user.id);
      if (shares) setSharedFiles(shares.filter((s: any) => s.document_files).map((s: any) => s.document_files));
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const activeBusinesses = businesses.filter((b) => !b.deleted_at);
  const avgHealth = useMemo(() => {
    if (activeBusinesses.length === 0) return 100;
    const scores = activeBusinesses.map((b) => {
      const req = compliance.filter((c) => c.business_id === b.id && c.is_required);
      if (req.length === 0) return 100;
      return Math.round((req.filter((c) => c.status === "Completed").length / req.length) * 100);
    });
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [activeBusinesses, compliance]);

  const overdueCount = compliance.filter((c) => c.status === "Overdue").length;

  const allDocuments = useMemo(() => {
    const businessDocs = files.filter((f) => !f.deleted_at);
    const combined = [...businessDocs];
    sharedFiles.forEach((sf: any) => { if (!combined.find((d) => d.id === sf.id)) combined.push(sf); });
    return combined;
  }, [files, sharedFiles]);

  const filteredDocuments = useMemo(() => {
    let docs = allDocuments;
    if (searchQuery) docs = docs.filter((f) => f.file_name.toLowerCase().includes(searchQuery.toLowerCase()));
    if (selectedBusiness !== "all") {
      const businessFolderIds = folders.filter((f) => f.business_id === selectedBusiness).map((f) => f.id);
      const businessSubfolderIds = subfolders.filter((sf) => businessFolderIds.includes(sf.folder_id)).map((sf) => sf.id);
      docs = docs.filter((d) => businessSubfolderIds.includes(d.subfolder_id));
    }
    return docs;
  }, [allDocuments, searchQuery, selectedBusiness, folders, subfolders]);

  const missingDocsCount = useMemo(() => {
    let count = 0;
    activeBusinesses.forEach((biz) => {
      const bizFolders = folders.filter((f) => f.business_id === biz.id);
      bizFolders.forEach((folder) => {
        subfolders.filter((sf) => sf.folder_id === folder.id && sf.is_required).forEach((sf) => {
          if (!files.some((f) => f.subfolder_id === sf.id && !f.deleted_at)) count++;
        });
      });
    });
    return count;
  }, [activeBusinesses, folders, subfolders, files]);

  const upcomingDeadlines = useMemo(() => {
    const today = new Date();
    const in14 = new Date(today); in14.setDate(in14.getDate() + 14);
    return compliance.filter((c) => {
      if (!c.next_due_date || c.status === "Completed") return false;
      const d = new Date(c.next_due_date);
      return d >= today && d <= in14;
    }).sort((a, b) => new Date(a.next_due_date!).getTime() - new Date(b.next_due_date!).getTime()).slice(0, 5);
  }, [compliance]);

  const recentUploads = useMemo(() => {
    return [...allDocuments].sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime()).slice(0, 5);
  }, [allDocuments]);

  const handleLogout = async () => { await signOut(); navigate("/login"); };
  const handleNav = (page: ClientPage) => { setActivePage(page); setMobileOpen(false); };
  const displayName = profile?.full_name || "Client";
  const initials = displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const handleDownload = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage.from("documents").download(filePath);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      const a = document.createElement("a"); a.href = url; a.download = fileName; a.click();
      URL.revokeObjectURL(url);
    } catch {}
  };

  const handleUploadClick = (subfolderId: string) => {
    setUploadSubfolderId(subfolderId);
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadSubfolderId) return;
    setUploading(uploadSubfolderId);
    try {
      const sf = subfolders.find((s) => s.id === uploadSubfolderId);
      const folder = sf ? folders.find((f) => f.id === sf.folder_id) : null;
      const filePath = `${folder?.business_id}/${uploadSubfolderId}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("documents").upload(filePath, file);
      if (uploadError) throw uploadError;
      const { error: dbError } = await (supabase as any).from("document_files").insert({
        subfolder_id: uploadSubfolderId, file_name: file.name, file_path: filePath,
        file_size: file.size, mime_type: file.type, status: "Uploaded",
      });
      if (dbError) throw dbError;
      toast.success("File uploaded successfully");
      fetchData();
    } catch (err: any) {
      toast.error("Upload failed: " + (err.message || "Unknown error"));
    } finally {
      setUploading(null); setUploadSubfolderId(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      const { error } = await (supabase as any).from("document_files").update({ deleted_at: new Date().toISOString() }).eq("id", fileId);
      if (error) throw error;
      toast.success("File deleted");
      fetchData();
    } catch (err: any) { toast.error("Delete failed: " + (err.message || "Unknown error")); }
  };

  const togglePassword = (id: string) => {
    const next = new Set(visiblePasswords);
    if (next.has(id)) next.delete(id); else next.add(id);
    setVisiblePasswords(next);
  };

  const copyToClipboard = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  const sidebarContent = (isMobile: boolean) => (
    <>
      <div className="flex items-center h-16 border-b border-sidebar-border gap-3 px-5">
        <div className="w-9 h-9 rounded-lg bg-sidebar-primary/20 flex items-center justify-center flex-shrink-0">
          <FileText className="w-[18px] h-[18px] text-sidebar-primary" />
        </div>
        <div className="min-w-0">
          <span className="text-[15px] font-bold text-sidebar-foreground tracking-tight block truncate">AuditBaZe</span>
          <span className="block text-[10px] uppercase tracking-[0.15em] text-sidebar-foreground/40 font-medium">Client Portal</span>
        </div>
        {isMobile && <button onClick={() => setMobileOpen(false)} className="ml-auto p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/40 flex-shrink-0"><X className="w-5 h-5" /></button>}
      </div>
      <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto scrollbar-none">
        {navItems.map((item) => {
          const isActive = activePage === item.page;
          return (
            <button key={item.page} onClick={() => handleNav(item.page)}
              className={`group w-full flex items-center gap-3 rounded-lg text-[13px] font-medium transition-all px-3 py-2.5 ${
                isActive ? "bg-sidebar-accent text-sidebar-primary" : "text-sidebar-foreground/50 hover:text-sidebar-foreground/80 hover:bg-sidebar-accent/50"}`}>
              <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
              <span className="truncate">{item.label}</span>
              {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary flex-shrink-0" />}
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
            <p className="text-[11px] text-sidebar-foreground/40">Client</p>
          </div>
          <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/40 hover:text-sidebar-foreground/70 flex-shrink-0" title="Logout"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </>
  );

  // ─── Dashboard ───
  const renderDashboard = () => (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[14px] p-5 sm:p-6 lg:p-8"
        style={{ background: "linear-gradient(135deg, hsl(195 76% 18%) 0%, hsl(207 69% 35%) 100%)" }}>
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="relative">
          <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-white mb-2">Welcome, {displayName}! 👋</h1>
          <p className="text-white/60 text-xs sm:text-sm mb-4">
            {activeBusinesses.length} business{activeBusinesses.length !== 1 ? "es" : ""} registered.
            {overdueCount > 0 && ` ${overdueCount} overdue.`}
            {missingDocsCount > 0 && ` ${missingDocsCount} missing docs.`}
          </p>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3">
            {[
              { label: "Health", value: `${avgHealth}%` },
              { label: "Documents", value: allDocuments.length },
              { label: "Businesses", value: activeBusinesses.length },
              { label: "Missing", value: missingDocsCount },
            ].map(s => (
              <div key={s.label} className="px-3 py-2 rounded-xl bg-white/10 backdrop-blur-sm">
                <span className="text-[10px] text-white/50 block">{s.label}</span>
                <p className="text-base sm:text-lg font-bold text-white">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="lg:col-span-2 bg-card rounded-[10px] border border-border/60" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="p-4 sm:p-5 border-b border-border/50"><h2 className="text-[15px] font-semibold text-foreground flex items-center gap-2"><Building2 className="w-4 h-4 text-accent" />Your Businesses</h2></div>
          {loading ? <div className="flex items-center justify-center py-12"><div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /></div> : (
            <div className="grid sm:grid-cols-2 gap-3 p-4 sm:p-5">
              {activeBusinesses.map((biz) => {
                const bizComp = compliance.filter((c) => c.business_id === biz.id && c.is_required);
                const completed = bizComp.filter((c) => c.status === "Completed").length;
                const health = bizComp.length > 0 ? Math.round((completed / bizComp.length) * 100) : 100;
                return (
                  <div key={biz.id} className="p-4 rounded-[10px] border border-border/60 bg-muted/30 hover:border-accent/30 transition-all cursor-pointer"
                    onClick={() => { setSelectedBusiness(biz.id); setActivePage("documents"); }}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-medium text-foreground text-sm truncate">{biz.business_name}</h3>
                      {biz.has_missing_docs && <span className="w-2 h-2 rounded-full bg-destructive flex-shrink-0" />}
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <Heart className={`w-3.5 h-3.5 flex-shrink-0 ${health >= 80 ? "text-success" : health >= 50 ? "text-warning" : "text-destructive"}`} />
                      <span className="text-xs text-muted-foreground">Health: {health}%</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${health >= 80 ? "bg-success" : health >= 50 ? "bg-warning" : "bg-destructive"}`} style={{ width: `${health}%` }} />
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-2 truncate">{biz.business_type || "—"} · {biz.gst_number || "No GST"}</p>
                  </div>
                );
              })}
              {activeBusinesses.length === 0 && (
                <div className="col-span-full text-center py-8"><Building2 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" /><p className="text-sm text-muted-foreground font-medium">No businesses assigned yet.</p></div>
              )}
            </div>
          )}
        </motion.div>

        <div className="space-y-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="bg-card rounded-[10px] border border-border/60" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="p-4 border-b border-border/50"><h2 className="font-semibold text-foreground text-[15px] flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-warning" />Upcoming Deadlines</h2></div>
            <div className="p-4 space-y-3">
              {upcomingDeadlines.length > 0 ? upcomingDeadlines.map((c) => {
                const biz = businesses.find((b) => b.id === c.business_id);
                const daysLeft = Math.ceil((new Date(c.next_due_date!).getTime() - Date.now()) / 86400000);
                return (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0"><p className="font-medium text-foreground text-sm truncate">{c.compliance_type}</p><p className="text-xs text-muted-foreground truncate">{biz?.business_name} · {c.next_due_date}</p></div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${daysLeft <= 3 ? "bg-destructive/10 text-destructive" : daysLeft <= 7 ? "bg-warning/10 text-warning" : "bg-accent/10 text-accent"}`}>{daysLeft}d</span>
                  </div>
                );
              }) : <div className="text-center py-4"><CheckCircle2 className="w-6 h-6 text-success/50 mx-auto mb-2" /><p className="text-xs text-muted-foreground">No upcoming deadlines</p></div>}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-card rounded-[10px] border border-border/60" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="p-4 border-b border-border/50"><h2 className="font-semibold text-foreground text-[15px] flex items-center gap-2"><Clock className="w-4 h-4 text-accent" />Recent Uploads</h2></div>
            <div className="p-4 space-y-3">
              {recentUploads.length > 0 ? recentUploads.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0"><FileText className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" /><p className="text-sm text-foreground truncate">{doc.file_name}</p></div>
                  <span className="text-[11px] text-muted-foreground flex-shrink-0">{new Date(doc.uploaded_at).toLocaleDateString()}</span>
                </div>
              )) : <div className="text-center py-4"><FileText className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" /><p className="text-xs text-muted-foreground">No recent uploads</p></div>}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );

  // ─── Documents ───
  const renderDocuments = () => {
    const getDocType = (subfolder: DocumentSubfolder | undefined) => {
      if (!subfolder) return { label: "Document", color: "bg-muted text-muted-foreground" };
      const name = subfolder.subfolder_name.toLowerCase();
      if (name.includes("gst")) return { label: "GST", color: "bg-primary/10 text-primary" };
      if (name.includes("pan")) return { label: "PAN", color: "bg-accent/10 text-accent" };
      if (name.includes("itr") || name.includes("income")) return { label: "ITR", color: "bg-warning/10 text-warning" };
      if (name.includes("aadhaar")) return { label: "Aadhaar", color: "bg-success/10 text-success" };
      if (name.includes("bank")) return { label: "Bank", color: "bg-primary/10 text-primary" };
      if (name.includes("dsc") || name.includes("certificate")) return { label: "DSC", color: "bg-destructive/10 text-destructive" };
      if (name.includes("compliance")) return { label: "Compliance", color: "bg-warning/10 text-warning" };
      if (name.includes("incorporation")) return { label: "Incorporation", color: "bg-accent/10 text-accent" };
      return { label: subfolder.subfolder_name, color: "bg-muted text-muted-foreground" };
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-foreground">Your Documents</h2>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search documents..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 h-9 bg-muted/60 border-0 rounded-[10px] text-sm" />
            </div>
            <select value={selectedBusiness} onChange={(e) => setSelectedBusiness(e.target.value)}
              className="h-9 px-3 rounded-[10px] bg-muted/60 border-0 text-sm text-foreground">
              <option value="all">All Businesses</option>
              {activeBusinesses.map((b) => <option key={b.id} value={b.id}>{b.business_name}</option>)}
            </select>
          </div>
        </div>

        {missingDocsCount > 0 && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 p-3 rounded-[10px] bg-warning/5 border border-warning/20">
            <FileWarning className="w-5 h-5 text-warning flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{missingDocsCount} required document{missingDocsCount !== 1 ? "s" : ""} missing</p>
              <p className="text-xs text-muted-foreground">Please upload the required documents.</p>
            </div>
          </motion.div>
        )}

        {(selectedBusiness === "all" ? activeBusinesses : activeBusinesses.filter(b => b.id === selectedBusiness)).map(biz => {
          const bizFolders = folders.filter(f => f.business_id === biz.id);
          const bizSubfolderIds = subfolders.filter(sf => bizFolders.some(f => f.id === sf.folder_id));
          const bizDocs = filteredDocuments.filter(d => bizSubfolderIds.some(sf => sf.id === d.subfolder_id));
          if (bizDocs.length === 0 && searchQuery) return null;
          return (
            <div key={biz.id} className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="px-4 sm:px-5 py-3 border-b border-border/50 bg-muted/30">
                <div className="flex items-center gap-2"><Building2 className="w-4 h-4 text-accent flex-shrink-0" /><h3 className="text-sm font-semibold text-foreground truncate">{biz.business_name}</h3><span className="text-[11px] text-muted-foreground ml-auto flex-shrink-0">{bizDocs.length} files</span></div>
              </div>
              {bizSubfolderIds.map(sf => {
                const sfDocs = filteredDocuments.filter(d => d.subfolder_id === sf.id);
                const hasDocs = sfDocs.length > 0;
                const isRequired = sf.is_required;
                const docType = getDocType(sf);
                return (
                  <div key={sf.id} className="border-b border-border/20 last:border-0">
                    <div className="px-4 sm:px-5 py-2.5 flex items-center gap-3 bg-muted/10 flex-wrap">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${docType.color}`}>{docType.label}</span>
                      <span className="text-xs font-medium text-foreground">{sf.subfolder_name}</span>
                      {isRequired && !hasDocs && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-destructive/10 text-destructive font-medium ml-auto">Pending</span>}
                      {hasDocs && <CheckCircle2 className="w-3.5 h-3.5 text-success ml-auto flex-shrink-0" />}
                      {canCreate("documents") && (
                        <Button size="sm" variant="ghost" onClick={() => handleUploadClick(sf.id)} disabled={uploading === sf.id}
                          className="h-7 px-2 rounded-lg bg-accent/10 text-accent hover:bg-accent/20 text-[11px] font-medium gap-1">
                          {uploading === sf.id ? <div className="w-3 h-3 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /> : <Upload className="w-3 h-3" />}
                          Upload
                        </Button>
                      )}
                    </div>
                    {sfDocs.map(doc => (
                      <div key={doc.id} className="px-4 sm:px-5 py-2 flex items-center gap-2 sm:gap-3 hover:bg-muted/30 transition-colors">
                        <FileText className="w-3.5 h-3.5 text-muted-foreground/50 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-medium text-foreground truncate">{doc.file_name}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(doc.uploaded_at).toLocaleDateString()}</p>
                        </div>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${doc.status === "Uploaded" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{doc.status}</span>
                        <button onClick={() => handleDownload(doc.file_path, doc.file_name)} className="p-1.5 rounded-lg hover:bg-success/10 text-muted-foreground hover:text-success transition-colors flex-shrink-0" title="Download"><Download className="w-3.5 h-3.5" /></button>
                        {canShare("documents") && <button onClick={() => setShareFile({ id: doc.id, name: doc.file_name })} className="p-1.5 rounded-lg hover:bg-accent/10 text-muted-foreground hover:text-accent transition-colors flex-shrink-0" title="Share"><Share2 className="w-3.5 h-3.5" /></button>}
                        {canDelete("documents") && <button onClick={() => handleDeleteFile(doc.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors flex-shrink-0" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>}
                      </div>
                    ))}
                    {!hasDocs && isRequired && <div className="px-5 py-2 text-[11px] text-muted-foreground/60 italic">No document uploaded yet</div>}
                  </div>
                );
              })}
            </div>
          );
        })}
        {filteredDocuments.length === 0 && !loading && (
          <div className="text-center py-12"><FolderOpen className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground font-medium">No documents found.</p></div>
        )}
      </div>
    );
  };

  // ─── Credentials ───
  const renderCredentials = () => {
    const bizMap = new Map(activeBusinesses.map(b => [b.id, b.business_name]));
    return (
      <div className="space-y-5">
        <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-3"><KeyRound className="w-5 h-5 text-accent" />Credentials</h2>
        {credentials.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {credentials.map((cred: any) => {
              const isVisible = visiblePasswords.has(cred.id);
              return (
                <div key={cred.id} className="bg-card rounded-[10px] border border-border/60 p-4" style={{ boxShadow: "var(--shadow-card)" }}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center"><KeyRound className="w-4 h-4 text-accent" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">{cred.credential_name}</p>
                      {cred.business_id && <p className="text-[11px] text-muted-foreground truncate">{bizMap.get(cred.business_id) || ""}</p>}
                    </div>
                  </div>
                  {cred.website && (
                    <div className="flex items-center gap-2 mb-2"><Globe className="w-3 h-3 text-muted-foreground/50" /><a href={cred.website} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline truncate">{cred.website}</a></div>
                  )}
                  <div className="space-y-2 pt-3 border-t border-border/40">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-muted-foreground/50" /><span className="text-xs text-foreground font-mono">{cred.username}</span></div>
                      <button onClick={() => copyToClipboard(cred.username, "Username")} className="p-1 rounded hover:bg-muted"><Copy className="w-3 h-3 text-muted-foreground" /></button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><Lock className="w-3.5 h-3.5 text-muted-foreground/50" /><span className="text-xs text-foreground font-mono">{isVisible ? atob(cred.encrypted_password) : "••••••••"}</span></div>
                      <div className="flex gap-1">
                        <button onClick={() => togglePassword(cred.id)} className="p-1 rounded hover:bg-muted">{isVisible ? <EyeOff className="w-3 h-3 text-muted-foreground" /> : <Eye className="w-3 h-3 text-muted-foreground" />}</button>
                        <button onClick={() => copyToClipboard(atob(cred.encrypted_password), "Password")} className="p-1 rounded hover:bg-muted"><Copy className="w-3 h-3 text-muted-foreground" /></button>
                      </div>
                    </div>
                  </div>
                  {cred.notes && <p className="text-[11px] text-muted-foreground mt-3 pt-2 border-t border-border/30">{cred.notes}</p>}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-card rounded-[10px] border border-border/60 p-12 text-center"><KeyRound className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No credentials available.</p></div>
        )}
      </div>
    );
  };

  // ─── DSC / Compliance view ───
  const renderDSC = () => {
    const getRemainingDays = (date: string | null) => {
      if (!date) return null;
      return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
    };
    const dscItems = compliance.filter(c => {
      const t = c.compliance_type.toLowerCase();
      return t.includes("dsc") || t.includes("certificate") || t.includes("license");
    });

    return (
      <div className="space-y-5">
        <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-3"><Fingerprint className="w-5 h-5 text-accent" />DSC & Certificates</h2>
        {dscItems.length > 0 ? (
          <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px]">
                <thead><tr className="border-b border-border/50">
                  <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Type</th>
                  <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Business</th>
                  <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Expiry</th>
                  <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Remaining</th>
                  <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                </tr></thead>
                <tbody>
                  {dscItems.map(c => {
                    const biz = businesses.find(b => b.id === c.business_id);
                    const days = getRemainingDays(c.expiry_date || c.next_due_date);
                    return (
                      <tr key={c.id} className="border-b border-border/20 hover:bg-muted/30">
                        <td className="px-4 sm:px-5 py-3 text-[13px] font-medium text-foreground">{c.compliance_type}</td>
                        <td className="px-4 sm:px-5 py-3 text-[13px] text-muted-foreground">{biz?.business_name || "—"}</td>
                        <td className="px-4 sm:px-5 py-3 text-[13px] text-muted-foreground">{c.expiry_date || c.next_due_date || "—"}</td>
                        <td className="px-4 sm:px-5 py-3">{days !== null ? (
                          <span className={`text-[12px] font-bold ${days < 0 ? "text-destructive" : days < 30 ? "text-warning" : "text-success"}`}>{days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`}</span>
                        ) : "—"}</td>
                        <td className="px-4 sm:px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${c.status === "Completed" ? "bg-success/10 text-success" : c.status === "Overdue" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning"}`}>{c.status}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-card rounded-[10px] border border-border/60 p-12 text-center"><Fingerprint className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No DSC or certificate records found.</p></div>
        )}
      </div>
    );
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard": return renderDashboard();
      case "documents": return canView("documents") ? renderDocuments() : <PermissionDenied />;
      case "businesses": return (
        <div className="space-y-5">
          <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-3"><Building2 className="w-5 h-5 text-accent" />Your Businesses</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeBusinesses.map(biz => {
              const bizComp = compliance.filter(c => c.business_id === biz.id && c.is_required);
              const health = bizComp.length > 0 ? Math.round((bizComp.filter(c => c.status === "Completed").length / bizComp.length) * 100) : 100;
              return (
                <div key={biz.id} className="bg-card rounded-[10px] border border-border/60 p-4 sm:p-5">
                  <h3 className="font-semibold text-foreground mb-2 truncate">{biz.business_name}</h3>
                  <p className="text-xs text-muted-foreground mb-3 truncate">{biz.business_type} · {biz.gst_number || "No GST"}</p>
                  <div className="flex items-center gap-2"><Heart className={`w-3.5 h-3.5 ${health >= 80 ? "text-success" : "text-warning"}`} /><span className="text-xs text-muted-foreground">Health: {health}%</span></div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-2"><div className={`h-full rounded-full ${health >= 80 ? "bg-success" : "bg-warning"}`} style={{ width: `${health}%` }} /></div>
                </div>
              );
            })}
          </div>
          {activeBusinesses.length === 0 && <div className="text-center py-12"><Building2 className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground font-medium">No businesses assigned yet.</p></div>}
        </div>
      );
      case "compliance": return canView("compliance") ? (
        <div className="space-y-5">
          <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-3"><Calendar className="w-5 h-5 text-accent" />Compliance Status</h2>
          <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="overflow-x-auto"><table className="w-full min-w-[500px]"><thead><tr className="border-b border-border/50">
              <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Type</th>
              <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Business</th>
              <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Due</th>
              <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
            </tr></thead><tbody>
              {compliance.map(c => {
                const biz = businesses.find(b => b.id === c.business_id);
                return <tr key={c.id} className="border-b border-border/20 hover:bg-muted/30"><td className="px-4 sm:px-5 py-3 text-[13px] font-medium text-foreground">{c.compliance_type}</td><td className="px-4 sm:px-5 py-3 text-[13px] text-muted-foreground">{biz?.business_name || "—"}</td><td className="px-4 sm:px-5 py-3 text-[13px] text-muted-foreground">{c.next_due_date || "—"}</td><td className="px-4 sm:px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${c.status === "Completed" ? "bg-success/10 text-success" : c.status === "Overdue" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning"}`}>{c.status}</span></td></tr>;
              })}
            </tbody></table></div>
          </div>
        </div>
      ) : <PermissionDenied />;
      case "tickets": return canView("tickets") ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-3"><Ticket className="w-5 h-5 text-accent" />Your Tickets</h2>
            {canCreate("tickets") && <Button size="sm" className="h-8 text-xs gap-1.5"><Plus className="w-3.5 h-3.5" />New Ticket</Button>}
          </div>
          <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
            {tickets.length > 0 ? (
              <div className="overflow-x-auto"><table className="w-full min-w-[500px]"><thead><tr className="border-b border-border/50">
                <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Ticket</th>
                <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Work</th>
                <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Date</th>
                <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Amount</th>
                <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
              </tr></thead><tbody>
                {tickets.map((t: any) => (
                  <tr key={t.id} className="border-b border-border/20 hover:bg-muted/30">
                    <td className="px-4 sm:px-5 py-3 text-[13px] font-semibold text-accent">{t.ticket_number}</td>
                    <td className="px-4 sm:px-5 py-3 text-[13px] text-foreground">{t.work_type}</td>
                    <td className="px-4 sm:px-5 py-3 text-[13px] text-muted-foreground">{t.work_date}</td>
                    <td className="px-4 sm:px-5 py-3 text-[13px] font-medium text-foreground">₹{Number(t.amount).toLocaleString()}</td>
                    <td className="px-4 sm:px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${t.status === "Completed" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>{t.status}</span></td>
                  </tr>
                ))}
              </tbody></table></div>
            ) : <div className="p-12 text-center"><Ticket className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No tickets found.</p></div>}
          </div>
        </div>
      ) : <PermissionDenied />;
      case "invoices": {
        if (permLoading) return <div className="flex items-center justify-center py-16"><div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /></div>;
        if (!canView("invoices") && !canView("invoice")) return <PermissionDenied />;
        if (viewInvoice) {
          const biz = businesses.find(b => b.client_id === viewInvoice.client_id);
          return <InvoiceViewSheet invoice={viewInvoice} client={{ client_name: profile?.full_name || "—", email: user?.email, phone: null }} business={biz} onClose={() => setViewInvoice(null)} />;
        }
        return (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-3"><Receipt className="w-5 h-5 text-accent" />Your Invoices</h2>
            {loading ? (
              <div className="flex items-center justify-center py-16"><div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" /></div>
            ) : (
              <div className="bg-card rounded-[10px] border border-border/60 overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
                {invoices.length > 0 ? (
                  <div className="overflow-x-auto"><table className="w-full min-w-[450px]"><thead><tr className="border-b border-border/50">
                    <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Invoice #</th>
                    <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Date</th>
                    <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Amount</th>
                    <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                    <th className="text-left px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr></thead><tbody>
                    {invoices.map((inv: any) => (
                      <tr key={inv.id} className="border-b border-border/20 hover:bg-muted/30">
                        <td className="px-4 sm:px-5 py-3 text-[13px] font-semibold text-accent">{inv.invoice_number}</td>
                        <td className="px-4 sm:px-5 py-3 text-[13px] text-muted-foreground">{inv.invoice_date}</td>
                        <td className="px-4 sm:px-5 py-3 text-[13px] font-medium text-foreground">₹{Number(inv.total_amount).toLocaleString()}</td>
                        <td className="px-4 sm:px-5 py-3"><span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${inv.status === "Paid" ? "bg-success/10 text-success" : inv.status === "Partially Paid" ? "bg-warning/10 text-warning" : "bg-destructive/10 text-destructive"}`}>{inv.status}</span></td>
                        <td className="px-4 sm:px-5 py-3">
                          <Button size="sm" variant="ghost" className="h-7 text-xs gap-1.5" onClick={() => setViewInvoice(inv)}><Eye className="w-3 h-3" />View</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody></table></div>
                ) : <div className="p-12 text-center"><Receipt className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" /><p className="text-muted-foreground">No invoices found.</p></div>}
              </div>
            )}
          </div>
        );
      }
      case "credentials": return (canView("credentials") || canView("credential")) ? renderCredentials() : <PermissionDenied />;
      case "dsc": return (canView("dsc") || canView("dsc management")) ? renderDSC() : <PermissionDenied />;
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
          <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-14">
            <div className="ml-12 md:ml-0"><h2 className="text-base sm:text-lg font-semibold text-foreground capitalize">{activePage}</h2></div>
            <div className="flex items-center gap-2"><NotificationBell /></div>
          </div>
        </header>
        <div className="px-4 sm:px-6 lg:px-8 py-5 max-w-[1440px]">
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
          <motion.div key={activePage} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>{renderPage()}</motion.div>
        </div>
      </main>
      {shareFile && <DocumentShareDialog fileId={shareFile.id} fileName={shareFile.name} open={!!shareFile} onClose={() => setShareFile(null)} />}
    </div>
  );
};

const PermissionDenied = () => (
  <div className="text-center py-16">
    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
      <AlertTriangle className="w-6 h-6 text-muted-foreground" />
    </div>
    <h3 className="text-lg font-semibold text-foreground mb-1">Access Restricted</h3>
    <p className="text-sm text-muted-foreground">You don't have permission to access this module. Contact your administrator.</p>
  </div>
);

export default ClientDashboard;
