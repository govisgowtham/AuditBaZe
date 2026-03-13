// Local type definitions matching the database schema

export interface Client {
  id: string;
  client_name: string;
  email: string | null;
  phone: string | null;
  status: string;
  has_missing_docs: boolean;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  client_id: string;
  business_name: string;
  business_type: string | null;
  gst_number: string | null;
  pan_number: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  has_missing_docs: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface DocumentFolder {
  id: string;
  business_id: string;
  folder_name: string;
  created_at: string;
}

export interface DocumentSubfolder {
  id: string;
  folder_id: string;
  subfolder_name: string;
  is_required: boolean;
  created_at: string;
}

export interface DocumentFile {
  id: string;
  subfolder_id: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  mime_type: string | null;
  status: string;
  uploaded_at: string;
  deleted_at: string | null;
}

export interface Compliance {
  id: string;
  business_id: string;
  compliance_type: string;
  frequency: string;
  last_filed_date: string | null;
  next_due_date: string | null;
  status: string;
  is_required: boolean;
  created_at: string;
  updated_at: string;
  document_name?: string | null;
  assigned_employee_id?: string | null;
  notes?: string | null;
  expiry_date?: string | null;
  reminder_sent_days?: number[];
  completed_by?: string | null;
  completed_at?: string | null;
  uploaded_document?: string | null;
}

export interface AlertLog {
  id: string;
  user_id: string;
  alert_date: string;
  shown_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  detail: string | null;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: "admin" | "employee" | "client";
  created_at: string;
}

export interface EmployeeClientAssignment {
  id: string;
  employee_user_id: string;
  client_id: string;
  created_at: string;
}

export interface UserBusinessAccess {
  id: string;
  user_id: string;
  business_id: string;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  role: string;
  client_id: string | null;
  account_status?: string;
  phone?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: string;
  client_id: string;
  business_id: string | null;
  work_type: string;
  description: string | null;
  work_date: string;
  assigned_employee_id: string | null;
  amount: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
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
  updated_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  ticket_id: string | null;
  description: string;
  work_date: string | null;
  amount: number;
  created_at: string;
}
