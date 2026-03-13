
-- ============================================
-- FIX 1: Re-create triggers using DROP IF EXISTS + CREATE
-- ============================================
DROP TRIGGER IF EXISTS trg_auto_create_doc_structure ON public.businesses;
CREATE TRIGGER trg_auto_create_doc_structure
  AFTER INSERT ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_create_document_structure();

DROP TRIGGER IF EXISTS trg_auto_create_compliance ON public.businesses;
CREATE TRIGGER trg_auto_create_compliance
  AFTER INSERT ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_create_compliance();

DROP TRIGGER IF EXISTS trg_auto_update_folder_name ON public.businesses;
CREATE TRIGGER trg_auto_update_folder_name
  AFTER UPDATE ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_update_folder_name();

DROP TRIGGER IF EXISTS trg_businesses_updated_at ON public.businesses;
CREATE TRIGGER trg_businesses_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_clients_updated_at ON public.clients;
CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_compliance_updated_at ON public.compliance;
CREATE TRIGGER trg_compliance_updated_at
  BEFORE UPDATE ON public.compliance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- FIX 2: Unique constraint - prevent duplicate business under same client
-- ============================================
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_business_per_client
  ON public.businesses (client_id, business_name)
  WHERE deleted_at IS NULL;

-- ============================================
-- FIX 3: Performance indexes
-- ============================================
CREATE INDEX IF NOT EXISTS idx_businesses_client_id ON public.businesses (client_id);
CREATE INDEX IF NOT EXISTS idx_businesses_status ON public.businesses (status);
CREATE INDEX IF NOT EXISTS idx_compliance_business_id ON public.compliance (business_id);
CREATE INDEX IF NOT EXISTS idx_compliance_next_due_date ON public.compliance (next_due_date);
CREATE INDEX IF NOT EXISTS idx_compliance_status ON public.compliance (status);
CREATE INDEX IF NOT EXISTS idx_document_folders_business_id ON public.document_folders (business_id);
CREATE INDEX IF NOT EXISTS idx_document_subfolders_folder_id ON public.document_subfolders (folder_id);
CREATE INDEX IF NOT EXISTS idx_document_files_subfolder_id ON public.document_files (subfolder_id);
CREATE INDEX IF NOT EXISTS idx_alert_logs_user_date ON public.alert_logs (user_id, alert_date);

-- ============================================
-- FIX 4: Cached flags for red dot logic
-- ============================================
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS has_missing_docs BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS has_missing_docs BOOLEAN NOT NULL DEFAULT false;

-- ============================================
-- FIX 5: Dashboard stats cache table
-- ============================================
CREATE TABLE IF NOT EXISTS public.dashboard_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total_clients INT NOT NULL DEFAULT 0,
  total_businesses INT NOT NULL DEFAULT 0,
  avg_compliance_health NUMERIC NOT NULL DEFAULT 100,
  overdue_count INT NOT NULL DEFAULT 0,
  missing_doc_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.dashboard_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read dashboard_stats"
  ON public.dashboard_stats FOR SELECT
  TO authenticated
  USING (true);

-- ============================================
-- FIX 6: Function to recompute missing doc flags
-- ============================================
CREATE OR REPLACE FUNCTION public.recompute_missing_doc_flags()
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  biz RECORD;
  folder_rec RECORD;
  sf RECORD;
  has_missing BOOLEAN;
BEGIN
  FOR biz IN SELECT id, client_id FROM businesses WHERE deleted_at IS NULL AND status = 'Active' LOOP
    has_missing := false;
    FOR folder_rec IN SELECT id FROM document_folders WHERE business_id = biz.id LOOP
      FOR sf IN SELECT id FROM document_subfolders WHERE folder_id = folder_rec.id AND is_required = true LOOP
        IF NOT EXISTS (
          SELECT 1 FROM document_files
          WHERE subfolder_id = sf.id AND deleted_at IS NULL AND status = 'Uploaded'
        ) THEN
          has_missing := true;
          EXIT;
        END IF;
      END LOOP;
      IF has_missing THEN EXIT; END IF;
    END LOOP;
    UPDATE businesses SET has_missing_docs = has_missing WHERE id = biz.id;
  END LOOP;

  UPDATE clients c SET has_missing_docs = EXISTS (
    SELECT 1 FROM businesses b WHERE b.client_id = c.id AND b.deleted_at IS NULL AND b.has_missing_docs = true
  );
END;
$$;

-- ============================================
-- FIX 7: Function to refresh dashboard stats
-- ============================================
CREATE OR REPLACE FUNCTION public.refresh_dashboard_stats()
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_total_clients INT;
  v_total_businesses INT;
  v_avg_health NUMERIC;
  v_overdue INT;
  v_missing INT;
BEGIN
  SELECT COUNT(*) INTO v_total_clients FROM clients WHERE status = 'Active';
  SELECT COUNT(*) INTO v_total_businesses FROM businesses WHERE deleted_at IS NULL AND status = 'Active';
  
  SELECT COALESCE(AVG(get_compliance_health(id)), 100)
  INTO v_avg_health
  FROM businesses WHERE deleted_at IS NULL AND status = 'Active';

  SELECT COUNT(*) INTO v_overdue FROM compliance c
  JOIN businesses b ON c.business_id = b.id
  WHERE b.deleted_at IS NULL AND b.status = 'Active' AND c.status = 'Overdue';

  SELECT COUNT(*) INTO v_missing FROM businesses WHERE deleted_at IS NULL AND has_missing_docs = true;

  UPDATE dashboard_stats SET
    total_clients = v_total_clients,
    total_businesses = v_total_businesses,
    avg_compliance_health = v_avg_health,
    overdue_count = v_overdue,
    missing_doc_count = v_missing,
    updated_at = now();
END;
$$;

-- ============================================
-- FIX 8: Profiles table for auth user metadata
-- ============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), 'admin');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- FIX 9: Prevent client deletion if active businesses exist
-- ============================================
CREATE OR REPLACE FUNCTION public.prevent_client_delete_with_businesses()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM businesses WHERE client_id = OLD.id AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'Cannot delete client with active businesses. Archive businesses first.';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_client_delete ON public.clients;
CREATE TRIGGER trg_prevent_client_delete
  BEFORE DELETE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_client_delete_with_businesses();

-- ============================================
-- FIX 10: Storage policies for documents bucket
-- ============================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Authenticated users can upload documents') THEN
    CREATE POLICY "Authenticated users can upload documents"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'documents');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Authenticated users can read documents') THEN
    CREATE POLICY "Authenticated users can read documents"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (bucket_id = 'documents');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Authenticated users can delete documents') THEN
    CREATE POLICY "Authenticated users can delete documents"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'documents');
  END IF;
END $$;
