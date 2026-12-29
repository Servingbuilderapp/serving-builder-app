import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { buscarAliado } from '@/lib/aliados'
import {
  RESPUESTAS_VACIAS,
  VERSION_CITA,
  faltantes,
  puedeAgendar,
  type CampoCita,
  type RespuestasCita,
} from '@/lib/diagnosticoCita'

const MAXIMO_LETRAS = 3000

/** Guarda el diagnóstico con cita. No usa la IA: el proyecto se estructura en vivo, en la cita. */
export async function POST(req: Request) {
  try {
    const cuerpo = (await req.json()) as Record<string, unknown>
    const r: RespuestasCita = { ...RESPUESTAS_VACIAS }
    for (const campo of Object.keys(RESPUESTAS_VACIAS) as CampoCita[]) {
      if (typeof cuerpo[campo] === 'string') r[campo] = (cuerpo[campo] as string).trim().slice(0, MAXIMO_LETRAS)
    }
    // Quien tenía la página abierta antes de que existiera esta pregunta no pierde su diagnóstico.
    if (cuerpo.decision === undefined) r.decision = 'Sin responder'
    if ([1, 2, 3, 4].some((paso) => faltantes(paso, r).length > 0)) {
      return NextResponse.json({ error: 'Faltan respuestas por completar.' }, { status: 400 })
    }

    const aliado = await buscarAliado(cuerpo.aliado)
    const codigo = randomBytes(18).toString('base64url')
    const { error } = await supabaseAdmin.from('diagnosticos').insert({
      nombre: r.nombre,
      empresa: r.organizacion,
      email: r.email.toLowerCase(),
      whatsapp: r.whatsapp,
      tipo_proyecto: r.nombreProyecto,
      monto_objetivo: `${r.presupuesto} ${r.moneda}`,
      descripcion: r.descripcionGeneral,
      // Estas columnas las llenaba la IA. Van con un valor neutro por si la tabla las exige.
      estado_legal: '',
      tipo_financiamiento: 'no_definido',
      score_preparacion_convocatorias: 0,
      plan_recomendado: 'esencial',
      codigo_acceso: codigo,
      datos_formulario: { ...r, version: VERSION_CITA, ...(aliado ? { aliado: aliado.nombre } : {}) },
    })
    if (error) throw error

    return NextResponse.json({ codigo, agenda: puedeAgendar(r.inversion) })
  } catch (error) {
    console.error('Error en /api/diagnostico-cita:', error)
    return NextResponse.json({ error: 'No pudimos guardar tu diagnóstico. Intenta de nuevo.' }, { status: 500 })
  }
}
