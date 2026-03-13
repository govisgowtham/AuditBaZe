import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Users, Building2, FolderOpen, ClipboardCheck, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface SearchResult {
  id: string;
  type: "client" | "business" | "document" | "compliance";
  title: string;
  subtitle: string;
}

interface GlobalSearchProps {
  onNavigate?: (page: string, context?: any) => void;
}

const typeConfig = {
  client: { icon: Users, color: "text-accent bg-accent/10", label: "Client" },
  business: { icon: Building2, color: "text-primary bg-primary/10", label: "Business" },
  document: { icon: FileText, color: "text-success bg-success/10", label: "Document" },
  compliance: { icon: ClipboardCheck, color: "text-warning bg-warning/10", label: "Compliance" },
};

const GlobalSearch = ({ onNavigate }: GlobalSearchProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  // Click outside
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults([]); return; }
    setLoading(true);
    try {
      const pattern = `%${q}%`;
      const [clients, businesses, docs, comp] = await Promise.all([
        (supabase as any).from("clients").select("id, client_name, email").ilike("client_name", pattern).limit(5),
        (supabase as any).from("businesses").select("id, business_name, business_type").ilike("business_name", pattern).is("deleted_at", null).limit(5),
        (supabase as any).from("document_files").select("id, file_name, status").ilike("file_name", pattern).is("deleted_at", null).limit(5),
        (supabase as any).from("compliance").select("id, compliance_type, status, next_due_date").ilike("compliance_type", pattern).limit(5),
      ]);

      const r: SearchResult[] = [
        ...(clients.data || []).map((c: any) => ({ id: c.id, type: "client" as const, title: c.client_name, subtitle: c.email || "No email" })),
        ...(businesses.data || []).map((b: any) => ({ id: b.id, type: "business" as const, title: b.business_name, subtitle: b.business_type || "Business" })),
        ...(docs.data || []).map((d: any) => ({ id: d.id, type: "document" as const, title: d.file_name, subtitle: d.status })),
        ...(comp.data || []).map((c: any) => ({ id: c.id, type: "compliance" as const, title: c.compliance_type, subtitle: `${c.status} · Due: ${c.next_due_date || "—"}` })),
      ];
      setResults(r);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  const handleSelect = (result: SearchResult) => {
    const pageMap: Record<string, string> = {
      client: "users",
      business: "businesses",
      document: "documents",
      compliance: "compliance",
    };
    onNavigate?.(pageMap[result.type], result);
    setOpen(false);
    setQuery("");
  };

  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {});

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 h-9 px-3 rounded-[10px] bg-muted/60 hover:bg-muted text-muted-foreground text-sm transition-colors w-full max-w-[240px]"
      >
        <Search className="w-4 h-4 flex-shrink-0" />
        <span className="hidden sm:inline truncate">Search...</span>
        <kbd className="hidden md:inline ml-auto text-[10px] font-medium px-1.5 py-0.5 rounded bg-background border border-border text-muted-foreground">⌘K</kbd>
      </button>

      {/* Modal */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[15vh]"
          >
            <motion.div
              ref={containerRef}
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-lg mx-4 bg-card rounded-2xl border border-border shadow-2xl overflow-hidden"
            >
              {/* Search input */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                <Search className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search clients, businesses, documents..."
                  className="flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground"
                />
                {query && (
                  <button onClick={() => setQuery("")} className="p-1 rounded hover:bg-muted">
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
              </div>

              {/* Results */}
              <div className="max-h-[60vh] overflow-y-auto">
                {loading && (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-5 h-5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                  </div>
                )}

                {!loading && query.length >= 2 && results.length === 0 && (
                  <div className="text-center py-8">
                    <Search className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No results found for "{query}"</p>
                  </div>
                )}

                {!loading && Object.entries(grouped).map(([type, items]) => {
                  const config = typeConfig[type as keyof typeof typeConfig];
                  return (
                    <div key={type}>
                      <div className="px-4 py-2 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                        {config.label}s
                      </div>
                      {items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => handleSelect(item)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-muted/60 transition-colors text-left"
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${config.color}`}>
                            <config.icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                            <p className="text-[11px] text-muted-foreground truncate">{item.subtitle}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  );
                })}

                {!loading && query.length < 2 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-muted-foreground">Type at least 2 characters to search</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default GlobalSearch;
