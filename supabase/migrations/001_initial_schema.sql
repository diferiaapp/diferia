-- ¡Di Feria! - Initial Database Schema & RLS Policies
-- Compatible with Supabase PostgreSQL 17

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Membership Plans (Bronce, Silver, Gold)
CREATE TABLE IF NOT EXISTS public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL CHECK (slug IN ('bronce', 'silver', 'gold')),
  name TEXT NOT NULL,
  description_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  max_pdfs INTEGER NOT NULL DEFAULT 0,
  max_pdf_mb INTEGER NOT NULL DEFAULT 5,
  allow_raffles BOOLEAN NOT NULL DEFAULT false,
  allow_lead_export BOOLEAN NOT NULL DEFAULT false,
  allow_di_guiski BOOLEAN NOT NULL DEFAULT false,
  featured_placement BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. User Roles (for Stand Admins & Fair Organizers)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'fair_admin', 'stand_admin')) DEFAULT 'stand_admin',
  full_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Fairs (Metaversos)
CREATE TABLE IF NOT EXISTS public.fairs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT NOT NULL DEFAULT '',
  summary_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  active_year INTEGER NOT NULL DEFAULT 2027,
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL CHECK (status IN ('celebrada', 'activa', 'futura')) DEFAULT 'activa',
  location_state TEXT,
  location_municipality TEXT,
  organizer_name TEXT,
  contact_info TEXT,
  logo_url TEXT,
  poster_url TEXT,
  theme_primary TEXT NOT NULL DEFAULT '#EDBBA4',
  theme_secondary TEXT NOT NULL DEFAULT '#B91F1C',
  theme_base TEXT NOT NULL DEFAULT '#FFFFFF',
  di_guiski_url TEXT DEFAULT 'https://di-guiski.vercel.app/',
  travelfest_url TEXT DEFAULT 'https://travelfest58.com/',
  emergency_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Official Venues (Sedes Feriales Oficiales / Pabellones)
CREATE TABLE IF NOT EXISTS public.venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT NOT NULL DEFAULT '',
  summary_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  address TEXT,
  start_date DATE,
  end_date DATE,
  map_image_url TEXT,
  logo_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (fair_id, code)
);

-- 5. Stands (Puestos Comerciales B2B / B2C)
CREATE TABLE IF NOT EXISTS public.stands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  plan_id UUID REFERENCES public.plans(id) ON DELETE SET NULL,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  code TEXT NOT NULL,
  stand_number TEXT NOT NULL DEFAULT '',
  stand_type TEXT NOT NULL CHECK (stand_type IN ('producto', 'servicio')) DEFAULT 'producto',
  category TEXT NOT NULL DEFAULT 'Comercio',
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  summary_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  social_1 TEXT,
  social_2 TEXT,
  address TEXT,
  logo_url TEXT,
  catalog_pdf_url TEXT,
  catalog_highlights TEXT,
  di_guiski_url TEXT,
  travelfest_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (fair_id, code)
);

-- 6. Unified Events (Artístico, Deportivo, Cultural)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  code TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('artistico', 'deportivo', 'cultural')),
  event_type TEXT NOT NULL DEFAULT 'General',
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT NOT NULL DEFAULT '',
  summary_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  location_detail TEXT,
  whatsapp TEXT,
  social_1 TEXT,
  di_guiski_url TEXT,
  travelfest_url TEXT,
  poster_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (fair_id, code)
);

-- 7. Raffles & Contests (Rifas y Concursos)
CREATE TABLE IF NOT EXISTS public.raffles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  stand_id UUID REFERENCES public.stands(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT NOT NULL DEFAULT '',
  prize TEXT NOT NULL DEFAULT '',
  draw_date TIMESTAMPTZ,
  recurrence TEXT DEFAULT 'unica',
  responsible_type TEXT NOT NULL CHECK (responsible_type IN ('app', 'feria', 'stand')) DEFAULT 'stand',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Sponsors & News
CREATE TABLE IF NOT EXISTS public.sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  tier TEXT DEFAULT 'oficial',
  logo_url TEXT,
  website_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fair_news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  news_type TEXT DEFAULT 'oficial',
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT,
  external_url TEXT
);

