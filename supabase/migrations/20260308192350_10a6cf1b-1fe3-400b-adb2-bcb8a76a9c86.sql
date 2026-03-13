-- Allow clients to view credentials linked to their client_id
CREATE POLICY "Clients can view their credentials"
ON public.credentials
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'client'::app_role)
  AND client_id = get_user_client_id(auth.uid())
);
