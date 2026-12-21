-- ¡Di Feria! - Migration 005: Geopolitical Tables for Venezuela (estados_ve & municipios_ve)
-- Preloads all 24 Federal Entities and all 335 Municipalities with empty flag/coat-of-arms URLs.

CREATE TABLE IF NOT EXISTS public.estados_ve (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT UNIQUE NOT NULL,
  bandera_estado TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.municipios_ve (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estado_id UUID NOT NULL REFERENCES public.estados_ve(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bandera_municipio TEXT,
  escudo_municipio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (estado_id, name)
);

CREATE INDEX IF NOT EXISTS idx_municipios_estado ON public.municipios_ve(estado_id);

-- Add geopolitical references & flag URL to referencable tables
ALTER TABLE public.fairs
  ADD COLUMN IF NOT EXISTS estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edo_bandera TEXT;

ALTER TABLE public.fairs_expos
  ADD COLUMN IF NOT EXISTS estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edo_bandera TEXT;

ALTER TABLE public.venues
  ADD COLUMN IF NOT EXISTS estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edo_bandera TEXT;

ALTER TABLE public.stands
  ADD COLUMN IF NOT EXISTS estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edo_bandera TEXT;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edo_bandera TEXT;

ALTER TABLE public.raffles
  ADD COLUMN IF NOT EXISTS estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edo_bandera TEXT;

ALTER TABLE public.fair_news
  ADD COLUMN IF NOT EXISTS estado_id UUID REFERENCES public.estados_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS municipio_id UUID REFERENCES public.municipios_ve(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edo_bandera TEXT;

ALTER TABLE public.estados_ve ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.municipios_ve ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'estados_ve' AND policyname = 'Public read estados_ve') THEN
    CREATE POLICY "Public read estados_ve" ON public.estados_ve FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'municipios_ve' AND policyname = 'Public read municipios_ve') THEN
    CREATE POLICY "Public read municipios_ve" ON public.municipios_ve FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'estados_ve' AND policyname = 'Super admin manage estados_ve') THEN
    CREATE POLICY "Super admin manage estados_ve" ON public.estados_ve FOR ALL USING (public.is_super_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'municipios_ve' AND policyname = 'Super admin manage municipios_ve') THEN
    CREATE POLICY "Super admin manage municipios_ve" ON public.municipios_ve FOR ALL USING (public.is_super_admin());
  END IF;
END $$;

GRANT SELECT ON public.estados_ve, public.municipios_ve TO anon, authenticated;
GRANT ALL ON public.estados_ve, public.municipios_ve TO authenticated;

-- Preload 24 Federal Entities of Venezuela (bandera_estado left NULL for later upload)
INSERT INTO public.estados_ve (code, name, bandera_estado) VALUES
  ('VE-Z', 'Amazonas', NULL),
  ('VE-B', 'Anzoátegui', NULL),
  ('VE-C', 'Apure', NULL),
  ('VE-D', 'Aragua', NULL),
  ('VE-E', 'Barinas', NULL),
  ('VE-F', 'Bolívar', NULL),
  ('VE-G', 'Carabobo', NULL),
  ('VE-H', 'Cojedes', NULL),
  ('VE-Y', 'Delta Amacuro', NULL),
  ('VE-A', 'Distrito Capital', NULL),
  ('VE-I', 'Falcón', NULL),
  ('VE-J', 'Guárico', NULL),
  ('VE-X', 'La Guaira', NULL),
  ('VE-K', 'Lara', NULL),
  ('VE-L', 'Mérida', NULL),
  ('VE-M', 'Miranda', NULL),
  ('VE-N', 'Monagas', NULL),
  ('VE-O', 'Nueva Esparta', NULL),
  ('VE-P', 'Portuguesa', NULL),
  ('VE-R', 'Sucre', NULL),
  ('VE-S', 'Táchira', NULL),
  ('VE-T', 'Trujillo', NULL),
  ('VE-U', 'Yaracuy', NULL),
  ('VE-V', 'Zulia', NULL)
ON CONFLICT (code) DO NOTHING;

