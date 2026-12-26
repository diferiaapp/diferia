-- ¡Di Feria! - Migration 011: Allow capturing es_oficial on self-registered events

DROP POLICY IF EXISTS "Public self register event" ON public.events;

CREATE POLICY "Public self register event" ON public.events
  FOR INSERT WITH CHECK (approval_status = 'pendiente' AND terms_accepted = true);
