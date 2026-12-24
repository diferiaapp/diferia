-- ¡Di Feria! - Migration 010: Event creator_visitor_uuid (edit/delete) & Permissions for tabla_deportes / tabla_espectaculos

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS creator_visitor_uuid UUID;

-- Allow anon & authenticated to update/delete their pending self-registered events
GRANT UPDATE, DELETE ON public.events TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'events' AND policyname = 'Creator update pending event') THEN
    CREATE POLICY "Creator update pending event" ON public.events
      FOR UPDATE USING (approval_status = 'pendiente' AND creator_visitor_uuid IS NOT NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'events' AND policyname = 'Creator delete pending event') THEN
    CREATE POLICY "Creator delete pending event" ON public.events
      FOR DELETE USING (approval_status = 'pendiente' AND creator_visitor_uuid IS NOT NULL);
  END IF;
END $$;

-- Ensure public read access on tabla_deportes and tabla_espectaculos
GRANT SELECT ON public.tabla_deportes, public.tabla_espectaculos TO anon, authenticated;

ALTER TABLE public.tabla_deportes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tabla_espectaculos ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tabla_deportes' AND policyname = 'Public read tabla_deportes') THEN
    CREATE POLICY "Public read tabla_deportes" ON public.tabla_deportes FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tabla_espectaculos' AND policyname = 'Public read tabla_espectaculos') THEN
    CREATE POLICY "Public read tabla_espectaculos" ON public.tabla_espectaculos FOR SELECT USING (true);
  END IF;
END $$;
