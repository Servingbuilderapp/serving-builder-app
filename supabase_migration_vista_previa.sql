-- VISTA PREVIA ANTES DE PAGAR (7 dic 2026)
-- Corre este archivo UNA vez en Supabase (SQL Editor) ANTES de subir el código nuevo.
-- Es seguro correrlo dos veces.

ALTER TABLE public.proyectos_clientes_serving
  ADD COLUMN IF NOT EXISTS vista_previa_estado TEXT,                       -- null | 'esperando_cita' | 'reunion_hecha'
  ADD COLUMN IF NOT EXISTS vista_previa_agendar_hasta TIMESTAMPTZ,         -- límite para tener la cita agendada
  ADD COLUMN IF NOT EXISTS vista_previa_decidir_hasta TIMESTAMPTZ,         -- 48 horas desde que TERMINA la reunión
  ADD COLUMN IF NOT EXISTS vista_previa_recordatorio_enviado BOOLEAN DEFAULT FALSE;

-- Registro de cierres: guarda QUÉ pasó, nunca datos del cliente (ni nombre, ni correo, ni documento).
CREATE TABLE IF NOT EXISTS public.vista_previa_cierres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proyecto_id UUID,
  motivo TEXT NOT NULL,                      -- 'sin_cita' | 'sin_decision'
  archivos_borrados INTEGER DEFAULT 0,
  cerrado_en TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.vista_previa_cierres ENABLE ROW LEVEL SECURITY;
