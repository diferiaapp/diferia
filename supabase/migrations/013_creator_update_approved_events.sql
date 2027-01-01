-- ¡Di Feria! - Migration 013: Allow creators to update their own events even after approval

DROP POLICY IF EXISTS "Creator update pending event" ON public.events;
DROP POLICY IF EXISTS "Creator update own event" ON public.events;

CREATE POLICY "Creator update own event" ON public.events
  FOR UPDATE
  USING (creator_visitor_uuid IS NOT NULL)
  WITH CHECK (creator_visitor_uuid IS NOT NULL);
