-- ¡Di Feria! - Migration 012: Add tipo_entrada to public.events

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS tipo_entrada TEXT NOT NULL DEFAULT 'Entrada Libre'
  CHECK (tipo_entrada IN ('Entrada Libre', 'Entrada Paga', 'Invitación', 'Solo Miembros'));
