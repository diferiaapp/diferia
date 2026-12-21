-- ¡Di Feria! - Migration 004: Grant Schema & Table Privileges for anon & authenticated
-- PostgreSQL checks table-level GRANTs before evaluating RLS policies.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public catalog read access (RLS controls active rows)
GRANT SELECT ON
  public.plans,
  public.fairs,
  public.fairs_expos,
  public.venues,
  public.stands,
  public.events,
  public.raffles,
  public.sponsors,
  public.fair_news
TO anon, authenticated;

-- Anonymous visitor offline-sync tables (RLS controls access)
GRANT SELECT, INSERT, UPDATE ON public.visitor_profiles TO anon, authenticated;
GRANT SELECT, INSERT ON
  public.stand_leads,
  public.raffle_tickets,
  public.visitor_notes,
  public.stand_scans
TO anon, authenticated;

-- Authenticated portal access (RLS scopes stand_admin vs super_admin)
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
