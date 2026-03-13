import { useState, useEffect, useRef } from "react";
import { X, Printer, Download, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface InvoiceViewSheetProps {
  invoice: any;
  client?: { client_name: string; email?: string | null; phone?: string | null } | null;
  business?: { gst_number?: string | null; pan_number?: string | null } | null;
  onClose: () => void;
}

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

const fmt = (n: number) => Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2 });

const InvoiceViewSheet = ({ invoice, client, business, onClose }: InvoiceViewSheetProps) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      const { data } = await (supabase as any)
        .from("invoice_items")
        .select("*")
        .eq("invoice_id", invoice.id)
        .order("created_at");
      setItems(data || []);
      setLoading(false);
    };
    fetchItems();
  }, [invoice.id]);

  const handlePrint = () => {
    const el = printRef.current;
    if (!el) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><head><title>Invoice ${invoice.invoice_number}</title>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
      <style>
        *{margin:0;padding:0;box-sizing:border-box}
        body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#1e293b;padding:32px;background:#fff}
        @media print{body{padding:16px}@page{size:A4;margin:12mm}}
      </style></head><body>${el.outerHTML}</body></html>`);
    w.document.close();
    setTimeout(() => { w.print(); w.close(); }, 400);
  };

  const taxAmount = Number(invoice.tax_amount);
  const cgst = taxAmount / 2;
  const sgst = taxAmount / 2;
  const halfRate = Number(invoice.tax_rate) / 2;
  const statusColor = invoice.status === "Paid" ? "#059669" : invoice.status === "Partially Paid" ? "#d97706" : "#dc2626";

  return (
    <div className="px-4 md:px-6 lg:px-8 py-6 max-w-[860px] mx-auto">
      {/* Top Bar */}
      <button onClick={onClose} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors">
        <ArrowLeft className="w-4 h-4" />Back to Invoices
      </button>
      <div className="flex flex-wrap gap-2.5 mb-5">
        <Button variant="outline" onClick={handlePrint} className="rounded-xl text-sm gap-2"><Printer className="w-4 h-4" />Print / PDF</Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><div className="w-7 h-7 border-2 border-primary/20 border-t-primary rounded-full animate-spin" /></div>
      ) : (
        <div ref={printRef} style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", color: "#1e293b", background: "#fff" }}>
          
          {/* ═══ HEADER STRIP ═══ */}
          <div style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)", borderRadius: "12px 12px 0 0", padding: "28px 32px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <p style={{ fontSize: "22px", fontWeight: 800, color: "#fff", letterSpacing: "-0.02em" }}>{invoice.company_name || "AuditBaZe"}</p>
              {invoice.company_address && <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.65)", marginTop: "4px", maxWidth: "300px", lineHeight: 1.5 }}>{invoice.company_address}</p>}
              <div style={{ marginTop: "8px", display: "flex", gap: "16px", flexWrap: "wrap" }}>
                {invoice.company_gst && <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", background: "rgba(255,255,255,0.08)", padding: "3px 10px", borderRadius: "6px" }}>GSTIN: {invoice.company_gst}</span>}
                {invoice.company_pan && <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", background: "rgba(255,255,255,0.08)", padding: "3px 10px", borderRadius: "6px" }}>PAN: {invoice.company_pan}</span>}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: "11px", fontWeight: 600, color: "rgba(255,255,255,0.4)", letterSpacing: "0.12em", textTransform: "uppercase" }}>Tax Invoice</p>
              <p style={{ fontSize: "20px", fontWeight: 800, color: "#38bdf8", marginTop: "2px" }}>{invoice.invoice_number}</p>
              <div style={{ marginTop: "8px", display: "inline-block", padding: "3px 14px", borderRadius: "20px", fontSize: "11px", fontWeight: 700, color: "#fff", background: statusColor }}>{invoice.status}</div>
            </div>
          </div>

          {/* ═══ INVOICE META + CLIENT INFO ═══ */}
          <div style={{ background: "#f8fafc", padding: "20px 32px", borderBottom: "1px solid #e2e8f0" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
              {/* Left: Billed To */}
              <div>
                <p style={{ fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>Billed To</p>
                <p style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>{client?.client_name || "—"}</p>
                {client?.email && <p style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>{client.email}</p>}
                {client?.phone && <p style={{ fontSize: "12px", color: "#64748b" }}>Ph: {client.phone}</p>}
                {business?.gst_number && <p style={{ fontSize: "11px", color: "#475569", marginTop: "6px" }}><strong>GSTIN:</strong> {business.gst_number}</p>}
                {business?.pan_number && <p style={{ fontSize: "11px", color: "#475569" }}><strong>PAN:</strong> {business.pan_number}</p>}
              </div>
              {/* Right: Dates */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div style={{ background: "#fff", borderRadius: "8px", padding: "12px 16px", border: "1px solid #e2e8f0" }}>
                  <p style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8", textTransform: "uppercase" }}>Invoice Date</p>
                  <p style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginTop: "4px" }}>{invoice.invoice_date}</p>
                </div>
                <div style={{ background: "#fff", borderRadius: "8px", padding: "12px 16px", border: "1px solid #e2e8f0" }}>
                  <p style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8", textTransform: "uppercase" }}>Due Date</p>
                  <p style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginTop: "4px" }}>{invoice.due_date || "On Receipt"}</p>
                </div>
                <div style={{ background: "#fff", borderRadius: "8px", padding: "12px 16px", border: "1px solid #e2e8f0", gridColumn: "1 / -1" }}>
                  <p style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8", textTransform: "uppercase" }}>Place of Supply</p>
                  <p style={{ fontSize: "13px", fontWeight: 600, color: "#0f172a", marginTop: "4px" }}>Same State (Intra-State)</p>
                </div>
              </div>
            </div>
          </div>

          {/* ═══ SERVICE TABLE ═══ */}
          <div style={{ padding: "0 32px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "24px" }}>
              <thead>
                <tr>
                  <th style={{ padding: "12px 0", fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "left", borderBottom: "2px solid #e2e8f0", width: "40px" }}>#</th>
                  <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "left", borderBottom: "2px solid #e2e8f0" }}>Service</th>
                  <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "center", borderBottom: "2px solid #e2e8f0", width: "80px" }}>HSN/SAC</th>
                  <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "center", borderBottom: "2px solid #e2e8f0", width: "50px" }}>Qty</th>
                  <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "right", borderBottom: "2px solid #e2e8f0", width: "100px" }}>Rate</th>
                  <th style={{ padding: "12px 0", fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "right", borderBottom: "2px solid #e2e8f0", width: "110px" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ padding: "14px 0", fontSize: "13px", color: "#64748b", borderBottom: "1px solid #f1f5f9" }}>{idx + 1}</td>
                    <td style={{ padding: "14px 8px", fontSize: "13px", fontWeight: 600, color: "#0f172a", borderBottom: "1px solid #f1f5f9" }}>
                      {item.description}
                      {item.work_date && <span style={{ display: "block", fontSize: "11px", color: "#94a3b8", fontWeight: 400, marginTop: "2px" }}>Date: {item.work_date}</span>}
                    </td>
                    <td style={{ padding: "14px 8px", fontSize: "12px", color: "#64748b", textAlign: "center", borderBottom: "1px solid #f1f5f9" }}>998231</td>
                    <td style={{ padding: "14px 8px", fontSize: "13px", color: "#334155", textAlign: "center", borderBottom: "1px solid #f1f5f9" }}>1</td>
                    <td style={{ padding: "14px 8px", fontSize: "13px", color: "#334155", textAlign: "right", borderBottom: "1px solid #f1f5f9" }}>₹{fmt(item.amount)}</td>
                    <td style={{ padding: "14px 0", fontSize: "13px", fontWeight: 700, color: "#0f172a", textAlign: "right", borderBottom: "1px solid #f1f5f9" }}>₹{fmt(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ═══ TOTALS SECTION ═══ */}
          <div style={{ padding: "20px 32px 0", display: "flex", justifyContent: "flex-end" }}>
            <div style={{ width: "280px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: "13px" }}>
                <span style={{ color: "#64748b" }}>Subtotal</span>
                <span style={{ fontWeight: 600, color: "#334155" }}>₹{fmt(invoice.subtotal)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: "12px" }}>
                <span style={{ color: "#94a3b8" }}>CGST @{halfRate}%</span>
                <span style={{ color: "#64748b" }}>₹{fmt(cgst)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: "12px" }}>
                <span style={{ color: "#94a3b8" }}>SGST @{halfRate}%</span>
                <span style={{ color: "#64748b" }}>₹{fmt(sgst)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0 8px", fontSize: "16px", fontWeight: 800, borderTop: "2px solid #0f172a", marginTop: "8px" }}>
                <span style={{ color: "#0f172a" }}>Total</span>
                <span style={{ color: "#0f172a" }}>₹{fmt(invoice.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* ═══ AMOUNT IN WORDS ═══ */}
          <div style={{ padding: "12px 32px", margin: "0 32px", background: "#f0f9ff", borderRadius: "8px", marginTop: "16px" }}>
            <p style={{ fontSize: "10px", fontWeight: 700, color: "#0369a1", textTransform: "uppercase", letterSpacing: "0.06em" }}>Amount in Words</p>
            <p style={{ fontSize: "13px", fontWeight: 600, color: "#0c4a6e", marginTop: "2px" }}>{numberToWords(Math.round(Number(invoice.total_amount)))}</p>
          </div>

          {/* ═══ TAX BREAKDOWN ═══ */}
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
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#334155", textAlign: "right" }}>₹{fmt(invoice.subtotal)}</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#64748b", textAlign: "right" }}>{halfRate}%</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#334155", textAlign: "right" }}>₹{fmt(cgst)}</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#64748b", textAlign: "right" }}>{halfRate}%</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#334155", textAlign: "right" }}>₹{fmt(sgst)}</td>
                  <td style={{ padding: "10px 12px", fontSize: "12px", color: "#0f172a", textAlign: "right", fontWeight: 700 }}>₹{fmt(taxAmount)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* ═══ BOTTOM: BANK + NOTES + SIGNATURE ═══ */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", padding: "24px 32px 0" }}>
            {/* Bank */}
            <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "16px 20px" }}>
              <p style={{ fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Payment Details</p>
              <div style={{ fontSize: "12px", lineHeight: 2, color: "#475569" }}>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>Account Name</span>{invoice.company_name || "AuditBaZe"}</p>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>IFSC Code</span>—</p>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>Account No.</span>—</p>
                <p><span style={{ color: "#94a3b8", minWidth: "90px", display: "inline-block" }}>Bank</span>—</p>
              </div>
            </div>
            {/* Terms */}
            <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "16px 20px" }}>
              <p style={{ fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Terms & Conditions</p>
              <div style={{ fontSize: "11px", lineHeight: 1.8, color: "#64748b" }}>
                <p>1. {invoice.notes || "Payment is due within 30 days of invoice date."}</p>
                <p>2. Late payments may attract interest at 18% per annum.</p>
                <p>3. All disputes subject to local jurisdiction.</p>
              </div>
            </div>
          </div>

          {/* Signature */}
          <div style={{ display: "flex", justifyContent: "flex-end", padding: "32px 32px 24px" }}>
            <div style={{ textAlign: "center", width: "200px" }}>
              <div style={{ height: "50px", borderBottom: "1px solid #cbd5e1" }}></div>
              <p style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8", marginTop: "6px" }}>Authorised Signatory</p>
              <p style={{ fontSize: "11px", fontWeight: 700, color: "#334155" }}>{invoice.company_name || "AuditBaZe"}</p>
            </div>
          </div>

          {/* Footer */}
          <div style={{ background: "#0f172a", borderRadius: "0 0 12px 12px", padding: "14px 32px", textAlign: "center" }}>
            <p style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)" }}>This is a computer-generated invoice and does not require a physical signature.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceViewSheet;
