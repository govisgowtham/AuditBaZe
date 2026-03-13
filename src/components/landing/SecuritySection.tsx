import { motion } from "framer-motion";
import { Shield, Lock, KeyRound, Eye, Fingerprint, Server } from "lucide-react";

const securityFeatures = [
  { icon: Fingerprint, title: "OTP Verification", desc: "Email-based 6-digit OTP for every login. Two-factor authentication ensures only verified users access the platform." },
  { icon: Lock, title: "Secure Document Sharing", desc: "Generate time-limited, tokenized links for sharing documents. Links expire automatically after access." },
  { icon: Shield, title: "Role-Based Access", desc: "Admin, Employee, and Client roles with granular module-level permissions. Users only see what they're authorized for." },
  { icon: Eye, title: "Complete Audit Trail", desc: "Every login, upload, download, credential access, and share is logged. Full visibility into all actions." },
  { icon: KeyRound, title: "Encrypted Credential Storage", desc: "Client portal credentials stored with encoding. Every view and copy action is logged for security compliance." },
  { icon: Server, title: "Data Isolation", desc: "Employee-to-client assignments and business-level access controls ensure complete data isolation between clients." },
];

const SecuritySection = () => {
  return (
    <section id="security" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(195,76%,12%)] via-[hsl(200,40%,16%)] to-[hsl(210,35%,14%)]" />
      <div className="absolute top-1/2 left-1/4 w-[500px] h-[500px] bg-accent/[0.03] rounded-full blur-[140px]" />

      <div className="container px-4 md:px-6 relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.6 }} className="text-center mb-14">
          <span className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-xs font-semibold tracking-wide uppercase mb-5">
            Security First
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-4">
            Built for Trust & Security
          </h2>
          <p className="text-white/50 max-w-xl mx-auto text-sm">
            Your clients trust you with sensitive financial documents. Every feature is built with security as the foundation.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
          {securityFeatures.map((f, i) => (
            <motion.div key={f.title}
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className="group p-5 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:border-accent/25 hover:bg-white/[0.06] transition-all duration-300">
              <div className="p-2.5 rounded-lg bg-accent/10 inline-flex mb-3 group-hover:scale-110 transition-transform">
                <f.icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-1.5">{f.title}</h3>
              <p className="text-xs text-white/40 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SecuritySection;
