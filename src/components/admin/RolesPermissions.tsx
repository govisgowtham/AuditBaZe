import { useState } from "react";
import { motion } from "framer-motion";
import { Shield, Check, X } from "lucide-react";

type Permission = "create" | "edit" | "delete" | "view";
type Module = "Documents" | "Businesses" | "Compliance" | "Tickets";
type Role = "Admin" | "Employee" | "Client";

interface PermissionMatrix {
  [module: string]: {
    [role: string]: {
      [perm: string]: boolean;
    };
  };
}

const modules: Module[] = ["Documents", "Businesses", "Compliance", "Tickets"];
const permissions: Permission[] = ["view", "create", "edit", "delete"];
const roles: Role[] = ["Admin", "Employee", "Client"];

const defaultMatrix: PermissionMatrix = {
  Documents: {
    Admin: { view: true, create: true, edit: true, delete: true },
    Employee: { view: true, create: true, edit: true, delete: false },
    Client: { view: true, create: false, edit: false, delete: false },
  },
  Businesses: {
    Admin: { view: true, create: true, edit: true, delete: true },
    Employee: { view: true, create: false, edit: false, delete: false },
    Client: { view: true, create: false, edit: false, delete: false },
  },
  Compliance: {
    Admin: { view: true, create: true, edit: true, delete: true },
    Employee: { view: true, create: true, edit: true, delete: false },
    Client: { view: true, create: false, edit: false, delete: false },
  },
  Tickets: {
    Admin: { view: true, create: true, edit: true, delete: true },
    Employee: { view: true, create: true, edit: true, delete: false },
    Client: { view: true, create: true, edit: false, delete: false },
  },
};

const roleColor = (r: Role) => {
  switch (r) {
    case "Admin": return "text-primary bg-primary/10";
    case "Employee": return "text-accent bg-accent/10";
    case "Client": return "text-warning bg-warning/10";
  }
};

const RolesPermissions = () => {
  const [matrix, setMatrix] = useState<PermissionMatrix>(defaultMatrix);

  const toggle = (mod: string, role: string, perm: string) => {
    setMatrix((prev) => ({
      ...prev,
      [mod]: {
        ...prev[mod],
        [role]: {
          ...prev[mod][role],
          [perm]: !prev[mod][role][perm],
        },
      },
    }));
  };

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
          <Shield className="w-6 h-6 text-accent" />
          Roles & Permissions
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Configure access control for each role across all modules.</p>
      </motion.div>

      <div className="space-y-6">
        {modules.map((mod, mi) => (
          <motion.div
            key={mod}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: mi * 0.08 }}
            className="bg-card rounded-2xl border border-border/60 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-border/50">
              <h2 className="text-[15px] font-semibold text-foreground">{mod}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground w-40">Permission</th>
                    {roles.map((role) => (
                      <th key={role} className="px-5 py-3 text-center">
                        <span className={`text-[11px] font-semibold px-3 py-1 rounded-full ${roleColor(role)}`}>{role}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {permissions.map((perm) => (
                    <tr key={perm} className="border-b border-border/20 last:border-0">
                      <td className="px-5 py-3 text-[13px] font-medium text-foreground capitalize">{perm}</td>
                      {roles.map((role) => {
                        const isChecked = matrix[mod]?.[role]?.[perm] ?? false;
                        return (
                          <td key={role} className="px-5 py-3 text-center">
                            <button
                              onClick={() => toggle(mod, role, perm)}
                              className={`w-8 h-8 rounded-lg border-2 inline-flex items-center justify-center transition-all duration-200 ${
                                isChecked
                                  ? "bg-accent/10 border-accent/40 text-accent hover:bg-accent/20"
                                  : "bg-secondary/30 border-border/50 text-muted-foreground/30 hover:border-border hover:bg-secondary/60"
                              }`}
                            >
                              {isChecked ? <Check className="w-4 h-4" /> : <X className="w-3.5 h-3.5" />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default RolesPermissions;
