-- ¡Di Feria! - Seed Data (Plans + FISS 2027 Pilot)

INSERT INTO public.plans (slug, name, description_i18n, max_pdfs, max_pdf_mb, allow_raffles, allow_lead_export, allow_di_guiski, featured_placement, sort_order)
VALUES
  (
    'bronce',
    'Bronce',
    '{"es": "Presencia básica en el directorio digital y contacto directo por WhatsApp.", "en": "Basic presence in the digital directory and direct WhatsApp contact.", "fr": "Présence de base dans l''annuaire numérique et contact WhatsApp direct."}'::jsonb,
    0, 0, false, false, false, false, 1
  ),
  (
    'silver',
    'Silver',
    '{"es": "Catálogo PDF, captura de leads B2B/B2C y gestión de rifa propia en el stand.", "en": "PDF catalog, B2B/B2C lead capture, and own stand raffle management.", "fr": "Catalogue PDF, capture de leads B2B/B2C et gestion de tombola du stand."}'::jsonb,
    2, 5, true, true, false, false, 2
  ),
  (
    'gold',
    'Gold',
    '{"es": "Todo lo de Silver + posicionamiento destacado y experiencia interactiva en Di Guiski.", "en": "Everything in Silver + featured placement and interactive Di Guiski experience.", "fr": "Tout Silver + mise en avant et expérience interactive Di Guiski."}'::jsonb,
    5, 10, true, true, true, true, 3
  )
ON CONFLICT (slug) DO NOTHING;

-- FISS 2027 Pilot Fair
INSERT INTO public.fairs (
  code, slug, name, name_i18n, summary, summary_i18n, active_year,
  start_date, end_date, status, location_state, location_municipality,
  organizer_name, theme_primary, theme_secondary, theme_base,
  di_guiski_url, travelfest_url, emergency_url
)
VALUES (
  'FISS2027',
  'fiss27',
  'Feria Internacional de San Sebastián 2027',
  '{"es": "Feria Internacional de San Sebastián 2027", "en": "San Sebastián International Fair 2027", "fr": "Foire Internationale de San Sebastián 2027"}'::jsonb,
  'El primer recinto ferial inteligente de Venezuela: comercio, ganadería, ciclismo, conciertos y cultura en San Cristóbal.',
  '{"es": "El primer recinto ferial inteligente de Venezuela: comercio, ganadería, ciclismo, conciertos y cultura en San Cristóbal.", "en": "Venezuela''s first smart fairground: commerce, livestock, cycling, concerts, and culture in San Cristóbal.", "fr": "Le premier parc des expositions intelligent du Venezuela : commerce, élevage, cyclisme, concerts et culture à San Cristóbal."}'::jsonb,
  2027,
  '2027-01-15',
  '2027-01-31',
  'activa',
  'Táchira',
  'San Cristóbal',
  'Comité Organizador FISS & Gremios',
  '#EDBBA4',
  '#B91F1C',
  '#FFFFFF',
  'https://di-guiski.vercel.app/',
  'https://travelfest58.com/',
  'https://wa.me/584140000000?text=Emergencia%20FISS%202027'
)
ON CONFLICT (code) DO NOTHING;

-- Venues for FISS 2027
WITH fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1)
INSERT INTO public.venues (fair_id, code, name, name_i18n, summary, summary_i18n, address, sort_order)
SELECT
  fiss.id, v.code, v.name, v.name_i18n, v.summary, v.summary_i18n, v.address, v.sort_order
FROM fiss, (VALUES
  ('PAB-VEN', 'Pabellón Venezuela', '{"es": "Pabellón Venezuela", "en": "Venezuela Pavilion", "fr": "Pavillon Venezuela"}'::jsonb, 'Zona comercial principal, tecnología, industria y comercio B2B.', '{"es": "Zona comercial principal, tecnología, industria y comercio B2B.", "en": "Main commercial zone, tech, industry and B2B trade.", "fr": "Zone commerciale principale, technologie, industrie et commerce B2B."}'::jsonb, 'Complejo Ferial Pueblo Nuevo', 1),
  ('ASOGATA', 'Parque Exposición ASOGATA', '{"es": "Parque Exposición ASOGATA", "en": "ASOGATA Livestock Park", "fr": "Parc d''Exposition ASOGATA"}'::jsonb, 'Ganadería, agroindustria, maquinaria agrícola y genética.', '{"es": "Ganadería, agroindustria, maquinaria agrícola y genética.", "en": "Livestock, agribusiness, agricultural machinery and genetics.", "fr": "Élevage, agro-industrie, machines agricoles et génétique."}'::jsonb, 'Av. Universidad, Pueblo Nuevo', 2),
  ('PLAZA-CON', 'Plaza de Conciertos y Cultura', '{"es": "Plaza de Conciertos y Cultura", "en": "Concerts & Culture Plaza", "fr": "Place des Concerts et Culture"}'::jsonb, 'Megaconciertos, Elección de la Reina, desfiles y gastronomía.', '{"es": "Megaconciertos, Elección de la Reina, desfiles y gastronomía.", "en": "Mega concerts, Queen pageant, parades and gastronomy.", "fr": "Méga concerts, élection de la Reine, défilés et gastronomie."}'::jsonb, 'Pueblo Nuevo, San Cristóbal', 3)
) AS v(code, name, name_i18n, summary, summary_i18n, address, sort_order)
ON CONFLICT (fair_id, code) DO NOTHING;

