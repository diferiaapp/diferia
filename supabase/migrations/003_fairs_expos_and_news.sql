-- ¡Di Feria! - Migration 003: Independent Expos (fairs_expos), Multi-Fair & News

CREATE TABLE IF NOT EXISTS public.fairs_expos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT NOT NULL DEFAULT '',
  summary_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  organizer_name TEXT NOT NULL DEFAULT '',
  start_date DATE,
  end_date DATE,
  contact_info TEXT,
  whatsapp TEXT,
  logo_url TEXT,
  poster_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (fair_id, code)
);

ALTER TABLE public.venues ADD COLUMN IF NOT EXISTS expo_id UUID REFERENCES public.fairs_expos(id) ON DELETE SET NULL;
ALTER TABLE public.stands ADD COLUMN IF NOT EXISTS expo_id UUID REFERENCES public.fairs_expos(id) ON DELETE SET NULL;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS expo_id UUID REFERENCES public.fairs_expos(id) ON DELETE SET NULL;
ALTER TABLE public.raffles ADD COLUMN IF NOT EXISTS expo_id UUID REFERENCES public.fairs_expos(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_expos_fair ON public.fairs_expos(fair_id);
CREATE INDEX IF NOT EXISTS idx_venues_expo ON public.venues(expo_id);
CREATE INDEX IF NOT EXISTS idx_stands_expo ON public.stands(expo_id);
CREATE INDEX IF NOT EXISTS idx_news_fair_date ON public.fair_news(fair_id, published_at DESC);

ALTER TABLE public.fairs_expos ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fairs_expos' AND policyname = 'Public read fairs_expos') THEN
    CREATE POLICY "Public read fairs_expos" ON public.fairs_expos FOR SELECT USING (is_active = true OR public.is_super_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fairs_expos' AND policyname = 'Super admin manage fairs_expos') THEN
    CREATE POLICY "Super admin manage fairs_expos" ON public.fairs_expos FOR ALL USING (public.is_super_admin());
  END IF;
END $$;

-- Seed Expos for FISS 2027
WITH fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1)
INSERT INTO public.fairs_expos (fair_id, code, name, name_i18n, summary, summary_i18n, organizer_name, start_date, end_date, sort_order)
SELECT
  fiss.id, e.code, e.name, e.name_i18n, e.summary, e.summary_i18n, e.organizer_name, e.start_date, e.end_date, e.sort_order
FROM fiss, (VALUES
  ('EXPO-ASOGATA', 'Expo Ganadera ASOGATA', '{"es":"Expo Ganadera ASOGATA","en":"ASOGATA Livestock Expo","fr":"Expo Élevage ASOGATA"}'::jsonb, 'Juzgamiento bovino, subasta élite y maquinaria agroindustrial.', '{"es":"Juzgamiento bovino, subasta élite y maquinaria agroindustrial.","en":"Cattle judging, elite auction and agribusiness machinery.","fr":"Concours bovin, enchères élite et machines agricoles."}'::jsonb, 'ASOGATA Táchira', '2027-01-16'::date, '2027-01-28'::date, 1),
  ('EXPO-PABELLON', 'Expo Comercio Pueblo Nuevo', '{"es":"Expo Comercio Pueblo Nuevo","en":"Pueblo Nuevo Trade Expo","fr":"Expo Commerce Pueblo Nuevo"}'::jsonb, 'Tecnología, energía solar, industria, servicios B2B y comercio.', '{"es":"Tecnología, energía solar, industria, servicios B2B y comercio.","en":"Technology, solar energy, industry, B2B services and trade.","fr":"Technologie, énergie solaire, industrie, services B2B et commerce."}'::jsonb, 'Cámara de Comercio e Industria', '2027-01-15'::date, '2027-01-31'::date, 2),
  ('EXPO-ARTESANOS', 'Feria de Artesanos y Orquídeas', '{"es":"Feria de Artesanos y Orquídeas","en":"Artisans & Orchids Fair","fr":"Foire des Artisans et Orchidées"}'::jsonb, 'Artesanía andina, floricultura, café de especialidad y gastronomía típica.', '{"es":"Artesanía andina, floricultura, café de especialidad y gastronomía típica.","en":"Andean crafts, floriculture, specialty coffee and local gastronomy.","fr":"Artisanat andin, floriculture, café de spécialité et gastronomie."}'::jsonb, 'Asociación de Artesanos del Táchira', '2027-01-18'::date, '2027-01-30'::date, 3)
) AS e(code, name, name_i18n, summary, summary_i18n, organizer_name, start_date, end_date, sort_order)
ON CONFLICT (fair_id, code) DO NOTHING;

-- Link existing FISS venues & stands to their corresponding Expos
WITH
  expo_aso AS (SELECT id FROM public.fairs_expos WHERE code = 'EXPO-ASOGATA' LIMIT 1),
  expo_pab AS (SELECT id FROM public.fairs_expos WHERE code = 'EXPO-PABELLON' LIMIT 1),
  expo_art AS (SELECT id FROM public.fairs_expos WHERE code = 'EXPO-ARTESANOS' LIMIT 1)
UPDATE public.venues SET expo_id = (SELECT id FROM expo_aso) WHERE code = 'ASOGATA' AND expo_id IS NULL;

WITH expo_pab AS (SELECT id FROM public.fairs_expos WHERE code = 'EXPO-PABELLON' LIMIT 1)
UPDATE public.venues SET expo_id = (SELECT id FROM expo_pab) WHERE code IN ('PAB-VEN', 'PLAZA-CON') AND expo_id IS NULL;

WITH expo_aso AS (SELECT id FROM public.fairs_expos WHERE code = 'EXPO-ASOGATA' LIMIT 1)
UPDATE public.stands SET expo_id = (SELECT id FROM expo_aso) WHERE code = 'STAND_104' AND expo_id IS NULL;

WITH expo_pab AS (SELECT id FROM public.fairs_expos WHERE code = 'EXPO-PABELLON' LIMIT 1)
UPDATE public.stands SET expo_id = (SELECT id FROM expo_pab) WHERE code = 'STAND_208' AND expo_id IS NULL;

WITH expo_art AS (SELECT id FROM public.fairs_expos WHERE code = 'EXPO-ARTESANOS' LIMIT 1)
UPDATE public.stands SET expo_id = (SELECT id FROM expo_art) WHERE code = 'STAND_312' AND expo_id IS NULL;

-- Seed Recent News for FISS 2027
WITH fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1)
INSERT INTO public.fair_news (fair_id, news_type, title, summary, published_at, source)
SELECT fiss.id, 'oficial', 'Inauguración de los Pabellones Inteligentes FISS 2027', 'Más de 180 expositores ya operan con captura de leads offline-first y rifas digitales en Pueblo Nuevo y ASOGATA.', '2027-01-15T10:00:00-04:00'::timestamptz, 'Prensa FISS'
FROM fiss
WHERE NOT EXISTS (SELECT 1 FROM public.fair_news WHERE title = 'Inauguración de los Pabellones Inteligentes FISS 2027')
UNION ALL
SELECT fiss.id, 'comercial', 'Rueda de Negocios Agroindustrial abre registros B2B en ASOGATA', 'Productores y proveedores de energía solar y genética bovina se reúnen este fin de semana.', '2027-01-17T14:30:00-04:00'::timestamptz, 'ASOGATA'
FROM fiss
WHERE NOT EXISTS (SELECT 1 FROM public.fair_news WHERE title = 'Rueda de Negocios Agroindustrial abre registros B2B en ASOGATA');

