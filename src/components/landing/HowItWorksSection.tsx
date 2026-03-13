import { motion } from "framer-motion";
import { UserPlus, UploadCloud, Activity, Share2, Monitor } from "lucide-react";

const steps = [
  { icon: UserPlus, step: "01", title: "Add Clients", desc: "Register your clients and create their business profiles in the system." },
  { icon: UploadCloud, step: "02", title: "Upload Documents", desc: "Upload and organize documents by client, business, and category with auto-folder structure." },
  { icon: Activity, step: "03", title: "Track Compliance", desc: "Monitor GST, ITR, TDS, and other compliance deadlines with automated status updates." },
  { icon: Share2, step: "04", title: "Share Securely", desc: "Generate secure links to share documents via WhatsApp or Email with expiry controls." },
  { icon: Monitor, step: "05", title: "Client Portal", desc: "Clients access their own portal to view documents, track compliance, and stay informed." },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-28 relative overflow-hidden bg-gradient-to-b from-background via-secondary/20 to-background">
      <div className="container px-4 md:px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.6 }} className="text-center mb-20">
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-5">
            How It Works
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground tracking-tight">
            From Setup to <span className="text-accent">Client Access</span> in Minutes
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto mt-4">
            A simple 5-step workflow that connects your entire practice.
          </p>
        </motion.div>

        <div className="max-w-5xl mx-auto relative">
          {/* Connector line */}
          <div className="hidden md:block absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-transparent via-border to-transparent" />

          <div className="space-y-12 md:space-y-0">
            {steps.map((s, i) => {
              const isLeft = i % 2 === 0;
              return (
                <motion.div key={s.step}
                  initial={{ opacity: 0, x: isLeft ? -40 : 40 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  className={`relative md:flex items-center gap-8 md:mb-16 ${isLeft ? "md:flex-row" : "md:flex-row-reverse"}`}>
                  
                  {/* Content */}
                  <div className={`flex-1 ${isLeft ? "md:text-right" : "md:text-left"}`}>
                    <div className={`bg-card rounded-2xl p-6 border border-border/60 hover:border-accent/30 hover:shadow-lg transition-all duration-300 inline-block max-w-sm ${isLeft ? "md:ml-auto" : ""}`}>
                      <div className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-bold tracking-widest uppercase mb-3">
                        Step {s.step}
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">{s.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
                    </div>
                  </div>

                  {/* Center node */}
                  <div className="hidden md:flex w-14 h-14 rounded-2xl bg-card border-2 border-accent/30 items-center justify-center z-10 shadow-lg shadow-accent/[0.08] flex-shrink-0">
                    <s.icon className="w-6 h-6 text-accent" />
                  </div>

                  {/* Spacer */}
                  <div className="flex-1 hidden md:block" />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
