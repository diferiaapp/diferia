-- ¡Di Feria! - Migration 007: Custom backing images per Fair for the 4 Home category cards

ALTER TABLE public.fairs
  ADD COLUMN IF NOT EXISTS backing_espectaculos TEXT,
  ADD COLUMN IF NOT EXISTS backing_deportes TEXT,
  ADD COLUMN IF NOT EXISTS backing_aliados TEXT,
  ADD COLUMN IF NOT EXISTS backing_expoferias TEXT;
