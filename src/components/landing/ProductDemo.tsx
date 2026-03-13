import { motion } from "framer-motion";
import { FileText, Users, FolderOpen, CheckCircle2, Shield, BarChart3, Bell, Settings } from "lucide-react";

const ProductDemo = () => {
  return (
    <section className="py-28 bg-background relative overflow-hidden">
      <div className="absolute top-0 left-0 w-[400px] h-[400px] bg-accent/[0.03] rounded-full blur-[120px]" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-primary/[0.04] rounded-full blur-[120px]" />

      <div className="container px-4 md:px-6 relative">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.6 }} className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-sm font-medium mb-5">
            Platform Preview
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground tracking-tight mb-4">
            A Dashboard Built for <span className="text-accent">CA Professionals</span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Three dedicated portals — Admin, Employee, and Client — each tailored for its role.
          </p>
        </motion.div>

        {/* Animated Dashboard Mockup */}
        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="max-w-4xl mx-auto">
          <div className="rounded-2xl border border-border/60 bg-card shadow-2xl overflow-hidden">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 bg-muted/50 border-b border-border/60">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-destructive/40" />
                <div className="w-3 h-3 rounded-full bg-warning/40" />
                <div className="w-3 h-3 rounded-full bg-success/40" />
              </div>
              <div className="flex-1 mx-4">
                <div className="bg-background/80 rounded-lg px-4 py-1.5 text-xs text-muted-foreground text-center max-w-xs mx-auto border border-border/40">
                  cadocvault.com/admin
                </div>
              </div>
            </div>

            {/* Dashboard content */}
            <div className="flex min-h-[400px]">
              {/* Sidebar */}
              <div className="w-48 bg-[hsl(195,76%,18%)] p-4 hidden md:block flex-shrink-0">
                <div className="flex items-center gap-2 mb-8">
                  <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                    <FileText className="w-4 h-4 text-white/70" />
                  </div>
                  <span className="text-sm font-bold text-white/90">AuditBaZe</span>
                </div>
                <div className="space-y-1">
                  {[
                    { icon: BarChart3, label: "Dashboard", active: true },
                    { icon: Users, label: "Clients", active: false },
                    { icon: FolderOpen, label: "Documents", active: false },
                    { icon: CheckCircle2, label: "Compliance", active: false },
                    { icon: Shield, label: "Permissions", active: false },
                    { icon: Settings, label: "Settings", active: false },
                  ].map((item) => (
                    <div key={item.label}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
                        item.active ? "bg-white/10 text-white" : "text-white/40"}`}>
                      <item.icon className="w-3.5 h-3.5" />
                      {item.label}
                    </div>
                  ))}
                </div>
              </div>

              {/* Main content */}
              <div className="flex-1 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                      transition={{ delay: 0.5 }}>
                      <h3 className="text-lg font-bold text-foreground">Welcome back, Admin 👋</h3>
                      <p className="text-xs text-muted-foreground">Here's your practice overview</p>
                    </motion.div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                      <Bell className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </div>

                {/* Stats cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                  {[
                    { label: "Total Clients", value: "24", color: "text-accent" },
                    { label: "Businesses", value: "38", color: "text-primary" },
                    { label: "Compliance Health", value: "87%", color: "text-success" },
                    { label: "Pending Docs", value: "5", color: "text-warning" },
                  ].map((stat, i) => (
                    <motion.div key={stat.label}
                      initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                      className="p-4 rounded-xl bg-muted/40 border border-border/40">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                      <p className={`text-2xl font-bold ${stat.color} mt-1`}>{stat.value}</p>
                    </motion.div>
                  ))}
                </div>

                {/* Activity bars */}
                <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                  transition={{ delay: 0.9 }} className="space-y-2">
                  {[85, 60, 95, 45].map((w, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-20 text-[10px] text-muted-foreground truncate">
                        {["GST Returns", "ITR Filing", "TDS", "ROC"][i]}
                      </div>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <motion.div initial={{ width: 0 }} whileInView={{ width: `${w}%` }} viewport={{ once: true }}
                          transition={{ delay: 1 + i * 0.15, duration: 0.8 }}
                          className={`h-full rounded-full ${w >= 80 ? "bg-success" : w >= 50 ? "bg-accent" : "bg-warning"}`} />
                      </div>
                      <span className="text-[10px] text-muted-foreground w-8">{w}%</span>
                    </div>
                  ))}
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ProductDemo;
