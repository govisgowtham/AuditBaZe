
-- =============================================
-- AuditBaZe – Phase 1: Database Architecture
-- =============================================

-- 1) CLIENTS TABLE
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2) BUSINESSES TABLE
CREATE TABLE public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  business_type TEXT,
  gst_number TEXT,
  pan_number TEXT,
  phone TEXT,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (client_id, business_name)
);

CREATE INDEX idx_businesses_client_id ON public.businesses(client_id);
CREATE INDEX idx_businesses_deleted_at ON public.businesses(deleted_at);

-- 3) DOCUMENT FOLDERS TABLE
CREATE TABLE public.document_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  folder_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_document_folders_business_id ON public.document_folders(business_id);

-- 4) DOCUMENT SUBFOLDERS TABLE
CREATE TABLE public.document_subfolders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id UUID NOT NULL REFERENCES public.document_folders(id) ON DELETE CASCADE,
  subfolder_name TEXT NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_document_subfolders_folder_id ON public.document_subfolders(folder_id);

-- 5) DOCUMENT FILES TABLE
CREATE TABLE public.document_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subfolder_id UUID NOT NULL REFERENCES public.document_subfolders(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size BIGINT,
  mime_type TEXT,
  status TEXT NOT NULL DEFAULT 'Uploaded' CHECK (status IN ('Uploaded', 'Pending')),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_document_files_subfolder_id ON public.document_files(subfolder_id);

-- 6) COMPLIANCE TABLE
CREATE TABLE public.compliance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  compliance_type TEXT NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('Monthly', 'Quarterly', 'Yearly')),
  last_filed_date DATE,
  next_due_date DATE,
  status TEXT NOT NULL DEFAULT 'Upcoming' CHECK (status IN ('Upcoming', 'Due Soon', 'Overdue', 'Completed')),
  is_required BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_compliance_business_id ON public.compliance(business_id);
CREATE INDEX idx_compliance_next_due_date ON public.compliance(next_due_date);
CREATE INDEX idx_compliance_status ON public.compliance(status);

-- 7) ALERT LOG TABLE (to prevent spam alerts)
CREATE TABLE public.alert_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  alert_date DATE NOT NULL DEFAULT CURRENT_DATE,
  shown_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, alert_date)
);

-- 8) ACTIVITY LOG TABLE
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  detail TEXT,
  entity_type TEXT,
  entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_activity_logs_created_at ON public.activity_logs(created_at DESC);

-- =============================================
-- UPDATE TIMESTAMP TRIGGER
-- =============================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_businesses_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_compliance_updated_at
  BEFORE UPDATE ON public.compliance
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- AUTO-CREATE DOCUMENT STRUCTURE ON BUSINESS INSERT
-- =============================================
CREATE OR REPLACE FUNCTION public.auto_create_document_structure()
RETURNS TRIGGER AS $$
DECLARE
  folder_id UUID;
  subfolder_names TEXT[] := ARRAY['GST', 'ITR', 'PAN', 'PT', 'Aadhaar', 'Bank Details', 'Incorporation', 'Compliance', 'Other Documents'];
  required_folders TEXT[] := ARRAY['GST', 'ITR', 'PAN', 'PT', 'Aadhaar', 'Bank Details', 'Incorporation', 'Compliance'];
  s TEXT;
BEGIN
  INSERT INTO public.document_folders (business_id, folder_name)
  VALUES (NEW.id, NEW.business_name)
  RETURNING id INTO folder_id;

  FOREACH s IN ARRAY subfolder_names LOOP
    INSERT INTO public.document_subfolders (folder_id, subfolder_name, is_required)
    VALUES (folder_id, s, s = ANY(required_folders));
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_auto_create_doc_structure
  AFTER INSERT ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_document_structure();

