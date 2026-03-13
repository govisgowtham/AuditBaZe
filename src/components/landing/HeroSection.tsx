import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, FolderOpen, CheckCircle2, Users, Building2 } from "lucide-react";
import { Link } from "react-router-dom";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background - warm gradient instead of heavy dark blue */}
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(195,76%,14%)] via-[hsl(200,40%,20%)] to-[hsl(210,35%,16%)]" />
      
      {/* Subtle geometric pattern */}
      <div className="absolute inset-0 opacity-[0.04]"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "40px 40px" }} />

      {/* Accent glow */}
      <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-accent/[0.06] rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/3 w-[400px] h-[400px] bg-[hsl(152,60%,42%)]/[0.04] rounded-full blur-[120px] pointer-events-none" />

      <div className="container relative z-10 px-4 md:px-6 pt-28 pb-24">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left content */}
            <div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.08] border border-white/[0.1] text-white/70 text-xs font-semibold tracking-wide uppercase mb-8">
                  <Shield className="w-3.5 h-3.5 text-accent" />
                  Enterprise Compliance Platform
                </span>
              </motion.div>

              <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }}
                className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.1] mb-6 tracking-tight">
                Compliance &{" "}
                <span className="bg-gradient-to-r from-[hsl(199,80%,60%)] to-[hsl(152,60%,50%)] bg-clip-text text-transparent">
                  Document
                </span>{" "}
                Management for CA Firms
              </motion.h1>

              <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 }}
                className="text-base sm:text-lg text-white/50 max-w-lg mb-10 leading-relaxed">
                Track GST, DSC, GSTR filings, manage secure credentials, and give your clients their own portal — all from one platform.
              </motion.p>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }}
                className="flex flex-col sm:flex-row gap-4 mb-12">
                <Link to="/login">
                  <Button size="xl" className="w-full sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90 shadow-lg shadow-accent/20 font-semibold">
                    Get Started <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button size="xl" variant="outline" className="w-full sm:w-auto border-white/20 bg-white/5 text-white hover:bg-white/10 hover:border-white/30">
                    See How It Works
                  </Button>
                </a>
              </motion.div>

              {/* Trust indicators */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
                className="flex items-center gap-6 text-white/30 text-xs">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-success/60" />256-bit Encryption</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-success/60" />Role-Based Access</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-success/60" />Audit Logging</span>
              </motion.div>
            </div>

            {/* Right - Feature cards */}
            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.3 }}
              className="hidden lg:block">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: FolderOpen, label: "Document Vault", desc: "Organized by client, business, and category", color: "from-accent/20 to-accent/5" },
                  { icon: CheckCircle2, label: "Compliance Tracker", desc: "GST, ITR, DSC with auto-reminders", color: "from-success/20 to-success/5" },
                  { icon: Users, label: "Client Portal", desc: "Self-service access for your clients", color: "from-primary/20 to-primary/5" },
                  { icon: Building2, label: "Multi-Business", desc: "Manage multiple entities per client", color: "from-warning/20 to-warning/5" },
                ].map((item, i) => (
                  <motion.div key={item.label}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.12 }}
                    className={`p-5 rounded-2xl bg-gradient-to-br ${item.color} border border-white/[0.08] backdrop-blur-sm hover:border-white/[0.15] transition-all duration-300 hover:-translate-y-1`}>
                    <item.icon className="w-6 h-6 text-white/70 mb-3" />
                    <h3 className="text-sm font-semibold text-white/90 mb-1">{item.label}</h3>
                    <p className="text-[11px] text-white/40 leading-relaxed">{item.desc}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent pointer-events-none" />
    </section>
  );
};

export default HeroSection;
