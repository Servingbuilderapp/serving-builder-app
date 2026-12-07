import { NextRequest, NextResponse } from 'next/server'
import { motorAutorizado } from '@/lib/candadoMotores'
import { buildEmailTemplate, sendEmail } from '@/lib/email'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { SITIO_PUBLICO } from '@/lib/sitio'
import {
  armarInformeSemanal,
  COLUMNAS_PROYECTO_INFORME,
  ESTADOS_CON_PAGO_CONFIRMADO,
  informeSemanalAHtmlCorreo,
  vigenciaDelPlan,
} from '@/lib/informeSemanalEstructuracion'

/**
 * INFORME SEMANAL — correo de cada lunes (programado en vercel.json) para los
 * clientes de estructuración con el pago confirmado y el plan vigente. También
 * sale una última vez la semana en que el plan termina.
 *
 * Probar a mano con /api/informe-semanal?probar=1
 * (no envía nada, solo dice a quién le escribiría).
 */

export const maxDuration = 300

const DIA_MS = 86400000

type Fila = Parameters<typeof armarInformeSemanal>[1] & { correo_cliente: string | null; nombre_cliente: string | null }

export async function GET(req: NextRequest) {
  if (!(await motorAutorizado(req, null))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const soloProbar = req.nextUrl.searchParams.get('probar') === '1'
  const ahora = new Date()

  const { data: filas, error } = await supabaseAdmin
    .from('proyectos_clientes_serving')
    .select(`${COLUMNAS_PROYECTO_INFORME}, correo_cliente, nombre_cliente`)
    .in('estado_actual', ESTADOS_CON_PAGO_CONFIRMADO)
    .not('correo_cliente', 'is', null)
    .limit(1000)

  if (error) {
    console.error('[informe-semanal] Error leyendo proyectos:', error)
    return NextResponse.json({ error: 'Error leyendo proyectos' }, { status: 500 })
  }

  // Plan vigente, o que terminó en los últimos 7 días (ese recibe su último informe).
  const porEnviar = ((filas || []) as unknown as Fila[]).filter(
    (f) => vigenciaDelPlan(f).fin.getTime() >= ahora.getTime() - 7 * DIA_MS,
  )

  if (soloProbar) {
    return NextResponse.json({ probar: true, porEnviar: porEnviar.map((f) => f.correo_cliente) })
  }

  let enviados = 0
  for (const fila of porEnviar) {
    try {
      const informe = await armarInformeSemanal(supabaseAdmin, fila, ahora)
      const nombre = (fila.nombre_cliente || '').trim().split(/\s+/)[0]
      const html = buildEmailTemplate({
        title: 'Tu informe de la semana',
        greeting: nombre ? `Hola, ${nombre}:` : 'Hola:',
        bodyLines: [
          `Así va tu proyecto «${informe.nombreProyecto.replace(/</g, '&lt;')}» esta semana:`,
          ...informeSemanalAHtmlCorreo(informe),
          'Ábrelo completo en tu panel y guárdalo en PDF.',
        ],
        ctaText: 'Ver mi informe',
        ctaUrl: `${SITIO_PUBLICO}/mi-informe-semanal`,
      })
      const r = await sendEmail({
        to: String(fila.correo_cliente).trim(),
        subject: 'Tu informe de la semana · Arquitectura Digital',
        html,
      })
      if (r.success) enviados++
    } catch (e) {
      console.error('[informe-semanal] No se pudo enviar el informe del proyecto', fila.id, e)
    }
  }

  return NextResponse.json({ ok: true, enviados, porEnviar: porEnviar.length })
}
