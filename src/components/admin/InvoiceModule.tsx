import { useState, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Receipt, Plus, Eye, X, Printer, MessageCircle, CheckCircle2, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Client, Business } from "@/lib/supabase-types";
import type { TicketRecord } from "./TicketModule";

export interface InvoiceRecord {
  id: string;
  invoice_number: string;
  client_id: string;
  invoice_date: string;
  due_date: string | null;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  status: string;
  notes: string | null;
  company_name: string | null;
  company_address: string | null;
  company_gst: string | null;
  company_pan: string | null;
  created_at: string;
}

export interface InvoiceItemRecord {
  id: string;
  invoice_id: string;
  ticket_id: string | null;
  description: string;
  work_date: string | null;
  amount: number;
}

interface InvoiceModuleProps {
  clients: Client[];
  tickets: TicketRecord[];
  invoices: InvoiceRecord[];
  invoiceItems: InvoiceItemRecord[];
  businesses?: Business[];
  onRefresh: () => void;
}

const InvoiceModule = ({ clients, tickets, invoices, invoiceItems, businesses = [], onRefresh }: InvoiceModuleProps) => {
  const [activeTab, setActiveTab] = useState<"invoices" | "settings">("invoices");
  const [showCreate, setShowCreate] = useState(false);
  const [viewInvoice, setViewInvoice] = useState<InvoiceRecord | null>(null);
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedTickets, setSelectedTickets] = useState<Set<string>>(new Set());
  const [taxRate, setTaxRate] = useState("18");
  const [companyName, setCompanyName] = useState("AuditBaZe");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyGst, setCompanyGst] = useState("");
  const [companyPan, setCompanyPan] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("Payment is due within 30 days of invoice date. Please make payment via bank transfer.");
  const printRef = useRef<HTMLDivElement>(null);

  const getClientName = (id: string) => clients.find((c) => c.id === id)?.client_name || "—";
  const getClient = (id: string) => clients.find((c) => c.id === id);

  const completedTickets = useMemo(() => {
    if (!selectedClient) return [];
    return tickets.filter((t) => t.client_id === selectedClient && t.status === "Completed");
  }, [selectedClient, tickets]);

  const toggleTicket = (id: string) => {
    const next = new Set(selectedTickets);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedTickets(next);
  };

  const subtotal = useMemo(() => {
    return completedTickets.filter((t) => selectedTickets.has(t.id)).reduce((sum, t) => sum + Number(t.amount), 0);
  }, [completedTickets, selectedTickets]);

  const taxAmount = subtotal * (parseFloat(taxRate) / 100);
  const cgst = taxAmount / 2;
  const sgst = taxAmount / 2;
  const total = subtotal + taxAmount;

  const handleGenerate = async () => {
    if (!selectedClient || selectedTickets.size === 0) { toast.error("Select a client and at least one ticket"); return; }
    try {
      const { data: inv, error } = await (supabase as any).from("invoices").insert({
        client_id: selectedClient,
        subtotal, tax_rate: parseFloat(taxRate), tax_amount: taxAmount, total_amount: total,
        company_name: companyName, company_address: companyAddress, company_gst: companyGst, company_pan: companyPan,
        due_date: dueDate || null, notes: paymentNotes || null,
      }).select().single();
      if (error) throw error;

      const items = completedTickets.filter((t) => selectedTickets.has(t.id)).map((t) => ({
        invoice_id: inv.id, ticket_id: t.id, description: t.work_type, work_date: t.work_date, amount: Number(t.amount),
      }));
      const { error: itemErr } = await (supabase as any).from("invoice_items").insert(items);
      if (itemErr) throw itemErr;

      toast.success("Invoice generated: " + inv.invoice_number);
      setShowCreate(false);
      setSelectedTickets(new Set());
      onRefresh();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const handlePrint = () => {
    if (!printRef.current) return;
    const w = window.open("", "", "width=900,height=700");
    if (!w) return;
    w.document.write(`<html><head><title>Invoice</title><style>
      @page{size:A4;margin:15mm}
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Segoe UI','Arial',system-ui,sans-serif;color:#1a1a2e;line-height:1.4}
      table{width:100%;border-collapse:collapse}
    </style></head><body>${printRef.current.innerHTML}</body></html>`);
    w.document.close();
    w.print();
  };

  const handleWhatsAppShare = (inv: InvoiceRecord) => {
    const client = getClient(inv.client_id);
    const phone = client?.phone?.replace(/\D/g, "") || "";
    const message = encodeURIComponent(`Hello ${client?.client_name || ""},\n\nYour invoice ${inv.invoice_number} of ₹${Number(inv.total_amount).toLocaleString()} has been generated.\n\nPlease find the details below:\nInvoice Date: ${inv.invoice_date}\nDue Date: ${inv.due_date || "N/A"}\nTotal: ₹${Number(inv.total_amount).toLocaleString()}\n\nThank you.`);
    const url = phone ? `https://wa.me/${phone}?text=${message}` : `https://wa.me/?text=${message}`;
    window.open(url, "_blank");
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const { error } = await (supabase as any).from("invoices").update({ status }).eq("id", id);
      if (error) throw error;
      toast.success("Invoice status updated");
      setViewInvoice(null);
      onRefresh();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const viewItems = useMemo(() => {
    if (!viewInvoice) return [];
    return invoiceItems.filter((i) => i.invoice_id === viewInvoice.id);
  }, [viewInvoice, invoiceItems]);

  const statusBadge = (status: string) => {
    switch (status) {
      case "Paid": return "bg-success/10 text-success";
      case "Partially Paid": return "bg-warning/10 text-warning";
      default: return "bg-destructive/10 text-destructive";
    }
  };

  // Number to words (Indian format)
  const numberToWords = (num: number): string => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    if (num === 0) return 'Zero';
    const crore = Math.floor(num / 10000000);
    const lakh = Math.floor((num % 10000000) / 100000);
    const thousand = Math.floor((num % 100000) / 1000);
    const hundred = Math.floor((num % 1000) / 100);
    const remainder = Math.floor(num % 100);
    const twoDigit = (n: number) => n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    let result = '';
    if (crore) result += twoDigit(crore) + ' Crore ';
    if (lakh) result += twoDigit(lakh) + ' Lakh ';
    if (thousand) result += twoDigit(thousand) + ' Thousand ';
    if (hundred) result += ones[hundred] + ' Hundred ';
    if (remainder) result += (result ? 'and ' : '') + twoDigit(remainder);
    return result.trim() + ' Rupees Only';
  };

  // Corporate Invoice View
  if (viewInvoice) {
    const client = getClient(viewInvoice.client_id);
    const viewTaxAmount = Number(viewInvoice.tax_amount);
    const viewCgst = viewTaxAmount / 2;
    const viewSgst = viewTaxAmount / 2;
    const halfRate = Number(viewInvoice.tax_rate) / 2;
    const clientBiz = businesses.find((b) => b.client_id === viewInvoice.client_id);
    const fmtNum = (n: number) => Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2 });
    const statusColor = viewInvoice.status === "Paid" ? "#059669" : viewInvoice.status === "Partially Paid" ? "#d97706" : "#dc2626";

    return (
      <div className="px-6 lg:px-8 py-6 max-w-[860px] mx-auto">
        <button onClick={() => setViewInvoice(null)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors">
          <X className="w-4 h-4" />Back to Invoices
        </button>
        <div className="flex flex-wrap gap-2.5 mb-5">
          <Button variant="outline" onClick={handlePrint} className="rounded-xl text-sm gap-2"><Printer className="w-4 h-4" />Print / PDF</Button>
          <Button variant="outline" onClick={() => handleWhatsAppShare(viewInvoice)} className="rounded-xl text-sm text-green-600 hover:bg-green-50 gap-2"><MessageCircle className="w-4 h-4" />WhatsApp</Button>
          <Button variant="outline" onClick={() => handleUpdateStatus(viewInvoice.id, "Paid")} className="rounded-xl text-sm text-success hover:bg-success/10 gap-2"><CheckCircle2 className="w-4 h-4" />Mark Paid</Button>
          <Button variant="outline" onClick={() => handleUpdateStatus(viewInvoice.id, "Partially Paid")} className="rounded-xl text-sm text-warning hover:bg-warning/10">Partially Paid</Button>
        </div>

        <div ref={printRef} style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", color: "#1e293b", background: "#fff" }}>
          {/* HEADER */}
          <div style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)", borderRadius: "12px 12px 0 0", padding: "28px 32px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <p style={{ fontSize: "22px", fontWeight: 800, color: "#fff", letterSpacing: "-0.02em" }}>{viewInvoice.company_name || "AuditBaZe"}</p>
              {viewInvoice.company_address && <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.65)", marginTop: "4px", maxWidth: "300px", lineHeight: 1.5 }}>{viewInvoice.company_address}</p>}
              <div style={{ marginTop: "8px", display: "flex", gap: "16px", flexWrap: "wrap" }}>
                {viewInvoice.company_gst && <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", background: "rgba(255,255,255,0.08)", padding: "3px 10px", borderRadius: "6px" }}>GSTIN: {viewInvoice.company_gst}</span>}
                {viewInvoice.company_pan && <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", background: "rgba(255,255,255,0.08)", padding: "3px 10px", borderRadius: "6px" }}>PAN: {viewInvoice.company_pan}</span>}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: "11px", fontWeight: 600, color: "rgba(255,255,255,0.4)", letterSpacing: "0.12em", textTransform: "uppercase" }}>Tax Invoice</p>
              <p style={{ fontSize: "20px", fontWeight: 800, color: "#38bdf8", marginTop: "2px" }}>{viewInvoice.invoice_number}</p>
              <div style={{ marginTop: "8px", display: "inline-block", padding: "3px 14px", borderRadius: "20px", fontSize: "11px", fontWeight: 700, color: "#fff", background: statusColor }}>{viewInvoice.status}</div>
            </div>
          </div>

          {/* CLIENT + META */}
          <div style={{ background: "#f8fafc", padding: "20px 32px", borderBottom: "1px solid #e2e8f0" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
              <div>
                <p style={{ fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>Billed To</p>
                <p style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>{client?.client_name || "—"}</p>
                {client?.email && <p style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>{client.email}</p>}
                {client?.phone && <p style={{ fontSize: "12px", color: "#64748b" }}>Ph: {client.phone}</p>}
                {clientBiz?.gst_number && <p style={{ fontSize: "11px", color: "#475569", marginTop: "6px" }}><strong>GSTIN:</strong> {clientBiz.gst_number}</p>}
                {clientBiz?.pan_number && <p style={{ fontSize: "11px", color: "#475569" }}><strong>PAN:</strong> {clientBiz.pan_number}</p>}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div style={{ background: "#fff", borderRadius: "8px", padding: "12px 16px", border: "1px solid #e2e8f0" }}>
                  <p style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8", textTransform: "uppercase" }}>Invoice Date</p>
                  <p style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginTop: "4px" }}>{viewInvoice.invoice_date}</p>
                </div>
                <div style={{ background: "#fff", borderRadius: "8px", padding: "12px 16px", border: "1px solid #e2e8f0" }}>
                  <p style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8", textTransform: "uppercase" }}>Due Date</p>
                  <p style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginTop: "4px" }}>{viewInvoice.due_date || "On Receipt"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div style={{ padding: "0 32px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "24px" }}>
              <thead>
                <tr>
                  {["#", "Service", "HSN/SAC", "Qty", "Rate", "Amount"].map((h, i) => (
                    <th key={h} style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: i >= 3 ? (i === 3 ? "center" : "right") : "left", borderBottom: "2px solid #e2e8f0" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {viewItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ padding: "14px 8px", fontSize: "13px", color: "#64748b", borderBottom: "1px solid #f1f5f9", width: "40px" }}>{idx + 1}</td>
                    <td style={{ padding: "14px 8px", fontSize: "13px", fontWeight: 600, color: "#0f172a", borderBottom: "1px solid #f1f5f9" }}>
                      {item.description}
                      {item.work_date && <span style={{ display: "block", fontSize: "11px", color: "#94a3b8", fontWeight: 400, marginTop: "2px" }}>Date: {item.work_date}</span>}
                    </td>
                    <td style={{ padding: "14px 8px", fontSize: "12px", color: "#64748b", textAlign: "center", borderBottom: "1px solid #f1f5f9" }}>998231</td>
                    <td style={{ padding: "14px 8px", fontSize: "13px", color: "#334155", textAlign: "center", borderBottom: "1px solid #f1f5f9" }}>1</td>
                    <td style={{ padding: "14px 8px", fontSize: "13px", color: "#334155", textAlign: "right", borderBottom: "1px solid #f1f5f9" }}>₹{fmtNum(item.amount)}</td>
                    <td style={{ padding: "14px 8px", fontSize: "13px", fontWeight: 700, color: "#0f172a", textAlign: "right", borderBottom: "1px solid #f1f5f9" }}>₹{fmtNum(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* TOTALS */}
          <div style={{ padding: "20px 32px 0", display: "flex", justifyContent: "flex-end" }}>
            <div style={{ width: "280px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: "13px" }}>
                <span style={{ color: "#64748b" }}>Subtotal</span>
                <span style={{ fontWeight: 600, color: "#334155" }}>₹{fmtNum(viewInvoice.subtotal)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: "12px" }}>
                <span style={{ color: "#94a3b8" }}>CGST @{halfRate}%</span>
                <span style={{ color: "#64748b" }}>₹{fmtNum(viewCgst)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: "12px" }}>
                <span style={{ color: "#94a3b8" }}>SGST @{halfRate}%</span>
                <span style={{ color: "#64748b" }}>₹{fmtNum(viewSgst)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0 8px", fontSize: "16px", fontWeight: 800, borderTop: "2px solid #0f172a", marginTop: "8px" }}>
                <span style={{ color: "#0f172a" }}>Total</span>
                <span style={{ color: "#0f172a" }}>₹{fmtNum(viewInvoice.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* AMOUNT IN WORDS */}
          <div style={{ padding: "12px 32px", margin: "16px 32px 0", background: "#f0f9ff", borderRadius: "8px" }}>
            <p style={{ fontSize: "10px", fontWeight: 700, color: "#0369a1", textTransform: "uppercase", letterSpacing: "0.06em" }}>Amount in Words</p>
            <p style={{ fontSize: "13px", fontWeight: 600, color: "#0c4a6e", marginTop: "2px" }}>{numberToWords(Math.round(Number(viewInvoice.total_amount)))}</p>
          </div>

          {/* TAX BREAKDOWN */}
          <div style={{ margin: "20px 32px 0", borderRadius: "8px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
            <div style={{ background: "#f1f5f9", padding: "10px 16px" }}>
              <p style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>GST Tax Breakdown</p>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f8fafc" }}>
                  {["HSN/SAC", "Taxable Value", "CGST Rate", "CGST Amt", "SGST Rate", "SGST Amt", "Tax Total"].map((h, i) => (
                    <th key={h} style={{ padding: "8px 12px", fontSize: "9px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", textAlign: i === 0 ? "left" : "right", borderBottom: "1px solid #e2e8f0" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#334155", fontWeight: 600 }}>998231</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#334155", textAlign: "right" }}>₹{fmtNum(viewInvoice.subtotal)}</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#64748b", textAlign: "right" }}>{halfRate}%</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#334155", textAlign: "right" }}>₹{fmtNum(viewCgst)}</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#64748b", textAlign: "right" }}>{halfRate}%</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#334155", textAlign: "right" }}>₹{fmtNum(viewSgst)}</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#0f172a", textAlign: "right", fontWeight: 700 }}>₹{fmtNum(viewTaxAmount)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* BANK + TERMS */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", padding: "24px 32px 0" }}>
            <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "16px 20px" }}>
              <p style={{ fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Payment Details</p>
              <div style={{ fontSize: "12px", lineHeight: 2, color: "#475569" }}>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>Account Name</span>{viewInvoice.company_name || "AuditBaZe"}</p>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>IFSC Code</span>—</p>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>Account No.</span>—</p>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>Bank</span>—</p>
              </div>
            </div>
            <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "16px 20px" }}>
              <p style={{ fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Terms & Conditions</p>
              <div style={{ fontSize: "11px", lineHeight: 1.8, color: "#64748b" }}>
                <p>1. {viewInvoice.notes || "Payment is due within 30 days of invoice date."}</p>
                <p>2. Late payments may attract interest at 18% per annum.</p>
                <p>3. All disputes subject to local jurisdiction.</p>
              </div>
            </div>
          </div>

          {/* SIGNATURE */}
          <div style={{ display: "flex", justifyContent: "flex-end", padding: "32px 32px 24px" }}>
            <div style={{ textAlign: "center", width: "200px" }}>
              <div style={{ height: "50px", borderBottom: "1px solid #cbd5e1" }}></div>
              <p style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8", marginTop: "6px" }}>Authorised Signatory</p>
              <p style={{ fontSize: "11px", fontWeight: 700, color: "#334155" }}>{viewInvoice.company_name || "AuditBaZe"}</p>
            </div>
          </div>

          {/* FOOTER */}
          <div style={{ background: "#0f172a", borderRadius: "0 0 12px 12px", padding: "14px 32px", textAlign: "center" }}>
            <p style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)" }}>This is a computer-generated invoice and does not require a physical signature.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 lg:px-8 py-6 max-w-[1400px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-3">
              <Settings className="w-6 h-6 text-accent" />Invoice Settings & Billing
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{invoices.length} invoices generated · Configure templates and billing</p>
          </div>
          <div className="flex gap-2">
            <Button variant={activeTab === "invoices" ? "default" : "outline"} onClick={() => setActiveTab("invoices")} className="rounded-xl text-sm">
              <Receipt className="w-4 h-4" />Invoices
            </Button>
            <Button variant={activeTab === "settings" ? "default" : "outline"} onClick={() => setActiveTab("settings")} className="rounded-xl text-sm">
              <Settings className="w-4 h-4" />Settings
            </Button>
            <Button onClick={() => { setActiveTab("invoices"); setShowCreate(true); }} className="rounded-xl">
              <Plus className="w-4 h-4" />Generate Invoice
            </Button>
          </div>
        </div>

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="bg-card rounded-2xl border border-border/60 p-6 mb-6">
            <h2 className="text-[15px] font-semibold text-foreground mb-4">Company Billing Information</h2>
            <p className="text-xs text-muted-foreground mb-4">These details will appear on all generated invoices.</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Company Name</label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Default Tax Rate (%)</label>
                <Input value={taxRate} onChange={(e) => setTaxRate(e.target.value)} type="number" className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Company GST Number</label>
                <Input value={companyGst} onChange={(e) => setCompanyGst(e.target.value)} className="rounded-xl" placeholder="e.g. 22AAAAA0000A1Z5" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Company PAN Number</label>
                <Input value={companyPan} onChange={(e) => setCompanyPan(e.target.value)} className="rounded-xl" placeholder="e.g. AAAAA0000A" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Company Address</label>
                <textarea value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} className="w-full h-20 px-3 py-2 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground resize-none" placeholder="Full registered address" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Default Payment Notes</label>
                <textarea value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} className="w-full h-20 px-3 py-2 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground resize-none" />
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={() => toast.success("Settings saved")} className="rounded-xl">Save Settings</Button>
            </div>
          </div>
        )}

        {/* Create Invoice */}
        {activeTab === "invoices" && showCreate && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl border border-border/60 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-semibold text-foreground">Generate Invoice from Tickets</h2>
              <button onClick={() => { setShowCreate(false); setSelectedTickets(new Set()); }} className="p-1.5 rounded-lg hover:bg-secondary"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Client *</label>
                <select value={selectedClient} onChange={(e) => { setSelectedClient(e.target.value); setSelectedTickets(new Set()); }} className="w-full h-10 px-3 rounded-xl bg-secondary/50 border border-border/50 text-sm text-foreground">
                  <option value="">Select Client</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Due Date</label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Tax Rate (%)</label>
                <Input value={taxRate} onChange={(e) => setTaxRate(e.target.value)} type="number" className="rounded-xl" />
              </div>
            </div>

            {completedTickets.length > 0 ? (
              <div className="space-y-2 mb-4">
                <p className="text-xs text-muted-foreground font-medium">Select completed tickets to include:</p>
                {completedTickets.map((t) => (
                  <label key={t.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${selectedTickets.has(t.id) ? "border-accent/40 bg-accent/5" : "border-border/50 bg-secondary/30"}`}>
                    <input type="checkbox" checked={selectedTickets.has(t.id)} onChange={() => toggleTicket(t.id)} className="rounded" />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-foreground">{t.work_type}</span>
                      <span className="text-xs text-muted-foreground ml-2">{t.work_date}</span>
                    </div>
                    <span className="text-sm font-semibold text-foreground">₹{Number(t.amount).toLocaleString()}</span>
                  </label>
                ))}
                <div className="pt-3 border-t border-border/50 space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal:</span><span className="font-medium">₹{subtotal.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">CGST ({parseFloat(taxRate) / 2}%):</span><span className="font-medium">₹{cgst.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">SGST ({parseFloat(taxRate) / 2}%):</span><span className="font-medium">₹{sgst.toLocaleString()}</span></div>
                  <div className="flex justify-between text-lg font-bold pt-2 border-t border-border/50"><span className="text-foreground">Grand Total:</span><span style={{ color: "hsl(var(--primary))" }}>₹{total.toLocaleString()}</span></div>
                  <div className="flex justify-end pt-2">
                    <Button onClick={handleGenerate} className="rounded-xl"><Receipt className="w-4 h-4" />Generate Invoice</Button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4">{selectedClient ? "No completed tickets for this client." : "Select a client to see completed tickets."}</p>
            )}
          </motion.div>
        )}

        {/* Invoice List */}
        {activeTab === "invoices" && (
          <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50">
                    {["Invoice #", "Client", "Date", "Due Date", "Subtotal", "GST", "Total", "Status", ""].map((h) => (
                      <th key={h} className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-border/30 hover:bg-secondary/30 transition-colors cursor-pointer" onClick={() => setViewInvoice(inv)}>
                      <td className="px-5 py-3.5 text-[13px] font-semibold text-accent">{inv.invoice_number}</td>
                      <td className="px-5 py-3.5 text-[13px] text-foreground">{getClientName(inv.client_id)}</td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{inv.invoice_date}</td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">{inv.due_date || "—"}</td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">₹{Number(inv.subtotal).toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-[13px] text-muted-foreground">₹{Number(inv.tax_amount).toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-[13px] font-semibold text-foreground">₹{Number(inv.total_amount).toLocaleString()}</td>
                      <td className="px-5 py-3.5"><span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusBadge(inv.status)}`}>{inv.status}</span></td>
                      <td className="px-5 py-3.5"><Eye className="w-4 h-4 text-muted-foreground" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {invoices.length === 0 && (
              <div className="text-center py-12">
                <Receipt className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No invoices generated yet.</p>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default InvoiceModule;
