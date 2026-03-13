/**
 * Invoice API Service
 * Replace mock implementations with real API calls during backend integration.
 */

export interface InvoicePayload {
  client_id: string;
  invoice_date: string;
  due_date?: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  notes?: string;
  company_name?: string;
  company_address?: string;
  company_gst?: string;
  company_pan?: string;
  items: InvoiceItemPayload[];
}

export interface InvoiceItemPayload {
  ticket_id?: string;
  description: string;
  work_date?: string;
  amount: number;
}

// GET /api/invoices
export async function getInvoices(): Promise<any[]> {
  return [];
}

// GET /api/invoices/:id
export async function getInvoiceById(id: string): Promise<any> {
  return { id, invoice_number: "INV-000001", status: "Draft" };
}

// POST /api/invoices
export async function createInvoice(data: InvoicePayload): Promise<any> {
  return { id: "inv-uuid", invoice_number: "INV-000001", ...data, status: "Draft" };
}

// PUT /api/invoices/:id
export async function updateInvoice(id: string, data: Partial<InvoicePayload>): Promise<any> {
  return { id, ...data };
}

// PUT /api/invoices/:id/status
export async function updateInvoiceStatus(id: string, status: string): Promise<any> {
  return { id, status };
}

// GET /api/invoices/:id/pdf
export async function getInvoicePDF(id: string): Promise<Blob> {
  return new Blob(["mock-pdf-content"], { type: "application/pdf" });
}

// POST /api/invoices/:id/send
export async function sendInvoiceEmail(id: string, email: string): Promise<{ success: boolean }> {
  return { success: true };
}
