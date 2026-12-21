-- ¡Di Feria! - Migration 008: Normalized Categories, Sponsor Banners, Google Maps, Self-Registration & Disclaimer

-- 1. Normalized Product & Service Categories Table
CREATE TABLE IF NOT EXISTS public.categorias_productos_servicios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('stand', 'aliado', 'ambos')) DEFAULT 'ambos',
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.categorias_productos_servicios ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'categorias_productos_servicios' AND policyname = 'Public read categorias') THEN
    CREATE POLICY "Public read categorias" ON public.categorias_productos_servicios FOR SELECT USING (is_active = true OR public.is_super_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'categorias_productos_servicios' AND policyname = 'Super admin manage categorias') THEN
    CREATE POLICY "Super admin manage categorias" ON public.categorias_productos_servicios FOR ALL USING (public.is_super_admin());
  END IF;
END $$;

GRANT SELECT ON public.categorias_productos_servicios TO anon, authenticated;
GRANT ALL ON public.categorias_productos_servicios TO authenticated;

INSERT INTO public.categorias_productos_servicios (slug, scope, name, name_i18n, sort_order) VALUES
  ('hotel', 'aliado', 'Hotel', '{"es":"Hotel","en":"Hotel","fr":"Hôtel"}'::jsonb, 1),
  ('restaurante', 'aliado', 'Restaurante', '{"es":"Restaurante","en":"Restaurant","fr":"Restaurant"}'::jsonb, 2),
  ('sportbar', 'aliado', 'Sportbar', '{"es":"Sportbar","en":"Sportbar","fr":"Sportbar"}'::jsonb, 3),
  ('cafe', 'aliado', 'Café', '{"es":"Café","en":"Café","fr":"Café"}'::jsonb, 4),
  ('agroindustria-genetica', 'stand', 'Agroindustria & Genética', '{"es":"Agroindustria & Genética","en":"Agribusiness & Genetics","fr":"Agro-industrie & Génétique"}'::jsonb, 5),
  ('tecnologia-energia', 'stand', 'Tecnología & Energía', '{"es":"Tecnología & Energía","en":"Tech & Energy","fr":"Technologie & Énergie"}'::jsonb, 6),
  ('gastronomia', 'ambos', 'Gastronomía', '{"es":"Gastronomía","en":"Gastronomy","fr":"Gastronomie"}'::jsonb, 7),
  ('artesania', 'ambos', 'Artesanía', '{"es":"Artesanía","en":"Crafts","fr":"Artisanat"}'::jsonb, 8),
  ('servicios', 'ambos', 'Servicios', '{"es":"Servicios","en":"Services","fr":"Services"}'::jsonb, 9),
  ('eventos-entretenimiento', 'aliado', 'Eventos & Entretenimiento', '{"es":"Eventos & Entretenimiento","en":"Events & Entertainment","fr":"Événements & Divertissement"}'::jsonb, 10)
ON CONFLICT (slug) DO NOTHING;

-- 2. Sponsors: add banner_patrocinio
ALTER TABLE public.sponsors
  ADD COLUMN IF NOT EXISTS banner_patrocinio TEXT;

-- 3. Plans: allow_sponsor_banner enabled on paid plans (Silver & Gold)
ALTER TABLE public.plans
  ADD COLUMN IF NOT EXISTS allow_sponsor_banner BOOLEAN NOT NULL DEFAULT false;

UPDATE public.plans SET allow_sponsor_banner = true WHERE slug IN ('silver', 'gold');

-- 4. Stands: category_id, sponsor_id, approval_status, terms acceptance
ALTER TABLE public.stands
  ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.categorias_productos_servicios(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sponsor_id UUID REFERENCES public.sponsors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL CHECK (approval_status IN ('pendiente', 'aprobado')) DEFAULT 'aprobado',
  ADD COLUMN IF NOT EXISTS terms_accepted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_version TEXT DEFAULT 'v1.0';

-- 5. fairs_aliados: category_id, plan_id, sponsor_id, maps_url, approval_status, terms acceptance
ALTER TABLE public.fairs_aliados
  ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.categorias_productos_servicios(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES public.plans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sponsor_id UUID REFERENCES public.sponsors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS maps_url TEXT,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL CHECK (approval_status IN ('pendiente', 'aprobado')) DEFAULT 'aprobado',
  ADD COLUMN IF NOT EXISTS terms_accepted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_version TEXT DEFAULT 'v1.0';

-- 6. Allow public self-registration (forced to pendiente + terms_accepted = true)
GRANT INSERT ON public.stands, public.fairs_aliados TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'stands' AND policyname = 'Public self register stand') THEN
    CREATE POLICY "Public self register stand" ON public.stands
      FOR INSERT WITH CHECK (approval_status = 'pendiente' AND terms_accepted = true AND is_active = true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fairs_aliados' AND policyname = 'Public self register aliado') THEN
    CREATE POLICY "Public self register aliado" ON public.fairs_aliados
      FOR INSERT WITH CHECK (approval_status = 'pendiente' AND terms_accepted = true AND is_active = true);
  END IF;
END $$;
