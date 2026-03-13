import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, X, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ComplianceMatch {
  id: string;
  compliance_type: string;
  next_due_date: string | null;
  expiry_date?: string | null;
  clientName: string;
}

interface ComplianceUploadPopupProps {
  open: boolean;
  match: ComplianceMatch | null;
  onMarkCompleted: (id: string, documentName: string) => void;
  onDismiss: () => void;
  uploadedFileName: string;
}

const ComplianceUploadPopup = ({ open, match, onMarkCompleted, onDismiss, uploadedFileName }: ComplianceUploadPopupProps) => {
  if (!match) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-card rounded-2xl border border-border/60 w-full max-w-md"
          >
            <div className="flex items-center gap-3 px-6 py-4 border-b border-border/50">
              <AlertTriangle className="w-5 h-5 text-warning" />
              <h2 className="text-[15px] font-semibold text-foreground">Active Compliance Task Found</h2>
              <button onClick={onDismiss} className="ml-auto p-1.5 rounded-lg hover:bg-secondary">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <div className="px-6 py-5">
              <p className="text-[13px] text-muted-foreground mb-4">
                There is an active compliance task related to this document.
              </p>
              <div className="space-y-2 bg-secondary/50 rounded-xl p-4 mb-5">
                <div className="flex justify-between">
                  <span className="text-[12px] text-muted-foreground">Client</span>
                  <span className="text-[12px] font-medium text-foreground">{match.clientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[12px] text-muted-foreground">Compliance Task</span>
                  <span className="text-[12px] font-medium text-foreground">{match.compliance_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[12px] text-muted-foreground">Due Date</span>
                  <span className="text-[12px] font-medium text-foreground">{match.expiry_date || match.next_due_date || "—"}</span>
                </div>
              </div>
              <p className="text-[13px] font-medium text-foreground mb-4">Is this compliance task completed?</p>
              <div className="flex gap-3">
                <Button
                  onClick={() => onMarkCompleted(match.id, uploadedFileName)}
                  className="flex-1 rounded-xl bg-success text-white hover:bg-success/90"
                >
                  <CheckCircle2 className="w-4 h-4" /> Mark as Completed
                </Button>
                <Button variant="outline" onClick={onDismiss} className="flex-1 rounded-xl">
                  Not Completed
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ComplianceUploadPopup;
