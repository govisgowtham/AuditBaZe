import { motion } from "framer-motion";
import { Construction, type LucideIcon } from "lucide-react";

interface ModuleStubProps {
  title: string;
  description: string;
  icon: LucideIcon;
  features?: string[];
}

const ModuleStub = ({ title, description, icon: Icon, features }: ModuleStubProps) => (
  <div className="px-6 lg:px-8 py-6 max-w-[1440px]">
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="w-16 h-16 rounded-[14px] bg-accent/8 flex items-center justify-center mb-6 ring-1 ring-accent/10">
        <Icon className="w-7 h-7 text-accent" />
      </div>
      <h1 className="text-2xl font-bold text-foreground mb-2">{title}</h1>
      <p className="text-muted-foreground text-sm max-w-md mb-6">{description}</p>
      {features && features.length > 0 && (
        <div className="grid grid-cols-2 gap-3 max-w-sm mb-6">
          {features.map((f, i) => (
            <motion.div
              key={f}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              className="px-4 py-2.5 rounded-[10px] bg-card border border-border/60 text-[12px] font-medium text-foreground"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              {f}
            </motion.div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground/60">
        <Construction className="w-3.5 h-3.5" />
        Coming Soon
      </div>
    </motion.div>
  </div>
);

export default ModuleStub;
