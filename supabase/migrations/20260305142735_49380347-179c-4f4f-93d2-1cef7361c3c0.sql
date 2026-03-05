
CREATE POLICY "Allow select by email for unsubscribe"
ON public.subscribers FOR SELECT
TO anon
USING (true);

CREATE POLICY "Allow update by email for unsubscribe"
ON public.subscribers FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);
