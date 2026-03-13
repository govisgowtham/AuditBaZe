
-- ============================================
-- PHASE 1: RBAC SYSTEM - Roles, User Roles, Assignments
-- ============================================

-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'employee', 'client');

-- Create user_roles table (separate from profiles per security best practices)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Employee-Client assignment table
CREATE TABLE public.employee_client_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_user_id, client_id)
);

-- User-Business access table (for client portal users)
CREATE TABLE public.user_business_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, business_id)
);

-- Client-User linking (link a user account to a client record)
ALTER TABLE public.profiles ADD COLUMN client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_client_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_business_access ENABLE ROW LEVEL SECURITY;

-- ============================================
-- Security Definer Function: has_role
-- ============================================
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Helper: get user's client_id from profiles
CREATE OR REPLACE FUNCTION public.get_user_client_id(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT client_id FROM public.profiles WHERE user_id = _user_id LIMIT 1
$$;

-- Helper: check if employee is assigned to a client
CREATE OR REPLACE FUNCTION public.is_employee_assigned_to_client(_user_id UUID, _client_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.employee_client_assignments
    WHERE employee_user_id = _user_id AND client_id = _client_id
  )
$$;

-- Helper: check if user has access to a business
CREATE OR REPLACE FUNCTION public.user_has_business_access(_user_id UUID, _business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_business_access
    WHERE user_id = _user_id AND business_id = _business_id
  )
$$;

-- ============================================
-- RLS Policies: user_roles
-- ============================================
CREATE POLICY "Admins can manage user_roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can read own role"
  ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- ============================================
-- RLS Policies: employee_client_assignments
-- ============================================
CREATE POLICY "Admins can manage assignments"
  ON public.employee_client_assignments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can read own assignments"
  ON public.employee_client_assignments FOR SELECT TO authenticated
  USING (employee_user_id = auth.uid());

-- ============================================
-- RLS Policies: user_business_access
-- ============================================
CREATE POLICY "Admins can manage business access"
  ON public.user_business_access FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can read own business access"
  ON public.user_business_access FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- ============================================
-- Update existing RLS policies for multi-tenant isolation
-- ============================================

-- CLIENTS table: Drop old permissive policy, add role-based
DROP POLICY IF EXISTS "Authenticated users can manage clients" ON public.clients;

CREATE POLICY "Admins full access to clients"
  ON public.clients FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view assigned clients"
  ON public.clients FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND public.is_employee_assigned_to_client(auth.uid(), id)
  );

CREATE POLICY "Clients can view own client record"
  ON public.clients FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'client')
    AND id = public.get_user_client_id(auth.uid())
  );

-- BUSINESSES table
DROP POLICY IF EXISTS "Authenticated users can manage businesses" ON public.businesses;

CREATE POLICY "Admins full access to businesses"
  ON public.businesses FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view businesses of assigned clients"
  ON public.businesses FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND public.is_employee_assigned_to_client(auth.uid(), client_id)
  );

CREATE POLICY "Employees can update businesses of assigned clients"
  ON public.businesses FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND public.is_employee_assigned_to_client(auth.uid(), client_id)
  );

CREATE POLICY "Clients can view their assigned businesses"
  ON public.businesses FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'client')
    AND public.user_has_business_access(auth.uid(), id)
  );

-- COMPLIANCE table
DROP POLICY IF EXISTS "Authenticated users can manage compliance" ON public.compliance;

CREATE POLICY "Admins full access to compliance"
  ON public.compliance FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view compliance of assigned clients"
  ON public.compliance FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = business_id
      AND public.is_employee_assigned_to_client(auth.uid(), b.client_id)
    )
  );

CREATE POLICY "Employees can update compliance of assigned clients"
  ON public.compliance FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = business_id
      AND public.is_employee_assigned_to_client(auth.uid(), b.client_id)
    )
  );

CREATE POLICY "Clients can view compliance of their businesses"
  ON public.compliance FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'client')
    AND public.user_has_business_access(auth.uid(), business_id)
  );

-- DOCUMENT_FOLDERS
DROP POLICY IF EXISTS "Authenticated users can manage document_folders" ON public.document_folders;

CREATE POLICY "Admins full access to document_folders"
  ON public.document_folders FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view document_folders of assigned clients"
  ON public.document_folders FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = business_id
      AND public.is_employee_assigned_to_client(auth.uid(), b.client_id)
    )
  );