-- 9. Anonymous Visitor Persistence (No-Login Offline-First)
CREATE TABLE IF NOT EXISTS public.visitor_profiles (
  visitor_uuid UUID PRIMARY KEY,
  full_name TEXT,
  whatsapp TEXT,
  email TEXT,
  company TEXT,
  preferred_lang TEXT NOT NULL DEFAULT 'es' CHECK (preferred_lang IN ('es', 'en', 'fr')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Idempotent Offline-Synced Tables
CREATE TABLE IF NOT EXISTS public.stand_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id TEXT UNIQUE NOT NULL,
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  stand_id UUID NOT NULL REFERENCES public.stands(id) ON DELETE CASCADE,
  visitor_uuid UUID NOT NULL,
  visitor_name TEXT NOT NULL,
  visitor_whatsapp TEXT NOT NULL,
  visitor_company TEXT,
  notes TEXT,
  lead_type TEXT NOT NULL CHECK (lead_type IN ('b2c', 'b2b')) DEFAULT 'b2c',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.raffle_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id TEXT UNIQUE NOT NULL,
  raffle_id UUID NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
  stand_id UUID REFERENCES public.stands(id) ON DELETE CASCADE,
  visitor_uuid UUID NOT NULL,
  visitor_name TEXT NOT NULL,
  visitor_whatsapp TEXT NOT NULL,
  ticket_code TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.visitor_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id TEXT UNIQUE NOT NULL,
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  stand_id UUID REFERENCES public.stands(id) ON DELETE SET NULL,
  visitor_uuid UUID NOT NULL,
  note_text TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stand_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id TEXT UNIQUE NOT NULL,
  fair_id UUID NOT NULL REFERENCES public.fairs(id) ON DELETE CASCADE,
  stand_id UUID NOT NULL REFERENCES public.stands(id) ON DELETE CASCADE,
  visitor_uuid UUID NOT NULL,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast queries & analytics
CREATE INDEX IF NOT EXISTS idx_stands_fair ON public.stands(fair_id);
CREATE INDEX IF NOT EXISTS idx_stands_owner ON public.stands(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_events_fair ON public.events(fair_id);
CREATE INDEX IF NOT EXISTS idx_leads_stand ON public.stand_leads(stand_id);
CREATE INDEX IF NOT EXISTS idx_scans_stand ON public.stand_scans(stand_id);
CREATE INDEX IF NOT EXISTS idx_tickets_visitor ON public.raffle_tickets(visitor_uuid);

-- Helper function for RLS role checks
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('super_admin', 'fair_admin')
  );
$$;

-- Enable Row Level Security
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raffles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fair_news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visitor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stand_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raffle_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visitor_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stand_scans ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (Catalog for PWA Offline Cache)
CREATE POLICY "Public read plans" ON public.plans FOR SELECT USING (true);
CREATE POLICY "Public read fairs" ON public.fairs FOR SELECT USING (is_active = true OR public.is_super_admin());
CREATE POLICY "Public read venues" ON public.venues FOR SELECT USING (true);
CREATE POLICY "Public read stands" ON public.stands FOR SELECT USING (is_active = true OR owner_user_id = auth.uid() OR public.is_super_admin());
CREATE POLICY "Public read events" ON public.events FOR SELECT USING (true);
CREATE POLICY "Public read raffles" ON public.raffles FOR SELECT USING (is_active = true OR public.is_super_admin());
CREATE POLICY "Public read sponsors" ON public.sponsors FOR SELECT USING (true);
CREATE POLICY "Public read news" ON public.fair_news FOR SELECT USING (true);

-- Anonymous Visitor Sync Policies (Idempotent inserts)
CREATE POLICY "Visitor upsert profile" ON public.visitor_profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Visitor update profile" ON public.visitor_profiles FOR UPDATE USING (true);
CREATE POLICY "Visitor read profile" ON public.visitor_profiles FOR SELECT USING (true);

CREATE POLICY "Visitor insert lead" ON public.stand_leads FOR INSERT WITH CHECK (true);
CREATE POLICY "Visitor insert ticket" ON public.raffle_tickets FOR INSERT WITH CHECK (true);
CREATE POLICY "Visitor read tickets" ON public.raffle_tickets FOR SELECT USING (true);
CREATE POLICY "Visitor insert note" ON public.visitor_notes FOR INSERT WITH CHECK (true);
CREATE POLICY "Visitor read notes" ON public.visitor_notes FOR SELECT USING (true);
CREATE POLICY "Visitor insert scan" ON public.stand_scans FOR INSERT WITH CHECK (true);

-- Stand Admin Policies (Scoped to owned stands)
CREATE POLICY "Stand admin update own stand" ON public.stands
  FOR UPDATE USING (owner_user_id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Stand admin read own leads" ON public.stand_leads
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.stands s WHERE s.id = stand_id AND s.owner_user_id = auth.uid())
    OR public.is_super_admin()
  );

CREATE POLICY "Stand admin manage own raffles" ON public.raffles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.stands s WHERE s.id = stand_id AND s.owner_user_id = auth.uid())
    OR public.is_super_admin()
  );

CREATE POLICY "Stand admin read own scans" ON public.stand_scans
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.stands s WHERE s.id = stand_id AND s.owner_user_id = auth.uid())
    OR public.is_super_admin()
  );

-- Super Admin Full Management Policies
CREATE POLICY "Super admin manage fairs" ON public.fairs FOR ALL USING (public.is_super_admin());
CREATE POLICY "Super admin manage venues" ON public.venues FOR ALL USING (public.is_super_admin());
CREATE POLICY "Super admin manage stands" ON public.stands FOR ALL USING (public.is_super_admin());
CREATE POLICY "Super admin manage events" ON public.events FOR ALL USING (public.is_super_admin());
CREATE POLICY "Super admin manage plans" ON public.plans FOR ALL USING (public.is_super_admin());
CREATE POLICY "Super admin manage sponsors" ON public.sponsors FOR ALL USING (public.is_super_admin());
CREATE POLICY "Super admin manage news" ON public.fair_news FOR ALL USING (public.is_super_admin());
CREATE POLICY "User read own role" ON public.user_roles FOR SELECT USING (user_id = auth.uid() OR public.is_super_admin());
