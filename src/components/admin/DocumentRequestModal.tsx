import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Mail, MessageCircle, Send, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import type { Client, Business, DocumentSubfolder } from "@/lib/supabase-types";

const DOC_TYPES = [
  "GST Certificate",
  "PAN Card",
  "ITR Filing",
  "Bank Statement",
  "Aadhaar Card",
  "Incorporation Certificate",
  "PT Certificate",
  "TDS Return",
  "DSC Certificate",
  "Other",
];

interface DocumentRequestModalProps {
  open: boolean;
  onClose: () => void;
  clients: Client[];
  businesses: Business[];
  selectedClient?: Client | null;
  selectedBusiness?: Business | null;
  selectedSubfolder?: DocumentSubfolder | null;
  onRefresh: () => void;
}

const DocumentRequestModal = ({
  open,
  onClose,
  clients,
  businesses,
  selectedClient,
  selectedBusiness,
  selectedSubfolder,
  onRefresh,
}: DocumentRequestModalProps) => {
  const { user } = useAuth();
  const [clientId, setClientId] = useState(selectedClient?.id || "");
  const [businessId, setBusinessId] = useState(selectedBusiness?.id || "");
  const [docType, setDocType] = useState(selectedSubfolder?.subfolder_name || "");
  const [customDocType, setCustomDocType] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [sendWhatsApp, setSendWhatsApp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (selectedClient) setClientId(selectedClient.id);
    if (selectedBusiness) setBusinessId(selectedBusiness.id);
    if (selectedSubfolder) setDocType(selectedSubfolder.subfolder_name);
  }, [selectedClient, selectedBusiness, selectedSubfolder]);

  // Auto-fill email when client changes
  useEffect(() => {
    if (clientId) {
      const client = clients.find((c) => c.id === clientId);
      if (client?.email) setEmail(client.email);
    }
  }, [clientId, clients]);

  const clientBusinesses = useMemo(
    () => businesses.filter((b) => b.client_id === clientId && !b.deleted_at),
    [businesses, clientId]
  );

  const handleSubmit = async () => {
    const documentName = docType === "Other" ? customDocType : docType;
    if (!clientId || !documentName) {
      toast.error("Please select a client and document type");
      return;
    }
    if (!sendEmail && !sendWhatsApp) {
      toast.error("Please select at least one delivery method");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("document-request", {
        body: {
          client_id: clientId,
          business_id: businessId || null,
          subfolder_id: selectedSubfolder?.id || null,
          document_name: documentName,
          requested_by: user?.id,
          notes: message || null,
          send_email: sendEmail,
          send_whatsapp: sendWhatsApp,
          email: email || null,
          document_type: docType,
        },
      });
      if (error) throw error;

      // Send WhatsApp if enabled
      if (sendWhatsApp) {
        const client = clients.find((c) => c.id === clientId);
        const biz = businesses.find((b) => b.id === businessId);
        const phone = client?.phone?.replace(/\D/g, "") || "";
        if (phone) {
          const waText = encodeURIComponent(
            `Hello,\n\nWe request you to upload the following document.\n\nBusiness: ${biz?.business_name || "N/A"}\nRequested Document: ${documentName}\n${message ? `\nMessage: ${message}` : ""}\n\nPlease login to the portal to upload.\n\nThank you.`
          );
          window.open(`https://wa.me/${phone}?text=${waText}`, "_blank");
        } else {
          toast.info("No phone number found for WhatsApp");
        }
      }

      toast.success(`Document request sent to ${data?.client_name || "client"}`);
      onClose();
      onRefresh();
    } catch (err: any) {
      toast.error("Request failed: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg mx-4 bg-card rounded-2xl border border-border shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Request Document</h3>
                <p className="text-xs text-muted-foreground">Send a document request to a client</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            {/* Client */}
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Client</Label>
              <select
                value={clientId}
                onChange={(e) => { setClientId(e.target.value); setBusinessId(""); }}
                className="mt-1.5 w-full h-10 px-3 rounded-lg bg-muted/60 border border-border text-sm text-foreground"
              >
                <option value="">Select client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.client_name}</option>
                ))}
              </select>
            </div>

            {/* Business */}
            {clientBusinesses.length > 0 && (
              <div>
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Business (Optional)</Label>
                <select
                  value={businessId}
                  onChange={(e) => setBusinessId(e.target.value)}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg bg-muted/60 border border-border text-sm text-foreground"
                >
                  <option value="">All businesses</option>
                  {clientBusinesses.map((b) => (
                    <option key={b.id} value={b.id}>{b.business_name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Document Type */}
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Document Type</Label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="mt-1.5 w-full h-10 px-3 rounded-lg bg-muted/60 border border-border text-sm text-foreground"
              >
                <option value="">Select type...</option>
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              {docType === "Other" && (
                <Input
                  placeholder="Enter document name..."
                  value={customDocType}
                  onChange={(e) => setCustomDocType(e.target.value)}
                  className="mt-2"
                />
              )}
            </div>

            {/* Message */}
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Message (Optional)</Label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Please upload the latest document..."
                rows={3}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-muted/60 border border-border text-sm text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Email */}
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Send To Email</Label>
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                className="mt-1.5"
              />
            </div>

            {/* Delivery methods */}
            <div>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Send Via</Label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={sendEmail} onCheckedChange={(v) => setSendEmail(!!v)} />
                  <Mail className="w-4 h-4 text-primary" />
                  <span className="text-sm text-foreground">Email</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={sendWhatsApp} onCheckedChange={(v) => setSendWhatsApp(!!v)} />
                  <MessageCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-foreground">WhatsApp</span>
                </label>
              </div>
            </div>

            {/* Submit */}
            <Button
              onClick={handleSubmit}
              disabled={submitting || !clientId || (!docType || (docType === "Other" && !customDocType))}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-11"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Send Request
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DocumentRequestModal;
