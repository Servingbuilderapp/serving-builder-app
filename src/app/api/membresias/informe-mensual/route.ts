import { NextRequest, NextResponse } from 'next/server'
import { motorAutorizado } from '@/lib/candadoMotores'
import { buildEmailTemplate, sendEmail } from '@/lib/email'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { periodoMensual } from '@/lib/membresiasUso'
import { SITIO_PUBLICO } from '@/lib/sitio'
import { armarInformeMensual, informeAHtmlCorreo, type MembresiaParaInforme } from '@/lib/informeMensualMembresia'

/**
 * ENTREGABLE MENSUAL — correo de cierre de mes (una vez al día, programado en vercel.json).
 *
 * Busca las membresías cuyo mes se cerró en las últimas 24 horas y le manda a cada
 * miembro su informe del mes que terminó, con el enlace a /mi-informe para verlo
 * completo y guardarlo en PDF. Como corre una vez al día y solo mira las últimas
 * 24 horas, cada informe sale una sola vez.
 *
 *   - Pago mensual: el mes cierra en fecha_proximo_pago.
 *   - Pago anual: el mes cierra cada mes, contado desde fecha_inicio.
 *
 * Probar a mano con /api/membresias/informe-mensual?probar=1
 * (no envía nada, solo dice a quién le escribiría).
 */

export const maxDuration = 300

type Fila = MembresiaParaInforme & { correo_cliente: string | null; nombre_cliente?: string | null }

export async function GET(req: NextRequest) {
  if (!(await motorAutorizado(req, null))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const soloProbar = req.nextUrl.searchParams.get('probar') === '1'
  const ahora = new Date()
  const hace24h = new Date(ahora.getTime() - 24 * 60 * 60 * 1000)

  const { data: filas, error } = await supabaseAdmin
    .from('membresias_clientes')
    .select('id, nivel, ciclo, fecha_inicio, fecha_proximo_pago, correo_cliente')
    .eq('estado', 'activa')
    .not('fecha_inicio', 'is', null)

  if (error) {
    console.error('[informe-mensual] Error leyendo membresias_clientes:', error)
    return NextResponse.json({ error: 'Error leyendo membresías' }, { status: 500 })
  }

  // Cada membresía cuyo mes cerró en las últimas 24 horas, con una fecha dentro del mes que cerró.
  const porEnviar: { fila: Fila; referencia: Date }[] = []
  for (const fila of (filas || []) as Fila[]) {
    if (!fila.correo_cliente || !fila.fecha_inicio) continue
    if (fila.ciclo === 'anual') {
      const { desde } = periodoMensual(fila.fecha_inicio, ahora)
      if (desde.getTime() > new Date(fila.fecha_inicio).getTime() && desde >= hace24h && desde <= ahora) {
        porEnviar.push({ fila, referencia: new Date(desde.getTime() - 1000) })
      }
    } else if (fila.fecha_proximo_pago) {
      const cierre = new Date(fila.fecha_proximo_pago)
      if (cierre >= hace24h && cierre <= ahora) {
        porEnviar.push({ fila, referencia: new Date(cierre.getTime() - 1000) })
      }
    }
  }

  if (soloProbar) {
    return NextResponse.json({ probar: true, porEnviar: porEnviar.map((p) => p.fila.correo_cliente) })
  }

  let enviados = 0
  for (const { fila, referencia } of porEnviar) {
    try {
      const correo = String(fila.correo_cliente).trim().toLowerCase()
      const informe = await armarInformeMensual(supabaseAdmin, correo, fila, referencia)
      const html = buildEmailTemplate({
        title: 'Tu informe del mes',
        greeting: 'Hola,',
        bodyLines: [
          `Se cerró tu mes de membresía ${informe.nombreNivel}. Este es el resumen de cómo te fue:`,
          ...informeAHtmlCorreo(informe),
          'Ábrelo completo en tu panel y guárdalo en PDF. Para seguir con tus proyectos y con Centinela, renueva tu membresía.',
        ],
        ctaText: 'Ver mi informe',
        ctaUrl: `${SITIO_PUBLICO}/mi-informe`,
      })
      const r = await sendEmail({ to: correo, subject: 'Tu informe del mes · Arquitectura Digital', html })
      if (r.success) enviados++
    } catch (e) {
      console.error('[informe-mensual] No se pudo enviar el informe de', fila.id, e)
    }
  }

  return NextResponse.json({ ok: true, enviados, porEnviar: porEnviar.length })
}
