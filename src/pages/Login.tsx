import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Mail, Loader2, KeyRound, AlertCircle, Shield, FileText,
  BarChart3, Lock as LockIcon, Eye, EyeOff,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";

const Login = () => {
  const navigate = useNavigate();
  const { user, profile, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [magicLinkLoading, setMagicLinkLoading] = useState(false);

  useEffect(() => {
    if (!loading && user && profile) {
      const dashboardMap: Record<string, string> = { admin: "/admin", employee: "/employee", client: "/client" };
      navigate(dashboardMap[profile.role] || "/admin", { replace: true });
    }
  }, [user, profile, loading, navigate]);

  if (!loading && user && profile) return null;

  const validate = (): boolean => {
    let valid = true;
    setEmailError("");
    setPasswordError("");
    setError("");

    if (!email.trim()) {
      setEmailError("Email address is required");
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Please enter a valid email address");
      valid = false;
    }

    if (!password.trim()) {
      setPasswordError("Password is required");
      valid = false;
    }

    return valid;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setError("");
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        if (signInError.message.includes("Invalid login credentials")) {
          setError("Invalid email or password. Please check your credentials.");
        } else if (signInError.message.includes("Email not confirmed")) {
          setError("Please verify your email address before signing in.");
        } else {
          setError(signInError.message);
        }
      }
      // On success, the auth state listener in AuthProvider will redirect
    } catch (err: any) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleMagicLink = async () => {
    setEmailError("");
    setError("");
    if (!email.trim()) {
      setEmailError("Enter your email to receive a magic link");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Please enter a valid email address");
      return;
    }

    setMagicLinkLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      setMagicLinkSent(true);
    } catch (err: any) {
      setError(err.message || "Failed to send magic link");
    } finally {
      setMagicLinkLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-[hsl(220,24%,97%)] via-[hsl(210,30%,95%)] to-[hsl(207,30%,92%)]">
      {/* Left Branding Panel */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] relative overflow-hidden bg-gradient-to-br from-[hsl(195,76%,14%)] via-[hsl(195,76%,18%)] to-[hsl(207,69%,25%)]">
        <div className="absolute inset-0 opacity-[0.04]">
          <svg className="w-full h-full" viewBox="0 0 800 800" preserveAspectRatio="none">
            {[100, 200, 300, 400, 500, 600, 700].map((x) => (
              <line key={`v${x}`} x1={x} y1="0" x2={x} y2="800" stroke="white" strokeWidth="0.5" />
            ))}
            {[100, 200, 300, 400, 500, 600, 700].map((y) => (
              <line key={`h${y}`} x1="0" y1={y} x2="800" y2={y} stroke="white" strokeWidth="0.5" />
            ))}
          </svg>
        </div>
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-[hsl(207,69%,39%)]/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/3 right-1/4 w-56 h-56 bg-[hsl(199,80%,60%)]/8 rounded-full blur-[80px]" />

        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-12 w-full">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">AuditBaZe</span>
          </motion.div>

          <div className="max-w-sm">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <h2 className="text-3xl xl:text-4xl font-extrabold text-white leading-tight mb-4">
                Secure Compliance<br />Management Platform
              </h2>
              <p className="text-white/40 text-sm leading-relaxed mb-8">
                Enterprise-grade document vault for chartered accountants with role-based access control and end-to-end encryption.
              </p>
              <div className="space-y-3">
                {[
                  { icon: Shield, label: "Enterprise Security", desc: "256-bit AES encryption" },
                  { icon: KeyRound, label: "Role-Based Access", desc: "Granular permission control" },
                  { icon: BarChart3, label: "Compliance Tracking", desc: "Automated deadline monitoring" },
                ].map(({ icon: Icon, label, desc }, i) => (
                  <motion.div key={label} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08]">
                    <div className="p-2 rounded-lg bg-white/10"><Icon className="w-4 h-4 text-white/70" /></div>
                    <div>
                      <span className="text-sm font-semibold text-white/80">{label}</span>
                      <p className="text-[11px] text-white/30">{desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="text-white/20 text-xs">
            © 2026 AuditBaZe · Enterprise Document Security
          </motion.div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-12 min-h-screen">
        <div className="w-full max-w-[420px]">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="p-2 rounded-xl bg-primary/10 border border-primary/20">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <span className="text-lg font-bold text-foreground">AuditBaZe</span>
          </div>

          <AnimatePresence mode="wait">
            {magicLinkSent ? (
              <motion.div key="magic-sent" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="bg-card rounded-2xl border border-border/80 p-6 sm:p-8 shadow-lg text-center">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-green-500/10 border border-green-500/20 mb-5">
                    <Mail className="w-6 h-6 text-green-600" />
                  </div>
                  <h2 className="text-xl font-extrabold text-foreground mb-2">Check Your Email</h2>
                  <p className="text-muted-foreground text-sm mb-4">
                    We sent a magic login link to <span className="text-foreground font-medium">{email}</span>. Click the link to sign in.
                  </p>
                  <p className="text-muted-foreground/60 text-xs mb-6">
                    The link will expire in 1 hour. Check your spam folder if you don't see it.
                  </p>
                  <Button variant="outline" onClick={() => setMagicLinkSent(false)} className="w-full rounded-xl">
                    Back to Login
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="login" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.35 }}>
                <div className="bg-card rounded-2xl border border-border/80 p-6 sm:p-8 shadow-lg">
                  <div className="text-center mb-6">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/8 border border-primary/15 mb-4">
                      <Shield className="w-3 h-3 text-primary" />
                      <span className="text-[10px] font-semibold tracking-widest uppercase text-primary">Secure Portal</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-1.5 tracking-tight">Welcome Back</h1>
                    <p className="text-muted-foreground text-sm">Sign in with your credentials</p>
                  </div>

                  {error && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-destructive/8 border border-destructive/15 mb-5">
                      <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-destructive/90 leading-relaxed">{error}</p>
                    </motion.div>
                  )}

                  <form onSubmit={handleLogin} className="space-y-4">
                    {/* Email */}
                    <div className="space-y-1.5">
                      <label className="text-foreground/70 text-xs font-medium">Email Address</label>
                      <div className="relative group">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <input type="email" placeholder="you@company.com" value={email}
                          onChange={(e) => { setEmail(e.target.value); setEmailError(""); setError(""); }}
                          className={`w-full h-11 pl-10 pr-4 rounded-xl bg-muted/50 border text-foreground placeholder:text-muted-foreground/50 text-sm focus:outline-none focus:ring-2 transition-all ${
                            emailError ? "border-destructive/50 focus:ring-destructive/20" : "border-border focus:border-primary/50 focus:ring-primary/15 focus:bg-card"
                          }`} />
                      </div>
                      {emailError && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-destructive text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3" />{emailError}</motion.p>}
                    </div>

                    {/* Password */}
                    <div className="space-y-1.5">
                      <label className="text-foreground/70 text-xs font-medium">Password</label>
                      <div className="relative group">
                        <LockIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <input type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password}
                          onChange={(e) => { setPassword(e.target.value); setPasswordError(""); setError(""); }}
                          className={`w-full h-11 pl-10 pr-11 rounded-xl bg-muted/50 border text-foreground placeholder:text-muted-foreground/50 text-sm focus:outline-none focus:ring-2 transition-all ${
                            passwordError ? "border-destructive/50 focus:ring-destructive/20" : "border-border focus:border-primary/50 focus:ring-primary/15 focus:bg-card"
                          }`} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {passwordError && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-destructive text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3" />{passwordError}</motion.p>}
                    </div>

                    {/* Forgot Password */}
                    <div className="flex justify-end">
                      <button type="button" onClick={() => navigate("/forgot-password")}
                        className="text-xs text-primary hover:text-primary/80 font-medium transition-colors">
                        Forgot Password?
                      </button>
                    </div>

                    {/* Login Button */}
                    <Button type="submit" disabled={isLoading}
                      className="w-full h-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-sm transition-all duration-200 shadow-md hover:shadow-lg">
                      {isLoading ? (
                        <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Signing in...</span>
                      ) : (
                        <span className="flex items-center gap-2"><KeyRound className="w-4 h-4" />Sign In</span>
                      )}
                    </Button>
                  </form>

                  {/* Divider */}
                  <div className="flex items-center gap-3 my-5">
                    <div className="flex-1 h-px bg-border/60" />
                    <span className="text-[11px] text-muted-foreground/50 uppercase tracking-wider">or</span>
                    <div className="flex-1 h-px bg-border/60" />
                  </div>

                  {/* Magic Link Alternative */}
                  <Button type="button" variant="outline" disabled={magicLinkLoading} onClick={handleMagicLink}
                    className="w-full h-10 rounded-xl text-sm font-medium">
                    {magicLinkLoading ? (
                      <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Sending...</span>
                    ) : (
                      <span className="flex items-center gap-2"><Mail className="w-4 h-4" />Send Magic Link</span>
                    )}
                  </Button>

                  <div className="mt-6 pt-5 border-t border-border/50">
                    <p className="text-center text-muted-foreground/50 text-[11px]">Protected by 256-bit encryption · SOC 2 Compliant</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Login;
