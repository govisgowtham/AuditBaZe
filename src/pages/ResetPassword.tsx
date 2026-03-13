import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, FileText, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { validatePassword } from "@/lib/mock-auth";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [isRecovery, setIsRecovery] = useState(false);

  useEffect(() => {
    // Check for recovery token in URL hash
    const hash = window.location.hash;
    if (hash.includes("type=recovery")) {
      setIsRecovery(true);
    }
    // Also listen for auth events
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const validation = validatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validation.isValid) { setError("Password does not meet all requirements"); return; }
    if (password !== confirmPassword) { setError("Passwords do not match"); return; }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2500);
    } catch (err: any) {
      setError(err.message || "Failed to update password");
    } finally {
      setIsLoading(false);
    }
  };

  const rules = [
    { key: "minLength", label: "At least 8 characters", met: validation.minLength },
    { key: "uppercase", label: "One uppercase letter", met: validation.uppercase },
    { key: "lowercase", label: "One lowercase letter", met: validation.lowercase },
    { key: "number", label: "One number", met: validation.number },
    { key: "special", label: "One special character", met: validation.special },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(222,47%,11%)] p-6 relative">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px]" />
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-[120px]" />
      <div className="w-full max-w-md relative z-10">
        <Link to="/login" className="inline-flex items-center gap-2 text-white/40 hover:text-white/70 mb-8 transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" />Back to Login
        </Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-2xl p-8 shadow-2xl">
          <div className="flex justify-center mb-6">
            <div className="p-3 rounded-2xl bg-accent/10 border border-accent/20">
              <FileText className="w-6 h-6 text-accent" />
            </div>
          </div>
          {!success ? (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-extrabold text-white mb-2 tracking-tight">Reset Password</h1>
                <p className="text-white/40 text-sm">Create a strong new password for your account.</p>
              </div>
              {error && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 mb-6">
                  <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                  <p className="text-xs text-destructive/90">{error}</p>
                </motion.div>
              )}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-white/60 text-xs font-medium uppercase tracking-wider">New Password</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 group-focus-within:text-accent transition-colors" />
                    <input type={showPassword ? "text" : "password"} placeholder="Enter new password" value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(""); }}
                      className="w-full h-12 pl-11 pr-12 rounded-xl bg-white/[0.06] border border-white/10 text-white placeholder:text-white/25 text-sm focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30 transition-all" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {password && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="grid grid-cols-2 gap-2">
                    {rules.map((rule) => (
                      <div key={rule.key} className="flex items-center gap-1.5">
                        {rule.met ? <Check className="w-3 h-3 text-accent" /> : <X className="w-3 h-3 text-white/20" />}
                        <span className={`text-[11px] ${rule.met ? "text-accent/80" : "text-white/30"}`}>{rule.label}</span>
                      </div>
                    ))}
                  </motion.div>
                )}
                <div className="space-y-2">
                  <label className="text-white/60 text-xs font-medium uppercase tracking-wider">Confirm Password</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 group-focus-within:text-accent transition-colors" />
                    <input type={showConfirm ? "text" : "password"} placeholder="Confirm new password" value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
                      className={`w-full h-12 pl-11 pr-12 rounded-xl bg-white/[0.06] border text-white placeholder:text-white/25 text-sm focus:outline-none focus:ring-1 transition-all ${
                        confirmPassword && confirmPassword !== password ? "border-destructive/50 focus:border-destructive/70 focus:ring-destructive/30" : "border-white/10 focus:border-accent/50 focus:ring-accent/30"
                      }`} />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {confirmPassword && confirmPassword !== password && (
                    <p className="text-destructive text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-3 h-3" />Passwords do not match
                    </p>
                  )}
                </div>
                <div className="flex gap-3">
                  <Link to="/login" className="flex-1">
                    <Button type="button" variant="outline" className="w-full h-12 rounded-xl border-white/10 text-white/60 hover:bg-white/5 hover:text-white">Cancel</Button>
                  </Link>
                  <Button type="submit" disabled={isLoading || !validation.isValid || password !== confirmPassword}
                    className="flex-1 h-12 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold text-sm shadow-lg shadow-accent/20 disabled:opacity-40">
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Change Password"}
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-8 h-8 text-accent" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Password Changed!</h2>
              <p className="text-white/40 text-sm">Redirecting to login...</p>
              <motion.div initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 2 }} className="h-0.5 bg-accent/50 rounded-full mt-6 max-w-[180px] mx-auto" />
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ResetPassword;
