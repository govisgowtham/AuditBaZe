
-- Document share links for secure external sharing
CREATE TABLE public.document_share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id uuid NOT NULL REFERENCES public.document_files(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_by uuid NOT NULL,
  permission text NOT NULL DEFAULT 'view',
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  accessed_at timestamptz
);

ALTER TABLE public.document_share_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins full access to document_share_links" ON public.document_share_links
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Employees can manage own share links" ON public.document_share_links
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'employee'::app_role) AND created_by = auth.uid())
  WITH CHECK (has_role(auth.uid(), 'employee'::app_role) AND created_by = auth.uid());