-- Preload all 335 Municipalities of Venezuela (bandera_municipio & escudo_municipio left NULL)
INSERT INTO public.municipios_ve (estado_id, name, bandera_municipio, escudo_municipio)
SELECT e.id, m.name, NULL, NULL
FROM public.estados_ve e
JOIN (VALUES
  -- Amazonas (7)
  ('VE-Z','Alto Orinoco'),('VE-Z','Atabapo'),('VE-Z','Atures'),('VE-Z','Autana'),('VE-Z','Manapiare'),('VE-Z','Maroa'),('VE-Z','Río Negro'),
  -- Anzoátegui (21)
  ('VE-B','Anaco'),('VE-B','Aragua'),('VE-B','Bolívar'),('VE-B','Bruzual'),('VE-B','Cajigal'),('VE-B','Carvajal'),('VE-B','Diego Bautista Urbaneja'),('VE-B','Freites'),('VE-B','Guanipa'),('VE-B','Guanta'),('VE-B','Independencia'),('VE-B','Libertad'),('VE-B','McGregor'),('VE-B','Miranda'),('VE-B','Monagas'),('VE-B','Peñalver'),('VE-B','Píritu'),('VE-B','San Juan de Capistrano'),('VE-B','Santa Ana'),('VE-B','Simón Rodríguez'),('VE-B','Sotillo'),
  -- Apure (7)
  ('VE-C','Achaguas'),('VE-C','Biruaca'),('VE-C','Muñoz'),('VE-C','Páez'),('VE-C','Pedro Camejo'),('VE-C','Rómulo Gallegos'),('VE-C','San Fernando'),
  -- Aragua (18)
  ('VE-D','Bolívar'),('VE-D','Camatagua'),('VE-D','Francisco Linares Alcántara'),('VE-D','Girardot'),('VE-D','José Ángel Lamas'),('VE-D','José Félix Ribas'),('VE-D','José Rafael Revenga'),('VE-D','Libertador'),('VE-D','Mario Briceño Iragorry'),('VE-D','Ocumare de la Costa de Oro'),('VE-D','San Casimiro'),('VE-D','San Sebastián'),('VE-D','Santiago Mariño'),('VE-D','Santos Michelena'),('VE-D','Sucre'),('VE-D','Tovar'),('VE-D','Urdaneta'),('VE-D','Zamora'),
  -- Barinas (12)
  ('VE-E','Alberto Arvelo Torrealba'),('VE-E','Andrés Eloy Blanco'),('VE-E','Antonio José de Sucre'),('VE-E','Arismendi'),('VE-E','Barinas'),('VE-E','Bolívar'),('VE-E','Cruz Paredes'),('VE-E','Ezequiel Zamora'),('VE-E','Obispos'),('VE-E','Pedraza'),('VE-E','Rojas'),('VE-E','Sosa'),
  -- Bolívar (11)
  ('VE-F','Angostura del Orinoco'),('VE-F','Bolivariano Angostura'),('VE-F','Caroní'),('VE-F','Cedeño'),('VE-F','El Callao'),('VE-F','Gran Sabana'),('VE-F','Padre Pedro Chien'),('VE-F','Piar'),('VE-F','Roscio'),('VE-F','Sifontes'),('VE-F','Sucre'),
  -- Carabobo (14)
  ('VE-G','Bejuma'),('VE-G','Carlos Arvelo'),('VE-G','Diego Ibarra'),('VE-G','Guacara'),('VE-G','Juan José Mora'),('VE-G','Libertador'),('VE-G','Los Guayos'),('VE-G','Miranda'),('VE-G','Montalbán'),('VE-G','Naguanagua'),('VE-G','Puerto Cabello'),('VE-G','San Diego'),('VE-G','San Joaquín'),('VE-G','Valencia'),
  -- Cojedes (9)
  ('VE-H','Anzoátegui'),('VE-H','Ezequiel Zamora'),('VE-H','Girardot'),('VE-H','Lima Blanco'),('VE-H','Pao de San Juan Bautista'),('VE-H','Ricaurte'),('VE-H','Rómulo Gallegos'),('VE-H','Tinaco'),('VE-H','Tinaquillo'),
  -- Delta Amacuro (4)
  ('VE-Y','Antonio Díaz'),('VE-Y','Casacoima'),('VE-Y','Pedernales'),('VE-Y','Tucupita'),
  -- Distrito Capital (1)
  ('VE-A','Libertador'),
  -- Falcón (25)
  ('VE-I','Acosta'),('VE-I','Bolívar'),('VE-I','Buchivacoa'),('VE-I','Cacique Manaure'),('VE-I','Carirubana'),('VE-I','Colina'),('VE-I','Dabajuro'),('VE-I','Democracia'),('VE-I','Falcón'),('VE-I','Federación'),('VE-I','Jacura'),('VE-I','Los Taques'),('VE-I','Mauroa'),('VE-I','Miranda'),('VE-I','Monseñor Iturriza'),('VE-I','Palmasola'),('VE-I','Petit'),('VE-I','Píritu'),('VE-I','San Francisco'),('VE-I','Silva'),('VE-I','Sucre'),('VE-I','Tocópero'),('VE-I','Unión'),('VE-I','Urumaco'),('VE-I','Zamora'),
  -- Guárico (15)
  ('VE-J','Camaguán'),('VE-J','Chaguaramas'),('VE-J','El Socorro'),('VE-J','Francisco de Miranda'),('VE-J','José Félix Ribas'),('VE-J','José Tadeo Monagas'),('VE-J','Juan Germán Roscio'),('VE-J','Juan José Rondón'),('VE-J','Julián Mellado'),('VE-J','Leonardo Infante'),('VE-J','Ortiz'),('VE-J','Pedro Zaraza'),('VE-J','San Gerónimo de Guayabal'),('VE-J','San José de Guaribe'),('VE-J','Santa María de Ipire'),
  -- La Guaira (1)
  ('VE-X','Vargas'),
  -- Lara (9)
  ('VE-K','Andrés Eloy Blanco'),('VE-K','Crespo'),('VE-K','Iribarren'),('VE-K','Jiménez'),('VE-K','Morán'),('VE-K','Palavecino'),('VE-K','Simón Planas'),('VE-K','Torres'),('VE-K','Urdaneta'),
  -- Mérida (23)
  ('VE-L','Alberto Adriani'),('VE-L','Andrés Bello'),('VE-L','Antonio Pinto Salinas'),('VE-L','Aricagua'),('VE-L','Arzobispo Chacón'),('VE-L','Campo Elías'),('VE-L','Caracciolo Parra Olmedo'),('VE-L','Cardenal Quintero'),('VE-L','Guaraque'),('VE-L','Julio César Salas'),('VE-L','Justo Briceño'),('VE-L','Libertador'),('VE-L','Miranda'),('VE-L','Obispo Ramos de Lora'),('VE-L','Padre Noguera'),('VE-L','Pueblo Llano'),('VE-L','Rangel'),('VE-L','Rivas Dávila'),('VE-L','Santos Marquina'),('VE-L','Sucre'),('VE-L','Tovar'),('VE-L','Tulio Febres Cordero'),('VE-L','Zea'),
  -- Miranda (21)
  ('VE-M','Acevedo'),('VE-M','Andrés Bello'),('VE-M','Baruta'),('VE-M','Brión'),('VE-M','Buroz'),('VE-M','Carrizal'),('VE-M','Chacao'),('VE-M','Cristóbal Rojas'),('VE-M','El Hatillo'),('VE-M','Guaicaipuro'),('VE-M','Independencia'),('VE-M','Lander'),('VE-M','Los Salias'),('VE-M','Páez'),('VE-M','Paz Castillo'),('VE-M','Pedro Gual'),('VE-M','Plaza'),('VE-M','Simón Bolívar'),('VE-M','Sucre'),('VE-M','Urdaneta'),('VE-M','Zamora'),
  -- Monagas (13)
  ('VE-N','Acosta'),('VE-N','Aguasay'),('VE-N','Bolívar'),('VE-N','Caripe'),('VE-N','Cedeño'),('VE-N','Ezequiel Zamora'),('VE-N','Libertador'),('VE-N','Maturín'),('VE-N','Piar'),('VE-N','Punceres'),('VE-N','Santa Bárbara'),('VE-N','Sotillo'),('VE-N','Uracoa'),
  -- Nueva Esparta (11)
  ('VE-O','Antolín del Campo'),('VE-O','Arismendi'),('VE-O','Díaz'),('VE-O','García'),('VE-O','Gómez'),('VE-O','Maneiro'),('VE-O','Marcano'),('VE-O','Mariño'),('VE-O','Península de Macanao'),('VE-O','Tubores'),('VE-O','Villalba'),
  -- Portuguesa (14)
  ('VE-P','Agua Blanca'),('VE-P','Araure'),('VE-P','Esteller'),('VE-P','Guanare'),('VE-P','Guanarito'),('VE-P','Monseñor José Vicente de Unda'),('VE-P','Ospino'),('VE-P','Páez'),('VE-P','Papelón'),('VE-P','San Genaro de Boconoíto'),('VE-P','San Rafael de Onoto'),('VE-P','Santa Rosalía'),('VE-P','Sucre'),('VE-P','Turén'),
  -- Sucre (15)
  ('VE-R','Andrés Eloy Blanco'),('VE-R','Andrés Mata'),('VE-R','Arismendi'),('VE-R','Benítez'),('VE-R','Bermúdez'),('VE-R','Bolívar'),('VE-R','Cajigal'),('VE-R','Cruz Salmerón Acosta'),('VE-R','Libertador'),('VE-R','Mariño'),('VE-R','Mejía'),('VE-R','Montes'),('VE-R','Ribero'),('VE-R','Sucre'),('VE-R','Valdez'),
  -- Táchira (29)
  ('VE-S','Andrés Bello'),('VE-S','Antonio Rómulo Costa'),('VE-S','Ayacucho'),('VE-S','Bolívar'),('VE-S','Cárdenas'),('VE-S','Córdoba'),('VE-S','Fernández Feo'),('VE-S','Francisco de Miranda'),('VE-S','García de Hevia'),('VE-S','Guásimos'),('VE-S','Independencia'),('VE-S','Jáuregui'),('VE-S','José María Vargas'),('VE-S','Junín'),('VE-S','Libertad'),('VE-S','Libertador'),('VE-S','Lobatera'),('VE-S','Michelena'),('VE-S','Panamericano'),('VE-S','Pedro María Ureña'),('VE-S','Rafael Urdaneta'),('VE-S','Samuel Darío Maldonado'),('VE-S','San Cristóbal'),('VE-S','San Judas Tadeo'),('VE-S','Seboruco'),('VE-S','Simón Rodríguez'),('VE-S','Sucre'),('VE-S','Torbes'),('VE-S','Uribante'),
  -- Trujillo (20)
  ('VE-T','Andrés Bello'),('VE-T','Boconó'),('VE-T','Bolívar'),('VE-T','Candelaria'),('VE-T','Carache'),('VE-T','Escuque'),('VE-T','José Felipe Márquez Cañizales'),('VE-T','Juan Vicente Campo Elías'),('VE-T','La Ceiba'),('VE-T','Miranda'),('VE-T','Monte Carmelo'),('VE-T','Motatán'),('VE-T','Pampán'),('VE-T','Pampanito'),('VE-T','Rafael Rangel'),('VE-T','San Rafael de Carvajal'),('VE-T','Sucre'),('VE-T','Trujillo'),('VE-T','Urdaneta'),('VE-T','Valera'),
  -- Yaracuy (14)
  ('VE-U','Arístides Bastidas'),('VE-U','Bolívar'),('VE-U','Bruzual'),('VE-U','Cocorote'),('VE-U','Independencia'),('VE-U','José Antonio Páez'),('VE-U','La Trinidad'),('VE-U','Manuel Monge'),('VE-U','Nirgua'),('VE-U','Peña'),('VE-U','San Felipe'),('VE-U','Sucre'),('VE-U','Urachiche'),('VE-U','Veroes'),
  -- Zulia (21)
  ('VE-V','Almirante Padilla'),('VE-V','Baralt'),('VE-V','Cabimas'),('VE-V','Catatumbo'),('VE-V','Colón'),('VE-V','Francisco Javier Pulgar'),('VE-V','Guajira'),('VE-V','Jesús Enrique Lossada'),('VE-V','Jesús María Semprún'),('VE-V','La Cañada de Urdaneta'),('VE-V','Lagunillas'),('VE-V','Machiques de Perijá'),('VE-V','Mara'),('VE-V','Maracaibo'),('VE-V','Miranda'),('VE-V','Rosario de Perijá'),('VE-V','San Francisco'),('VE-V','Santa Rita'),('VE-V','Simón Bolívar'),('VE-V','Sucre'),('VE-V','Valmore Rodríguez')
) AS m(estado_code, name) ON e.code = m.estado_code
ON CONFLICT (estado_id, name) DO NOTHING;

-- Link FISS 2027 & Chinita 2026 to their states & municipalities
UPDATE public.fairs
SET estado_id = (SELECT id FROM public.estados_ve WHERE code = 'VE-S'),
    municipio_id = (SELECT m.id FROM public.municipios_ve m JOIN public.estados_ve e ON m.estado_id = e.id WHERE e.code = 'VE-S' AND m.name = 'San Cristóbal'),
    theme_base = '#FAF8F5'
WHERE code = 'FISS2027';

UPDATE public.fairs
SET estado_id = (SELECT id FROM public.estados_ve WHERE code = 'VE-V'),
    municipio_id = (SELECT m.id FROM public.municipios_ve m JOIN public.estados_ve e ON m.estado_id = e.id WHERE e.code = 'VE-V' AND m.name = 'Maracaibo'),
    theme_base = '#FAF8F5'
WHERE code = 'CHINITA26';
