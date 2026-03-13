
-- Credentials table for secure credential storage
CREATE TABLE public.credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  business_id uuid REFERENCES public.businesses(id) ON DELETE SET NULL,
  credential_name text NOT NULL,
  website text,
  username text NOT NULL,
  encrypted_password text NOT NULL,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins full access to credentials" ON public.credentials
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Employees can view credentials of assigned clients" ON public.credentials
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'employee'::app_role) AND is_employee_assigned_to_client(auth.uid(), client_id));

CREATE TRIGGER update_credentials_updated_at
  BEFORE UPDATE ON public.credentials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Credential access log table
CREATE TABLE public.credential_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credential_id uuid NOT NULL REFERENCES public.credentials(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  action text NOT NULL,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.credential_access_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage credential_access_logs" ON public.credential_access_logs
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Document requests table
CREATE TABLE public.document_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  business_id uuid REFERENCES public.businesses(id) ON DELETE SET NULL,
  subfolder_id uuid REFERENCES public.document_subfolders(id),
  document_name text NOT NULL,
  requested_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'Pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  fulfilled_at timestamptz
);

ALTER TABLE public.document_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins full access to document_requests" ON public.document_requests
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Employees can manage document_requests for assigned clients" ON public.document_requests
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'employee'::app_role) AND is_employee_assigned_to_client(auth.uid(), client_id))
  WITH CHECK (has_role(auth.uid(), 'employee'::app_role) AND is_employee_assigned_to_client(auth.uid(), client_id));

CREATE POLICY "Clients can view their document_requests" ON public.document_requests
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'client'::app_role) AND client_id = get_user_client_id(auth.uid()));
