import { motion } from "framer-motion";
import { ShieldCheck, Lock, UploadCloud, Activity, Share2, Eye, Ticket, Receipt, KeyRound } from "lucide-react";

const features = [
  { icon: ShieldCheck, title: "Secure Document Vault", desc: "Upload, organize, and store client documents with encrypted storage. Auto-folder structure by business and category." },
  { icon: Eye, title: "Client Self-Service Portal", desc: "Clients access their own portal to view documents, track compliance status, and download files securely." },
  { icon: Activity, title: "Compliance Tracking", desc: "Automated monitoring of GST, ITR, TDS, PT, and ROC deadlines. Color-coded alerts before anything is overdue." },
  { icon: Lock, title: "Role-Based Access Control", desc: "Admin, Employee, and Client roles with granular module-level permissions. Data isolation enforced at every level." },
  { icon: Share2, title: "Secure Document Sharing", desc: "Generate tokenized links with expiry. Share via WhatsApp or Email. Track who accessed what and when." },
  { icon: UploadCloud, title: "Smart Upload System", desc: "Missing document detection with red-dot indicators. Required vs optional document tracking per business." },
  { icon: KeyRound, title: "Credential Manager", desc: "Securely store GST, MCA, and IT portal login credentials. Every access is logged with a complete audit trail." },
  { icon: Ticket, title: "Ticket & Invoice System", desc: "Track all work performed for clients. Convert completed tickets into professional invoices with one click." },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 bg-background relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-accent/[0.03] rounded-full blur-[120px]" />

      <div className="container px-4 md:px-6 relative">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.6 }} className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-xs font-semibold tracking-wide uppercase mb-5">
            Platform Features
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 tracking-tight">
            Everything Your CA Practice Needs
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Purpose-built modules for document management, compliance tracking, credential storage, and client communication.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((feature, index) => (
            <motion.div key={feature.title}
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.05 }} className="group">
              <div className="h-full bg-card rounded-xl p-5 border border-border/60 hover:border-accent/30 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
                <div className="inline-flex p-2.5 rounded-lg bg-accent/8 text-accent mb-3 group-hover:bg-accent/12 group-hover:scale-110 transition-all">
                  <feature.icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-foreground mb-1.5">{feature.title}</h3>
                <p className="text-muted-foreground text-xs leading-relaxed">{feature.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
