
-- Tickets table
CREATE TABLE public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL DEFAULT 'TKT-' || lpad(floor(random() * 99999 + 1)::text, 5, '0'),
  client_id uuid NOT NULL REFERENCES public.clients(id),
  business_id uuid REFERENCES public.businesses(id),
  work_type text NOT NULL,
  description text,
  work_date date NOT NULL DEFAULT CURRENT_DATE,
  assigned_employee_id uuid,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

-- Ticket number auto-increment via sequence
CREATE SEQUENCE public.ticket_seq START 100;

CREATE OR REPLACE FUNCTION public.set_ticket_number()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  NEW.ticket_number := 'TKT-' || lpad(nextval('public.ticket_seq')::text, 5, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_set_ticket_number BEFORE INSERT ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.set_ticket_number();

-- Update trigger
CREATE TRIGGER trg_tickets_updated_at BEFORE UPDATE ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS for tickets
CREATE POLICY "Admins full access to tickets" ON public.tickets FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Employees can manage tickets of assigned clients" ON public.tickets FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'employee'::app_role) AND is_employee_assigned_to_client(auth.uid(), client_id))
  WITH CHECK (has_role(auth.uid(), 'employee'::app_role) AND is_employee_assigned_to_client(auth.uid(), client_id));

CREATE POLICY "Clients can view their tickets" ON public.tickets FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'client'::app_role) AND client_id = get_user_client_id(auth.uid()));

-- Invoices table
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id),
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  tax_rate numeric(5,2) NOT NULL DEFAULT 18,
  tax_amount numeric(12,2) NOT NULL DEFAULT 0,
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  notes text,
  company_name text DEFAULT 'AuditBaZe',
  company_address text,
  company_gst text,
  company_pan text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE SEQUENCE public.invoice_seq START 1000;

CREATE OR REPLACE FUNCTION public.set_invoice_number()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  NEW.invoice_number := 'INV-' || lpad(nextval('public.invoice_seq')::text, 6, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_set_invoice_number BEFORE INSERT ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.set_invoice_number();

CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Invoice items (link to tickets)
CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  ticket_id uuid REFERENCES public.tickets(id),
  description text NOT NULL,
  work_date date,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- RLS for invoices
CREATE POLICY "Admins full access to invoices" ON public.invoices FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Employees can view invoices of assigned clients" ON public.invoices FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'employee'::app_role) AND is_employee_assigned_to_client(auth.uid(), client_id));

CREATE POLICY "Clients can view their invoices" ON public.invoices FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'client'::app_role) AND client_id = get_user_client_id(auth.uid()));

-- RLS for invoice_items
CREATE POLICY "Admins full access to invoice_items" ON public.invoice_items FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view invoice items via invoice access" ON public.invoice_items FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.invoices i WHERE i.id = invoice_items.invoice_id
      AND (has_role(auth.uid(), 'admin'::app_role)
        OR (has_role(auth.uid(), 'client'::app_role) AND i.client_id = get_user_client_id(auth.uid()))
        OR (has_role(auth.uid(), 'employee'::app_role) AND is_employee_assigned_to_client(auth.uid(), i.client_id)))
  ));
