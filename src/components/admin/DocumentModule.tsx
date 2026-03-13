import { useState, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FolderOpen, ChevronRight, Upload, Download, Trash2, FileText, AlertCircle, CheckCircle2, ArrowLeft, Users, Building2, Share2, Mail, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import DocumentShareDialog from "./DocumentShareDialog";
import ComplianceUploadPopup from "./ComplianceUploadPopup";
import DocumentRequestModal from "./DocumentRequestModal";
import DocumentRequestTracker from "./DocumentRequestTracker";
import type { Client, Business, DocumentFolder, DocumentSubfolder, DocumentFile, Compliance } from "@/lib/supabase-types";

interface DocumentModuleProps {
  clients: Client[];
  businesses: Business[];
  folders: DocumentFolder[];
  subfolders: DocumentSubfolder[];
  files: DocumentFile[];
  compliance?: Compliance[];
  onRefresh: () => void;
}

type View = "clients" | "businesses" | "subfolders";

const DocumentModule = ({ clients, businesses, folders, subfolders, files, compliance = [], onRefresh }: DocumentModuleProps) => {
  const [view, setView] = useState<View>("clients");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<DocumentFolder | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadSubfolderId, setUploadSubfolderId] = useState<string | null>(null);
  const [shareFile, setShareFile] = useState<{ id: string; name: string } | null>(null);
  const [compliancePopup, setCompliancePopup] = useState<{ match: any; fileName: string } | null>(null);
  const [requestingDoc, setRequestingDoc] = useState<string | null>(null);
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  const handleRequestMail = async (file: DocumentFile) => {
    if (!selectedBusiness || !selectedClient) { toast.error("Business context required"); return; }
    setRequestingDoc(file.id);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase.functions.invoke("document-request", {
        body: {
          client_id: selectedClient.id,
          business_id: selectedBusiness.id,
          subfolder_id: file.subfolder_id,
          document_name: file.file_name,
          requested_by: userData.user?.id,
        },
      });
      if (error) throw error;
      toast.success(`Request sent to ${data?.client_name || "client"}`);
      onRefresh();
    } catch (err: any) {
      toast.error("Request failed: " + err.message);
    } finally {
      setRequestingDoc(null);
    }
  };

  const getFileCount = (subfolderId: string) =>
    files.filter((f) => f.subfolder_id === subfolderId && !f.deleted_at).length;

  const hasRedDot = (subfolderId: string) => {
    const sf = subfolders.find((s) => s.id === subfolderId);
    if (!sf?.is_required) return false;
    const activeFiles = files.filter((f) => f.subfolder_id === subfolderId && !f.deleted_at);
    return activeFiles.length === 0 || activeFiles.every((f) => f.status === "Pending");
  };

  const businessHasRedDot = (businessId: string) => {
    const folder = folders.find((f) => f.business_id === businessId);
    if (!folder) return false;
    const sfs = subfolders.filter((s) => s.folder_id === folder.id);
    return sfs.some((sf) => hasRedDot(sf.id));
  };

  const clientHasRedDot = (clientId: string) => {
    const clientBizzes = businesses.filter((b) => b.client_id === clientId && !b.deleted_at);
    return clientBizzes.some((b) => businessHasRedDot(b.id));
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
      const filePath = `${selectedFolder?.business_id}/${uploadSubfolderId}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("documents").upload(filePath, file);
      if (uploadError) throw uploadError;

      const { error: dbError } = await (supabase as any).from("document_files").insert({
        subfolder_id: uploadSubfolderId,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type,
        status: "Uploaded",
      });
      if (dbError) throw dbError;

      toast.success("File uploaded successfully");
      
      // Check for active compliance tasks related to this business
      if (selectedBusiness) {
        const activeCompliance = compliance.filter(
          (c) => c.business_id === selectedBusiness.id && c.status !== "Completed"
        );
        if (activeCompliance.length > 0) {
          const match = activeCompliance[0];
          const clientName = clients.find((cl) => cl.id === selectedBusiness.client_id)?.client_name || "Unknown";
          setCompliancePopup({
            match: { ...match, clientName },
            fileName: file.name,
          });
        }
      }
      
      onRefresh();
    } catch (err: any) {
      toast.error("Upload failed: " + err.message);
    } finally {
      setUploading(null);
      setUploadSubfolderId(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      const { error } = await (supabase as any).from("document_files").update({ deleted_at: new Date().toISOString() }).eq("id", fileId);
      if (error) throw error;
      toast.success("File deleted");
      onRefresh();
    } catch (err: any) {
      toast.error("Delete failed: " + err.message);
    }
  };

  const handleDownload = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage.from("documents").download(filePath);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error("Download failed: " + err.message);
    }
  };

  const renderClients = () => (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {clients.map((client) => (
        <div
          key={client.id}
          onClick={() => { setSelectedClient(client); setView("businesses"); }}
          className="bg-card rounded-2xl border border-border/60 p-5 hover:border-accent/30 hover:shadow-md transition-all cursor-pointer group relative"
        >
          {clientHasRedDot(client.id) && (
            <div className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-destructive animate-pulse" />
          )}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1">
              <p className="text-[14px] font-semibold text-foreground">{client.client_name}</p>
              <p className="text-[11px] text-muted-foreground">
                {businesses.filter((b) => b.client_id === client.id && !b.deleted_at).length} businesses
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-accent" />
          </div>
        </div>
      ))}
    </div>
  );

  const renderBusinesses = () => {
    const clientBiz = businesses.filter((b) => b.client_id === selectedClient?.id && !b.deleted_at);
    return (
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {clientBiz.map((biz) => {
          const folder = folders.find((f) => f.business_id === biz.id);
          return (
            <div
              key={biz.id}
              onClick={() => {
                setSelectedBusiness(biz);
                if (folder) setSelectedFolder(folder);
                setView("subfolders");
              }}
              className="bg-card rounded-2xl border border-border/60 p-5 hover:border-accent/30 hover:shadow-md transition-all cursor-pointer group relative"
            >
              {businessHasRedDot(biz.id) && (
                <div className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-destructive animate-pulse" />
              )}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-[14px] font-semibold text-foreground">{biz.business_name}</p>
                  <p className="text-[11px] text-muted-foreground">{biz.business_type}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-accent" />
              </div>
            </div>
          );
        })}
        {clientBiz.length === 0 && (
          <div className="col-span-full text-center py-16">
            <Building2 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No businesses under this client.</p>
          </div>
        )}
      </div>
    );
  };

  const renderSubfolders = () => {
    if (!selectedFolder) return null;
    const sfs = subfolders.filter((s) => s.folder_id === selectedFolder.id);
    return (
      <div className="space-y-3">
        {sfs.map((sf) => {
          const sfFiles = files.filter((f) => f.subfolder_id === sf.id && !f.deleted_at);
          const red = hasRedDot(sf.id);
          return (
            <div key={sf.id} className="bg-card rounded-2xl border border-border/60 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${red ? "bg-destructive/10" : "bg-accent/10"}`}>
                  <FolderOpen className={`w-4 h-4 ${red ? "text-destructive" : "text-accent"}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-semibold text-foreground">{sf.subfolder_name}</p>
                    {sf.is_required && red && <AlertCircle className="w-3.5 h-3.5 text-destructive" />}
                    {sf.is_required && !red && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground">{sfFiles.length} files{sf.is_required ? " · Required" : ""}</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleUploadClick(sf.id)}
                  disabled={uploading === sf.id}
                  className="h-8 px-3 rounded-lg bg-accent/10 text-accent hover:bg-accent/20 text-xs font-medium"
                  variant="ghost"
                >
                  {uploading === sf.id ? (
                    <div className="w-3.5 h-3.5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Upload
                </Button>
              </div>
              {sfFiles.length > 0 && (
                <div className="border-t border-border/30">
                  {sfFiles.map((file) => (
                    <div key={file.id} className="flex items-center gap-3 px-5 py-2.5 hover:bg-secondary/30 transition-colors">
                      <FileText className="w-3.5 h-3.5 text-muted-foreground/50" />
                      <span className="text-[12px] text-foreground flex-1 truncate">{file.file_name}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${file.status === "Uploaded" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>
                        {file.status}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownload(file.file_path, file.file_name)}
                        className="h-7 px-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-[11px] font-medium gap-1"
                      >
                        <Download className="w-3 h-3" />
                        Download
                      </Button>
                      <button onClick={() => setShareFile({ id: file.id, name: file.file_name })} className="p-1.5 rounded-lg hover:bg-accent/10 text-muted-foreground hover:text-accent transition-colors" title="Share">
                        <Share2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleRequestMail(file)}
                        disabled={requestingDoc === file.id}
                        className="p-1.5 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                        title="Request Mail"
                      >
                        <Mail className={`w-3 h-3 ${requestingDoc === file.id ? "animate-pulse" : ""}`} />
                      </button>
                      <button onClick={() => handleDeleteFile(file.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[1400px]">
      <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        {view !== "clients" && (
          <button
            onClick={() => {
              if (view === "subfolders") { setView("businesses"); setSelectedBusiness(null); setSelectedFolder(null); }
              else { setView("clients"); setSelectedClient(null); }
            }}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        )}

        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
              <FolderOpen className="w-6 h-6 text-accent" />
              Document Management
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {view === "clients" && "Select a client to browse documents"}
              {view === "businesses" && `${selectedClient?.client_name} — Select a business`}
              {view === "subfolders" && `${selectedBusiness?.business_name} — Document Folders`}
            </p>
          </div>
          <Button onClick={() => setRequestModalOpen(true)} className="gap-2 self-start">
            <Plus className="w-4 h-4" />
            Request Document
          </Button>
        </div>

        {view === "clients" && renderClients()}
        {view === "businesses" && renderBusinesses()}
        {view === "subfolders" && renderSubfolders()}

        {/* Request Tracker */}
        {view === "clients" && (
          <div className="mt-6">
            <DocumentRequestTracker clients={clients} businesses={businesses} />
          </div>
        )}
      </motion.div>

      {/* Share Dialog */}
      {shareFile && (
        <DocumentShareDialog
          fileId={shareFile.id}
          fileName={shareFile.name}
          open={!!shareFile}
          onClose={() => setShareFile(null)}
        />
      )}

      {/* Compliance Upload Popup */}
      <ComplianceUploadPopup
        open={!!compliancePopup}
        match={compliancePopup?.match || null}
        uploadedFileName={compliancePopup?.fileName || ""}
        onMarkCompleted={async (id, docName) => {
          try {
            await (supabase as any).from("compliance").update({
              status: "Completed",
              last_filed_date: new Date().toISOString().split("T")[0],
              completed_at: new Date().toISOString(),
              completed_by: "Admin",
              uploaded_document: docName,
            }).eq("id", id);
            toast.success("Compliance task marked as completed");
            setCompliancePopup(null);
            onRefresh();
          } catch (err: any) {
            toast.error("Failed: " + err.message);
          }
        }}
        onDismiss={() => setCompliancePopup(null)}
      />

      {/* Document Request Modal */}
      <DocumentRequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        clients={clients}
        businesses={businesses}
        selectedClient={selectedClient}
        selectedBusiness={selectedBusiness}
        onRefresh={onRefresh}
      />
    </div>
  );
};

export default DocumentModule;