CREATE POLICY "Clients can view document_folders of their businesses"
  ON public.document_folders FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'client')
    AND public.user_has_business_access(auth.uid(), business_id)
  );

-- DOCUMENT_SUBFOLDERS
DROP POLICY IF EXISTS "Authenticated users can manage document_subfolders" ON public.document_subfolders;

CREATE POLICY "Admins full access to document_subfolders"
  ON public.document_subfolders FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view document_subfolders of assigned clients"
  ON public.document_subfolders FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND EXISTS (
      SELECT 1 FROM public.document_folders f
      JOIN public.businesses b ON b.id = f.business_id
      WHERE f.id = folder_id
      AND public.is_employee_assigned_to_client(auth.uid(), b.client_id)
    )
  );

CREATE POLICY "Clients can view document_subfolders of their businesses"
  ON public.document_subfolders FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'client')
    AND EXISTS (
      SELECT 1 FROM public.document_folders f
      WHERE f.id = folder_id
      AND public.user_has_business_access(auth.uid(), f.business_id)
    )
  );

-- DOCUMENT_FILES
DROP POLICY IF EXISTS "Authenticated users can manage document_files" ON public.document_files;

CREATE POLICY "Admins full access to document_files"
  ON public.document_files FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view document_files of assigned clients"
  ON public.document_files FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'employee')
    AND EXISTS (
      SELECT 1 FROM public.document_subfolders sf
      JOIN public.document_folders f ON f.id = sf.folder_id
      JOIN public.businesses b ON b.id = f.business_id
      WHERE sf.id = subfolder_id
      AND public.is_employee_assigned_to_client(auth.uid(), b.client_id)
    )
  );

CREATE POLICY "Employees can insert document_files for assigned clients"
  ON public.document_files FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'employee')
    AND EXISTS (
      SELECT 1 FROM public.document_subfolders sf
      JOIN public.document_folders f ON f.id = sf.folder_id
      JOIN public.businesses b ON b.id = f.business_id
      WHERE sf.id = subfolder_id
      AND public.is_employee_assigned_to_client(auth.uid(), b.client_id)
    )
  );

CREATE POLICY "Clients can view document_files of their businesses"
  ON public.document_files FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'client')
    AND EXISTS (
      SELECT 1 FROM public.document_subfolders sf
      JOIN public.document_folders f ON f.id = sf.folder_id
      WHERE sf.id = subfolder_id
      AND public.user_has_business_access(auth.uid(), f.business_id)
    )
  );

-- ACTIVITY_LOGS
DROP POLICY IF EXISTS "Authenticated users can manage activity_logs" ON public.activity_logs;

CREATE POLICY "Admins full access to activity_logs"
  ON public.activity_logs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can insert activity_logs"
  ON public.activity_logs FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'employee'));

CREATE POLICY "Employees can view activity_logs"
  ON public.activity_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'employee'));

-- PROFILES: Update policies  
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can read all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all profiles"
  ON public.profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- DASHBOARD_STATS: readable by admins and employees
DROP POLICY IF EXISTS "Authenticated users can read dashboard_stats" ON public.dashboard_stats;

CREATE POLICY "Admins and employees can read dashboard_stats"
  ON public.dashboard_stats FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'employee')
  );

-- ============================================
-- Update handle_new_user trigger to also create user_roles entry
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _role app_role;
BEGIN
  -- Determine role from metadata, default to admin
  _role := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'role', '')::app_role,
    'admin'::app_role
  );

  -- Create profile
  INSERT INTO public.profiles (user_id, full_name, role, client_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    _role::text,
    (NEW.raw_user_meta_data->>'client_id')::uuid
  );

  -- Create user_role entry
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, _role);

  RETURN NEW;
END;
$$;

-- ============================================
-- Performance Indexes
-- ============================================
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_employee_assignments_employee ON public.employee_client_assignments(employee_user_id);
CREATE INDEX IF NOT EXISTS idx_employee_assignments_client ON public.employee_client_assignments(client_id);
CREATE INDEX IF NOT EXISTS idx_user_business_access_user ON public.user_business_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_business_access_business ON public.user_business_access(business_id);
CREATE INDEX IF NOT EXISTS idx_profiles_client_id ON public.profiles(client_id);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