-- Sample Stands
WITH
  fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1),
  v_pab AS (SELECT id FROM public.venues WHERE code = 'PAB-VEN' LIMIT 1),
  v_aso AS (SELECT id FROM public.venues WHERE code = 'ASOGATA' LIMIT 1),
  p_gold AS (SELECT id FROM public.plans WHERE slug = 'gold' LIMIT 1),
  p_silver AS (SELECT id FROM public.plans WHERE slug = 'silver' LIMIT 1),
  p_bronce AS (SELECT id FROM public.plans WHERE slug = 'bronce' LIMIT 1)
INSERT INTO public.stands (
  fair_id, venue_id, plan_id, code, stand_number, stand_type, category,
  name, summary, summary_i18n, whatsapp, email, social_1,
  catalog_highlights, di_guiski_url, is_featured
)
SELECT
  fiss.id, v_aso.id, p_gold.id, 'STAND_104', 'A-104', 'producto', 'Agroindustria & Genética',
  'Hacienda Los Andes Genética',
  'Semen bovino de alta genética, asesoría veterinaria y equipos de ordeño solar.',
  '{"es": "Semen bovino de alta genética, asesoría veterinaria y equipos de ordeño solar.", "en": "High-genetics bovine semen, veterinary consulting and solar milking equipment.", "fr": "Génétique bovine de pointe, conseil vétérinaire et équipement de traite solaire."}'::jsonb,
  '584147001122', 'contacto@losandesgenetica.ve', '@losandesgenetica',
  'Catálogo 2027: Toros Brahman Rojo, Girolando F1 y kits solares para fincas.',
  'https://di-guiski.vercel.app/?ref=diferia_fiss27&stand=STAND_104',
  true
FROM fiss, v_aso, p_gold
UNION ALL
SELECT
  fiss.id, v_pab.id, p_silver.id, 'STAND_208', 'B-208', 'servicio', 'Tecnología & Energía',
  'Andes Solar & Conectividad',
  'Inversores híbridos, bancos de baterías LiFePO4 y enlaces Starlink para comercios.',
  '{"es": "Inversores híbridos, bancos de baterías LiFePO4 y enlaces Starlink para comercios.", "en": "Hybrid inverters, LiFePO4 battery banks and Starlink links for businesses.", "fr": "Onduleurs hybrides, batteries LiFePO4 et liaisons Starlink pour commerces."}'::jsonb,
  '584127003344', 'ventas@andessolar.ve', '@andessolar.ve',
  'Planes de respaldo eléctrico de 3kW a 15kW con instalación en Táchira y Mérida.',
  NULL,
  false
FROM fiss, v_pab, p_silver
UNION ALL
SELECT
  fiss.id, v_pab.id, p_bronce.id, 'STAND_312', 'C-312', 'producto', 'Gastronomía & Café',
  'Café Páramo Tostadores',
  'Café de especialidad de altura cultivado en Rubio y Delicias. Venta al mayor y detal.',
  '{"es": "Café de especialidad de altura cultivado en Rubio y Delicias. Venta al mayor y detal.", "en": "High-altitude specialty coffee grown in Rubio and Delicias. Wholesale and retail.", "fr": "Café de spécialité d''altitude cultivé à Rubio et Delicias. Gros et détail."}'::jsonb,
  '584247005566', 'hola@cafeparamo.ve', '@cafeparamo',
  'Grano entero y molido: Bourbon Rosado, Caturra y Geisha.',
  NULL,
  false
FROM fiss, v_pab, p_bronce
ON CONFLICT (fair_id, code) DO NOTHING;

-- Sample Raffles
WITH
  fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1),
  s104 AS (SELECT id FROM public.stands WHERE code = 'STAND_104' LIMIT 1),
  s208 AS (SELECT id FROM public.stands WHERE code = 'STAND_208' LIMIT 1)
