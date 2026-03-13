import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { FileText, Download, Clock, Building2, Shield, AlertTriangle, Loader2, Eye, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileInfo {
  id: string;
  file_name: string;
  mime_type: string | null;
  file_size: number | null;
  uploaded_at: string;
  category: string;
  business_name: string;
  client_name: string;
}

interface ShareData {
  file: FileInfo;
  permission: string;
  preview_url: string | null;
  expires_at: string;
}

const DocumentViewer = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!token) return;
    const fetchDoc = async () => {
      try {
        const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
        const res = await fetch(
          `https://${projectId}.supabase.co/functions/v1/document-share?token=${token}`,
          { headers: { "Content-Type": "application/json" } }
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load document");
        setData(json);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDoc();
  }, [token]);

  const handleDownload = async () => {
    if (!token || !data) return;
    setDownloading(true);
    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/document-share?token=${token}&download=true`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      window.open(json.download_url, "_blank");
    } catch {
      alert("Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const formatSize = (bytes: number | null) => {
    if (!bytes) return "Unknown";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  const getFileIcon = (mime: string | null) => {
    if (!mime) return "📄";
    if (mime.includes("pdf")) return "📕";
    if (mime.includes("image")) return "🖼️";
    if (mime.includes("spreadsheet") || mime.includes("excel")) return "📊";
    if (mime.includes("word") || mime.includes("document")) return "📝";
    return "📄";
  };

  const isPreviewable = (mime: string | null) => {
    if (!mime) return false;
    return mime.includes("pdf") || mime.includes("image");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[hsl(222,47%,8%)] via-[hsl(222,47%,13%)] to-[hsl(220,45%,18%)] flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <Loader2 className="w-10 h-10 text-accent animate-spin mx-auto mb-4" />
          <p className="text-white/50 text-sm">Loading document...</p>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[hsl(222,47%,8%)] via-[hsl(222,47%,13%)] to-[hsl(220,45%,18%)] flex items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Document Unavailable</h1>
          <p className="text-white/50 text-sm mb-6">{error}</p>
          <a href="/" className="text-accent text-sm hover:underline">← Back to AuditBaZe</a>
        </motion.div>
      </div>
    );
  }

  if (!data) return null;

  const { file, permission, preview_url, expires_at } = data;
  const expiresDate = new Date(expires_at);
  const timeLeft = Math.max(0, Math.ceil((expiresDate.getTime() - Date.now()) / 3600000));

  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(222,47%,8%)] via-[hsl(222,47%,13%)] to-[hsl(220,45%,18%)]">
      {/* Header */}
      <header className="border-b border-white/[0.06] bg-white/[0.02] backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-accent/15">
              <FileText className="w-5 h-5 text-accent" />
            </div>
            <span className="text-lg font-bold text-white">AuditBaZe</span>
          </div>
          <div className="flex items-center gap-2 text-white/30 text-xs">
            <Shield className="w-3.5 h-3.5 text-accent/60" />
            Secure Document Viewer
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main preview area */}
          <div className="lg:col-span-2">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl overflow-hidden">
              {isPreviewable(file.mime_type) && preview_url ? (
                <div className="aspect-[4/3] bg-black/20">
                  {file.mime_type?.includes("pdf") ? (
                    <iframe src={preview_url} className="w-full h-full" title={file.file_name} />
                  ) : (
                    <img src={preview_url} alt={file.file_name} className="w-full h-full object-contain" />
                  )}
                </div>
              ) : (
                <div className="aspect-[4/3] flex flex-col items-center justify-center bg-white/[0.02]">
                  <span className="text-6xl mb-4">{getFileIcon(file.mime_type)}</span>
                  <p className="text-white/50 text-sm">Preview not available for this file type</p>
                  <p className="text-white/30 text-xs mt-1">{file.mime_type || "Unknown type"}</p>
                </div>
              )}
            </motion.div>
          </div>

          {/* Info sidebar */}
          <div className="space-y-4">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6">
              <div className="flex items-start gap-3 mb-6">
                <div className="p-3 rounded-xl bg-accent/10 flex-shrink-0">
                  <FileText className="w-6 h-6 text-accent" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold text-white leading-tight break-words">{file.file_name}</h1>
                  <p className="text-white/40 text-xs mt-1">{file.category}</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-sm">
                  <Building2 className="w-4 h-4 text-white/30 flex-shrink-0" />
                  <span className="text-white/60">{file.business_name}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="w-4 h-4 text-white/30 flex-shrink-0" />
                  <span className="text-white/60">{new Date(file.uploaded_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <FileText className="w-4 h-4 text-white/30 flex-shrink-0" />
                  <span className="text-white/60">{formatSize(file.file_size)}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Clock className="w-4 h-4 text-white/30 flex-shrink-0" />
                  <span className="text-white/60">Expires in {timeLeft}h</span>
                </div>
              </div>

              {permission === "download" ? (
                <Button onClick={handleDownload} disabled={downloading}
                  className="w-full h-12 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold shadow-lg shadow-accent/20">
                  {downloading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Download className="w-4 h-4 mr-2" />}
                  Download Original
                </Button>
              ) : (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                  <Eye className="w-4 h-4 text-accent" />
                  <span className="text-white/50 text-xs">View-only access. Download not permitted.</span>
                </div>
              )}
            </motion.div>

            {/* Security info */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-accent" />
                <h3 className="text-sm font-semibold text-white">Security Notice</h3>
              </div>
              <ul className="space-y-2 text-xs text-white/40">
                <li>• This link is unique and will expire</li>
                <li>• All access is logged for security</li>
                <li>• Do not share this link with others</li>
                <li>• Protected by 256-bit encryption</li>
              </ul>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentViewer;
