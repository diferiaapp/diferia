-- ¡Di Feria! - Migration 006: fairs_aliados & fairs_diguiski_trending

-- 1. Aliados de Feria (Hotels, Restaurants, Sportbars, Cafés, Events, Services)
CREATE TABLE IF NOT EXISTS public.fairs_aliados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  edo_bandera TEXT,
  tipo TEXT NOT NULL CHECK (tipo IN ('evento', 'empresa', 'producto', 'servicio')) DEFAULT 'empresa',
  categoria TEXT NOT NULL DEFAULT 'Hotel',
  nombre TEXT NOT NULL,
  resumen TEXT NOT NULL DEFAULT '',
  resumen_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  logo_url TEXT,
  poster_url TEXT,
  whatsapp TEXT,
  telefono TEXT,
  email TEXT,
  red_social TEXT,
  direccion TEXT,
  horario TEXT,
  di_guiski_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Di Guiski Trending Links (Filters, Frames, Generic Printables per Fair)
CREATE TABLE IF NOT EXISTS public.fairs_diguiski_trending (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  category TEXT NOT NULL CHECK (category IN ('filtro', 'marco', 'imprimible')) DEFAULT 'marco',
  image_url TEXT,
  di_guiski_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aliados_fair ON public.fairs_aliados(fair_id);
CREATE INDEX IF NOT EXISTS idx_aliados_cat ON public.fairs_aliados(categoria);
CREATE INDEX IF NOT EXISTS idx_diguiski_trending_fair ON public.fairs_diguiski_trending(fair_id);

ALTER TABLE public.fairs_aliados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fairs_diguiski_trending ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fairs_aliados' AND policyname = 'Public read fairs_aliados') THEN
    CREATE POLICY "Public read fairs_aliados" ON public.fairs_aliados FOR SELECT USING (is_active = true OR public.is_super_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fairs_aliados' AND policyname = 'Super admin manage fairs_aliados') THEN
    CREATE POLICY "Super admin manage fairs_aliados" ON public.fairs_aliados FOR ALL USING (public.is_super_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fairs_diguiski_trending' AND policyname = 'Public read fairs_diguiski_trending') THEN
    CREATE POLICY "Public read fairs_diguiski_trending" ON public.fairs_diguiski_trending FOR SELECT USING (is_active = true OR public.is_super_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fairs_diguiski_trending' AND policyname = 'Super admin manage fairs_diguiski_trending') THEN
    CREATE POLICY "Super admin manage fairs_diguiski_trending" ON public.fairs_diguiski_trending FOR ALL USING (public.is_super_admin());
  END IF;
END $$;

GRANT SELECT ON public.fairs_aliados, public.fairs_diguiski_trending TO anon, authenticated;
GRANT ALL ON public.fairs_aliados, public.fairs_diguiski_trending TO authenticated;

-- Seed Sample Aliados for FISS 2027
WITH
  fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1),
  est AS (SELECT id FROM public.estados_ve WHERE code = 'VE-S' LIMIT 1),
  mun AS (SELECT m.id FROM public.municipios_ve m JOIN public.estados_ve e ON m.estado_id = e.id WHERE e.code = 'VE-S' AND m.name = 'San Cristóbal' LIMIT 1)
INSERT INTO public.fairs_aliados (fair_id, estado_id, municipio_id, tipo, categoria, nombre, resumen, whatsapp, direccion, horario, is_featured)
SELECT fiss.id, est.id, mun.id, v.tipo, v.categoria, v.nombre, v.resumen, v.whatsapp, v.direccion, v.horario, v.is_featured
FROM fiss, est, mun, (VALUES
  ('empresa', 'Hotel', 'Hotel Dinastía San Cristóbal', 'Tarifas especiales para expositores y visitantes FISS con planta eléctrica y Wi-Fi fibra.', '584147112233', 'Av. Ferrero Tamayo, San Cristóbal', '24 horas', true),
  ('empresa', 'Restaurante', 'Asador Andino Pueblo Nuevo', 'Carnes a la brasa, pizca andina y menú ejecutivo a 5 minutos del Complejo Ferial.', '584247223344', 'Av. España, Pueblo Nuevo', '11:30 am - 11:00 pm', true),
  ('empresa', 'Sportbar', 'Tercer Tiempo Sportbar', 'Pantallas 4K para etapas de la Vuelta al Táchira y música en vivo post-feria.', '584127334455', 'Barrio Obrero, Carrera 21', '4:00 pm - 2:00 am', false),
  ('empresa', 'Café', 'Café Cordillera Espresso Bar', 'Café de especialidad del Táchira, desayunos y espacio coworking con respaldo solar.', '584147445566', 'Las Lomas, San Cristóbal', '7:00 am - 8:00 pm', false)
) AS v(tipo, categoria, nombre, resumen, whatsapp, direccion, horario, is_featured);

-- Seed Sample Di Guiski Trending Items for FISS 2027
WITH fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1)
INSERT INTO public.fairs_diguiski_trending (fair_id, title, title_i18n, category, di_guiski_url, sort_order)
SELECT fiss.id, t.title, t.title_i18n, t.category, t.di_guiski_url, t.sort_order
FROM fiss, (VALUES
  ('Marco Selfie FISS 2027', '{"es":"Marco Selfie FISS 2027","en":"FISS 2027 Selfie Frame","fr":"Cadre Selfie FISS 2027"}'::jsonb, 'marco', 'https://di-guiski.vercel.app/?ref=diferia_fiss27&item=marco_fiss', 1),
  ('Filtro AR Sombrero & Bandera', '{"es":"Filtro AR Sombrero & Bandera","en":"AR Hat & Flag Filter","fr":"Filtre AR Chapeau & Drapeau"}'::jsonb, 'filtro', 'https://di-guiski.vercel.app/?ref=diferia_fiss27&item=filtro_fiss', 2),
  ('Postal Imprimible San Sebastián', '{"es":"Postal Imprimible San Sebastián","en":"Printable San Sebastián Postcard","fr":"Carte Postale Imprimable"}'::jsonb, 'imprimible', 'https://di-guiski.vercel.app/?ref=diferia_fiss27&item=postal_fiss', 3)
) AS t(title, title_i18n, category, di_guiski_url, sort_order);
