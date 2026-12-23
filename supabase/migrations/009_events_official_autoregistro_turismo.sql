-- ¡Di Feria! - Migration 009: Official Agenda, Tourism Banner, Self-Registration Control, Referential Images & Storage Bucket

-- 1. Fairs: banner_turismo, turismo_link, permite_autoregistro
ALTER TABLE public.fairs
  ADD COLUMN IF NOT EXISTS banner_turismo TEXT,
  ADD COLUMN IF NOT EXISTS turismo_link TEXT,
  ADD COLUMN IF NOT EXISTS permite_autoregistro BOOLEAN NOT NULL DEFAULT true;

-- 2. Stands & Aliados: imagen_referencial
ALTER TABLE public.stands
  ADD COLUMN IF NOT EXISTS imagen_referencial TEXT;

ALTER TABLE public.fairs_aliados
  ADD COLUMN IF NOT EXISTS imagen_referencial TEXT;

-- 3. Events: es_oficial, logo_url, imagen_referencial, maps_url, approval_status, terms acceptance
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS es_oficial BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS imagen_referencial TEXT,
  ADD COLUMN IF NOT EXISTS maps_url TEXT,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL CHECK (approval_status IN ('pendiente', 'aprobado')) DEFAULT 'aprobado',
  ADD COLUMN IF NOT EXISTS terms_accepted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_version TEXT DEFAULT 'v1.0';

-- Mark seeded official FISS events as es_oficial = true
UPDATE public.events SET es_oficial = true WHERE code IN ('EVT-VUELTA', 'EVT-REINA', 'EVT-SUBASTA');

-- Allow public self-registration for events (forced to pendiente + es_oficial = false + terms_accepted = true)
GRANT INSERT ON public.events TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'events' AND policyname = 'Public self register event') THEN
    CREATE POLICY "Public self register event" ON public.events
      FOR INSERT WITH CHECK (approval_status = 'pendiente' AND es_oficial = false AND terms_accepted = true);
  END IF;
END $$;

-- 4. Public Storage Bucket for self-registered logos & referential images
INSERT INTO storage.buckets (id, name, public)
VALUES ('diferia-media', 'diferia-media', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read diferia-media') THEN
    CREATE POLICY "Public read diferia-media" ON storage.objects
      FOR SELECT USING (bucket_id = 'diferia-media');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public upload diferia-media') THEN
    CREATE POLICY "Public upload diferia-media" ON storage.objects
      FOR INSERT WITH CHECK (bucket_id = 'diferia-media');
  END IF;
END $$;