-- Seed Second Fair (Feria de La Chinita) to demonstrate Fair Selector
INSERT INTO public.fairs (
  code, slug, name, name_i18n, summary, summary_i18n, active_year,
  start_date, end_date, status, location_state, location_municipality,
  organizer_name, theme_primary, theme_secondary, theme_base,
  di_guiski_url, travelfest_url, emergency_url
)
VALUES (
  'CHINITA26',
  'chinita26',
  'Feria de La Chinita 2026',
  '{"es":"Feria de La Chinita 2026","en":"La Chinita Fair 2026","fr":"Foire de La Chinita 2026"}'::jsonb,
  'Tradición zuliana, gaita, exposiciones comerciales en el Tibisay y encuentros deportivos en Maracaibo.',
  '{"es":"Tradición zuliana, gaita, exposiciones comerciales en el Tibisay y encuentros deportivos en Maracaibo.","en":"Zulia tradition, gaita music, trade expos and sports in Maracaibo.","fr":"Tradition du Zulia, musique gaita, expositions commerciales et sports à Maracaibo."}'::jsonb,
  2026,
  '2026-11-10'::date,
  '2026-11-22'::date,
  'activa',
  'Zulia',
  'Maracaibo',
  'Comité de Feria Zulia',
  '#FDE68A',
  '#1D4ED8',
  '#FFFFFF',
  'https://di-guiski.vercel.app/',
  'https://travelfest58.com/',
  'https://wa.me/584140000000?text=Emergencia%20Chinita'
)
ON CONFLICT (code) DO NOTHING;
