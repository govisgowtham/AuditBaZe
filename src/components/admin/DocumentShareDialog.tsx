import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Share2, X, Users, Eye, Download, Link2, Copy, Check, MessageCircle, Mail, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import type { Profile } from "@/lib/supabase-types";

interface DocumentShareDialogProps {
  fileId: string;
  fileName: string;
  open: boolean;
  onClose: () => void;
}

const DocumentShareDialog = ({ fileId, fileName, open, onClose }: DocumentShareDialogProps) => {
  const { user } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [permission, setPermission] = useState<"view" | "download">("view");
  const [sharing, setSharing] = useState(false);
  const [existingShares, setExistingShares] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"direct" | "link">("direct");
  const [shareLink, setShareLink] = useState("");
  const [generatingLink, setGeneratingLink] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expiryHours, setExpiryHours] = useState(24);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const { data: profiles } = await (supabase as any).from("profiles").select("*").eq("role", "client");
      if (profiles) setUsers(profiles);
      const { data: shares } = await (supabase as any).from("document_shares").select("*").eq("file_id", fileId);
      if (shares) setExistingShares(shares);
    })();
  }, [open, fileId]);

  const handleShare = async () => {
    if (!selectedUserId || !user) return;
    setSharing(true);
    try {
      const { error } = await (supabase as any).from("document_shares").insert({
        file_id: fileId, shared_by: user.id, shared_with: selectedUserId, permission,
      });
      if (error) throw error;
      toast.success("Document shared successfully");
      const { data: shares } = await (supabase as any).from("document_shares").select("*").eq("file_id", fileId);
      if (shares) setExistingShares(shares);
      setSelectedUserId("");
    } catch (err: any) {
      toast.error("Share failed: " + err.message);
    } finally {
      setSharing(false);
    }
  };

  const handleRemoveShare = async (shareId: string) => {
    try {
      await (supabase as any).from("document_shares").delete().eq("id", shareId);
      setExistingShares((prev) => prev.filter((s) => s.id !== shareId));
      toast.success("Share removed");
    } catch {
      toast.error("Failed to remove share");
    }
  };

  const generateShareLink = async () => {
    setGeneratingLink(true);
    try {
      const { data, error } = await supabase.functions.invoke("document-share", {
        body: { file_id: fileId, permission, expires_hours: expiryHours },
      });
      if (error) throw error;
      const token = data.link.token;
      const link = `${window.location.origin}/share/${token}`;
      setShareLink(link);
    } catch (err: any) {
      toast.error("Failed to generate link: " + (err.message || "Unknown error"));
    } finally {
      setGeneratingLink(false);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast.success("Link copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const shareViaWhatsApp = () => {
    const text = encodeURIComponent(`📄 Shared Document: ${fileName}\n\nView securely: ${shareLink}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const shareViaGmail = () => {
    const subject = encodeURIComponent(`Shared Document: ${fileName}`);
    const body = encodeURIComponent(`Hello,\n\nA document has been shared with you via AuditBaZe.\n\nDocument: ${fileName}\nView securely: ${shareLink}\n\nThis link will expire in ${expiryHours} hours.\n\nRegards,\nAuditBaZe`);
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`, "_blank");
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center" onClick={onClose}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md mx-4 bg-card rounded-2xl border border-border shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
          
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center">
                <Share2 className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Share Document</h3>
                <p className="text-[11px] text-muted-foreground truncate max-w-[200px]">{fileName}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted"><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border">
            <button onClick={() => setActiveTab("direct")}
              className={`flex-1 py-3 text-xs font-semibold text-center transition-colors ${activeTab === "direct" ? "text-accent border-b-2 border-accent" : "text-muted-foreground"}`}>
              <Users className="w-3.5 h-3.5 inline mr-1.5" />Direct Share
            </button>
            <button onClick={() => setActiveTab("link")}
              className={`flex-1 py-3 text-xs font-semibold text-center transition-colors ${activeTab === "link" ? "text-accent border-b-2 border-accent" : "text-muted-foreground"}`}>
              <Link2 className="w-3.5 h-3.5 inline mr-1.5" />Share via Link
            </button>
          </div>

          <div className="p-4 space-y-4">
            {/* Permission selector (shared) */}
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Permission</label>
              <div className="flex gap-2">
                <button onClick={() => setPermission("view")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[10px] border-2 text-sm font-medium transition-all ${
                    permission === "view" ? "border-accent bg-accent/10 text-accent" : "border-border bg-muted/30 text-muted-foreground"}`}>
                  <Eye className="w-4 h-4" /> View Only
                </button>
                <button onClick={() => setPermission("download")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[10px] border-2 text-sm font-medium transition-all ${
                    permission === "download" ? "border-accent bg-accent/10 text-accent" : "border-border bg-muted/30 text-muted-foreground"}`}>
                  <Download className="w-4 h-4" /> Download
                </button>
              </div>
            </div>

            {activeTab === "direct" && (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Share with Client</label>
                  <select value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full h-10 px-3 rounded-[10px] bg-muted/60 border border-border text-sm text-foreground">
                    <option value="">Select a client...</option>
                    {users.map((u) => (
                      <option key={u.user_id} value={u.user_id}>{u.full_name || "Unnamed"}</option>
                    ))}
                  </select>
                </div>
                <Button onClick={handleShare} disabled={!selectedUserId || sharing} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                  {sharing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Share2 className="w-4 h-4 mr-2" />}
                  Share Document
                </Button>
              </>
            )}

            {activeTab === "link" && (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Link Expiry</label>
                  <div className="flex gap-2">
                    {[24, 48, 168].map((h) => (
                      <button key={h} onClick={() => setExpiryHours(h)}
                        className={`flex-1 py-2 rounded-[10px] border-2 text-xs font-medium transition-all ${
                          expiryHours === h ? "border-accent bg-accent/10 text-accent" : "border-border bg-muted/30 text-muted-foreground"}`}>
                        <Clock className="w-3 h-3 inline mr-1" />{h === 24 ? "24h" : h === 48 ? "48h" : "7 days"}
                      </button>
                    ))}
                  </div>
                </div>

                {!shareLink ? (
                  <Button onClick={generateShareLink} disabled={generatingLink} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                    {generatingLink ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Link2 className="w-4 h-4 mr-2" />}
                    Generate Secure Link
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-3 rounded-[10px] bg-muted/60 border border-border">
                      <input type="text" readOnly value={shareLink} className="flex-1 bg-transparent text-xs text-foreground outline-none truncate" />
                      <button onClick={copyLink} className="p-1.5 rounded-lg hover:bg-muted">
                        {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button onClick={shareViaWhatsApp} variant="outline" className="text-xs h-10">
                        <MessageCircle className="w-4 h-4 mr-1.5 text-green-500" />WhatsApp
                      </Button>
                      <Button onClick={shareViaGmail} variant="outline" className="text-xs h-10">
                        <Mail className="w-4 h-4 mr-1.5 text-red-500" />Gmail
                      </Button>
                    </div>
                    <button onClick={() => { setShareLink(""); }} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors">
                      Generate new link
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Existing shares */}
            {existingShares.length > 0 && activeTab === "direct" && (
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Currently Shared With</label>
                <div className="space-y-2">
                  {existingShares.map((share) => {
                    const sharedUser = users.find((u) => u.user_id === share.shared_with);
                    return (
                      <div key={share.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/40 border border-border/40">
                        <Users className="w-4 h-4 text-accent flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{sharedUser?.full_name || "Unknown"}</p>
                          <p className="text-[10px] text-muted-foreground capitalize">{share.permission}</p>
                        </div>
                        <button onClick={() => handleRemoveShare(share.id)} className="p-1 rounded hover:bg-destructive/10">
                          <X className="w-3.5 h-3.5 text-destructive" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DocumentShareDialog;