INSERT INTO public.raffles (fair_id, stand_id, title, title_i18n, description, prize, draw_date, responsible_type)
SELECT
  fiss.id, s104.id, 'Gran Rifa Kit Solar Ganadero',
  '{"es": "Gran Rifa Kit Solar Ganadero", "en": "Livestock Solar Kit Raffle", "fr": "Grande Tombola Kit Solaire Élevage"}'::jsonb,
  'Participa dejando tu contacto en el Stand A-104.', 'Kit de cerca eléctrica solar + termo de inseminación', '2027-01-30T19:00:00-04:00'::timestamptz, 'stand'
FROM fiss, s104
WHERE NOT EXISTS (SELECT 1 FROM public.raffles WHERE stand_id = s104.id AND title = 'Gran Rifa Kit Solar Ganadero')
UNION ALL
SELECT
  fiss.id, s208.id, 'Sorteo Estación Portátil 1000W',
  '{"es": "Sorteo Estación Portátil 1000W", "en": "1000W Portable Power Station Giveaway", "fr": "Tirage Station Portable 1000W"}'::jsonb,
  'Escanea el QR del Stand B-208 para participar.', 'Estación de energía portátil LiFePO4 1000W', '2027-01-31T18:00:00-04:00'::timestamptz, 'stand'
FROM fiss, s208
WHERE NOT EXISTS (SELECT 1 FROM public.raffles WHERE stand_id = s208.id AND title = 'Sorteo Estación Portátil 1000W');

-- Sample Events
WITH
  fiss AS (SELECT id FROM public.fairs WHERE code = 'FISS2027' LIMIT 1),
  v_plaza AS (SELECT id FROM public.venues WHERE code = 'PLAZA-CON' LIMIT 1),
  v_aso AS (SELECT id FROM public.venues WHERE code = 'ASOGATA' LIMIT 1)
INSERT INTO public.events (fair_id, venue_id, code, category, event_type, name, name_i18n, summary, summary_i18n, starts_at, location_detail)
SELECT
  fiss.id, v_plaza.id, 'EVT-VUELTA', 'deportivo', 'Ciclismo Internacional',
  'Etapa Circuito Vuelta al Táchira',
  '{"es": "Etapa Circuito Vuelta al Táchira", "en": "Vuelta al Táchira Circuit Stage", "fr": "Étape Circuit Vuelta al Táchira"}'::jsonb,
  'Llegada tradicional en las avenidas España y 19 de Abril.',
  '{"es": "Llegada tradicional en las avenidas España y 19 de Abril.", "en": "Traditional finish along España and 19 de Abril avenues.", "fr": "Arrivée traditionnelle sur les avenues España et 19 de Abril."}'::jsonb,
  '2027-01-24T09:30:00-04:00'::timestamptz, 'Av. España, Pueblo Nuevo'
FROM fiss, v_plaza
UNION ALL
SELECT
  fiss.id, v_plaza.id, 'EVT-REINA', 'cultural', 'Reinado y Desfile',
  'Elección y Coronación de la Reina FISS',
  '{"es": "Elección y Coronación de la Reina FISS", "en": "FISS Queen Pageant & Coronation", "fr": "Élection et Couronnement de la Reine FISS"}'::jsonb,
  'Gala central de belleza, música y tradición tachirense.',
  '{"es": "Gala central de belleza, música y tradición tachirense.", "en": "Main gala of beauty, music and Táchira tradition.", "fr": "Gala central de beauté, musique et tradition du Táchira."}'::jsonb,
  '2027-01-22T20:00:00-04:00'::timestamptz, 'Plaza de Conciertos Pueblo Nuevo'
FROM fiss, v_plaza
UNION ALL
SELECT
  fiss.id, v_aso.id, 'EVT-SUBASTA', 'artistico', 'Música & Subasta',
  'Noche Llanera y Subasta Élite ASOGATA',
  '{"es": "Noche Llanera y Subasta Élite ASOGATA", "en": "Llanera Music Night & ASOGATA Elite Auction", "fr": "Soirée Llanera et Enchères Élite ASOGATA"}'::jsonb,
  'Presentación de artistas nacionales tras el juzgamiento Brahman.',
  '{"es": "Presentación de artistas nacionales tras el juzgamiento Brahman.", "en": "National artists live after the Brahman cattle judging.", "fr": "Artistes nationaux en direct après le concours Brahman."}'::jsonb,
  '2027-01-25T19:00:00-04:00'::timestamptz, 'Óvalo Central ASOGATA'
FROM fiss, v_aso
ON CONFLICT (fair_id, code) DO NOTHING;
