import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Compliance, DocumentSubfolder, DocumentFile } from "@/lib/supabase-types";

interface SmartAlertDialogProps {
  compliance: Compliance[];
  subfolders: DocumentSubfolder[];
  files: DocumentFile[];
  onNavigateCompliance: () => void;
}

const SmartAlertDialog = ({ compliance, subfolders, files, onNavigateCompliance }: SmartAlertDialogProps) => {
  const [show, setShow] = useState(false);
  const [checked, setChecked] = useState(false);

  const overdueCount = compliance.filter((c) => c.status === "Overdue").length;
  const dueSoonCount = compliance.filter((c) => c.status === "Due Soon").length;

  const missingDocCount = subfolders.filter((sf) => {
    if (!sf.is_required) return false;
    const activeFiles = files.filter((f) => f.subfolder_id === sf.id && !f.deleted_at);
    return activeFiles.length === 0;
  }).length;

  const hasAlerts = overdueCount > 0 || dueSoonCount > 0 || missingDocCount > 0;

  useEffect(() => {
    if (checked || !hasAlerts) return;
    setChecked(true);

    const checkAlert = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const today = new Date().toISOString().split("T")[0];
        const { data } = await (supabase as any)
          .from("alert_logs")
          .select("id")
          .eq("user_id", user.id)
          .eq("alert_date", today)
          .maybeSingle();

        if (!data) {
          setShow(true);
          await (supabase as any).from("alert_logs").insert({ user_id: user.id, alert_date: today });
        }
      } catch {
        // Silently fail — don't block the app
      }
    };

    checkAlert();
  }, [checked, hasAlerts]);

  if (!show) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-destructive/5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              <h2 className="text-lg font-semibold text-foreground">Compliance Attention Required</h2>
            </div>
            <button onClick={() => setShow(false)} className="p-2 rounded-lg hover:bg-secondary">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {overdueCount > 0 && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-destructive/5 border border-destructive/10">
                <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <span className="text-sm font-bold text-destructive">{overdueCount}</span>
                </div>
                <p className="text-[13px] text-foreground">Compliance items are <span className="font-semibold text-destructive">Overdue</span></p>
              </div>
            )}
            {dueSoonCount > 0 && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-warning/5 border border-warning/10">
                <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center">
                  <span className="text-sm font-bold text-warning">{dueSoonCount}</span>
                </div>
                <p className="text-[13px] text-foreground">Compliance items are <span className="font-semibold text-warning">Due Soon</span></p>
              </div>
            )}
            {missingDocCount > 0 && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-accent/5 border border-accent/10">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <span className="text-sm font-bold text-accent">{missingDocCount}</span>
                </div>
                <p className="text-[13px] text-foreground">Required document folders are <span className="font-semibold text-accent">missing files</span></p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 px-6 py-4 border-t border-border">
            <Button variant="outline" onClick={() => setShow(false)} className="flex-1 rounded-xl">Dismiss</Button>
            <Button
              onClick={() => { setShow(false); onNavigateCompliance(); }}
              className="flex-1 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
            >
              View Compliance
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SmartAlertDialog;
