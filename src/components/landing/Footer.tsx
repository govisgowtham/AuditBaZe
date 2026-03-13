import { Link } from "react-router-dom";
import { FileText, Mail, Phone, MapPin } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-[hsl(195,76%,10%)] text-white py-16">
      <div className="container px-4 md:px-6">
        <div className="grid md:grid-cols-4 gap-10 mb-12">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="p-2 rounded-lg bg-accent/15">
                <FileText className="w-5 h-5 text-accent" />
              </div>
              <span className="text-lg font-bold">AuditBaZe</span>
            </Link>
            <p className="text-white/40 text-sm leading-relaxed">
              Enterprise-grade compliance and document management platform for Chartered Accountants.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-xs uppercase tracking-[0.15em] text-white/50 mb-4">Product</h4>
            <ul className="space-y-2.5 text-sm">
              {["Features", "Security", "Pricing", "Changelog"].map((item) => (
                <li key={item}>
                  <a href="#" className="text-white/40 hover:text-accent transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-xs uppercase tracking-[0.15em] text-white/50 mb-4">Portals</h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "Admin Portal", link: "/admin" },
                { label: "Employee Portal", link: "/employee" },
                { label: "Client Portal", link: "/client" },
                { label: "Login", link: "/login" },
              ].map((item) => (
                <li key={item.label}>
                  <Link to={item.link} className="text-white/40 hover:text-accent transition-colors">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-xs uppercase tracking-[0.15em] text-white/50 mb-4">Contact</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-3 text-white/40"><Mail className="w-4 h-4 text-accent/50" />support@cadocvault.com</li>
              <li className="flex items-center gap-3 text-white/40"><Phone className="w-4 h-4 text-accent/50" />+91 98765 43210</li>
              <li className="flex items-start gap-3 text-white/40"><MapPin className="w-4 h-4 text-accent/50 flex-shrink-0 mt-0.5" />123 Business Park, Mumbai, MH 400001</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/[0.06] pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-white/25">© {new Date().getFullYear()} AuditBaZe. All rights reserved.</p>
          <div className="flex gap-6 text-xs text-white/25">
            <a href="#" className="hover:text-white/40 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white/40 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white/40 transition-colors">Security</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
