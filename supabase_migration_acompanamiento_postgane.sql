-- AYUDA DESPUÉS DE GANAR (acompañamiento de 12 meses). 8 dic 2026.
-- Se corre UNA vez en Supabase → SQL Editor. No toca nada de lo que ya existe.

CREATE TABLE IF NOT EXISTS public.acompanamientos_postgane (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proyecto_id UUID NOT NULL,
    postulacion_id UUID NOT NULL UNIQUE,
    convocatoria_nombre TEXT,
    correo TEXT,
    nombre TEXT,
    exterior BOOLEAN NOT NULL DEFAULT false,
    monto_ganado_cop NUMERIC NOT NULL,
    tasa_registro NUMERIC NOT NULL,
    usd_ganados NUMERIC NOT NULL,
    mensual_usd NUMERIC,
    estado TEXT NOT NULL DEFAULT 'ofrecida',
    ofrecida_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    vence_oferta_en TIMESTAMPTZ NOT NULL,
    aceptada_en TIMESTAMPTZ,
    firma JSONB,
    inicia_en TIMESTAMPTZ,
    proximo_pago_en TIMESTAMPTZ,
    meses_pagados INT NOT NULL DEFAULT 0,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS acompanamientos_postgane_proyecto ON public.acompanamientos_postgane (proyecto_id);
CREATE INDEX IF NOT EXISTS acompanamientos_postgane_estado ON public.acompanamientos_postgane (estado);

CREATE TABLE IF NOT EXISTS public.pagos_postgane (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    acompanamiento_id UUID NOT NULL REFERENCES public.acompanamientos_postgane(id) ON DELETE CASCADE,
    mes INT NOT NULL,
    vence_en TIMESTAMPTZ NOT NULL,
    moneda TEXT,
    monto NUMERIC,
    tasa NUMERIC,
    bold_order_id TEXT,
    bold_payment_id TEXT,
    estado TEXT NOT NULL DEFAULT 'pendiente',
    aviso_enviado_en TIMESTAMPTZ,
    pagado_en TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (acompanamiento_id, mes)
);
CREATE INDEX IF NOT EXISTS pagos_postgane_orden ON public.pagos_postgane (bold_order_id);

-- Solo el servidor (llave de servicio) lee y escribe estas tablas.
ALTER TABLE public.acompanamientos_postgane ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagos_postgane ENABLE ROW LEVEL SECURITY;