-- =============================================
-- AUTO-CREATE COMPLIANCE ENTRIES ON BUSINESS INSERT
-- =============================================
CREATE OR REPLACE FUNCTION public.auto_create_compliance()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.compliance (business_id, compliance_type, frequency, next_due_date, status, is_required)
  VALUES
    (NEW.id, 'GST', 'Monthly', (date_trunc('month', now()) + interval '1 month' + interval '19 days')::date, 'Upcoming', true),
    (NEW.id, 'ITR', 'Yearly', (make_date(EXTRACT(YEAR FROM now())::int, 7, 31))::date, 'Upcoming', true),
    (NEW.id, 'PT', 'Monthly', (date_trunc('month', now()) + interval '1 month' + interval '14 days')::date, 'Upcoming', true),
    (NEW.id, 'TDS', 'Quarterly', (date_trunc('quarter', now()) + interval '3 months' + interval '6 days')::date, 'Upcoming', true),
    (NEW.id, 'ROC', 'Yearly', (make_date(EXTRACT(YEAR FROM now())::int, 9, 30))::date, 'Upcoming', true);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_auto_create_compliance
  AFTER INSERT ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_compliance();

-- =============================================
-- AUTO-UPDATE FOLDER NAME WHEN BUSINESS RENAMED
-- =============================================
CREATE OR REPLACE FUNCTION public.auto_update_folder_name()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.business_name IS DISTINCT FROM NEW.business_name THEN
    UPDATE public.document_folders
    SET folder_name = NEW.business_name
    WHERE business_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_auto_update_folder_name
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.auto_update_folder_name();

-- =============================================
-- COMPLIANCE HEALTH SCORE FUNCTION
-- =============================================
CREATE OR REPLACE FUNCTION public.get_compliance_health(p_business_id UUID)
RETURNS NUMERIC AS $$
DECLARE
  total INT;
  completed INT;
BEGIN
  SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'Completed')
  INTO total, completed
  FROM public.compliance
  WHERE business_id = p_business_id AND is_required = true;

  IF total = 0 THEN RETURN 100; END IF;
  RETURN ROUND((completed::NUMERIC / total::NUMERIC) * 100, 1);
END;
$$ LANGUAGE plpgsql STABLE SET search_path = public;

-- =============================================
-- COMPLIANCE STATUS UPDATE FUNCTION (for scheduled job)
-- =============================================
CREATE OR REPLACE FUNCTION public.update_compliance_statuses()
RETURNS void AS $$
BEGIN
  -- Mark overdue (past due date, not completed, business is active)
  UPDATE public.compliance c
  SET status = 'Overdue'
  FROM public.businesses b
  WHERE c.business_id = b.id
    AND b.status = 'Active'
    AND b.deleted_at IS NULL
    AND c.status NOT IN ('Completed', 'Overdue')
    AND c.next_due_date < CURRENT_DATE;

  -- Mark due soon (within 7 days)
  UPDATE public.compliance c
  SET status = 'Due Soon'
  FROM public.businesses b
  WHERE c.business_id = b.id
    AND b.status = 'Active'
    AND b.deleted_at IS NULL
    AND c.status = 'Upcoming'
    AND c.next_due_date >= CURRENT_DATE
    AND c.next_due_date <= CURRENT_DATE + interval '7 days';
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- =============================================
-- RLS POLICIES (permissive for authenticated users)
-- =============================================
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_subfolders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Clients: authenticated users can CRUD
CREATE POLICY "Authenticated users can manage clients"
  ON public.clients FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Businesses: authenticated users can CRUD
CREATE POLICY "Authenticated users can manage businesses"
  ON public.businesses FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Document folders: authenticated users can CRUD
CREATE POLICY "Authenticated users can manage document_folders"
  ON public.document_folders FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Document subfolders: authenticated users can CRUD
CREATE POLICY "Authenticated users can manage document_subfolders"
  ON public.document_subfolders FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Document files: authenticated users can CRUD
CREATE POLICY "Authenticated users can manage document_files"
  ON public.document_files FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Compliance: authenticated users can CRUD
CREATE POLICY "Authenticated users can manage compliance"
  ON public.compliance FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Alert logs: users can manage their own alerts
CREATE POLICY "Users can manage their own alert_logs"
  ON public.alert_logs FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Activity logs: authenticated users can read and insert
CREATE POLICY "Authenticated users can manage activity_logs"
  ON public.activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================
-- STORAGE BUCKET FOR DOCUMENTS
-- =============================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload documents"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents');

CREATE POLICY "Authenticated users can view documents"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documents');

CREATE POLICY "Authenticated users can delete documents"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'documents');
