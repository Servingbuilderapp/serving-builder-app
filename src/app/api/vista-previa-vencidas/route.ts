import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { motorAutorizado } from '@/lib/candadoMotores'
import { buildEmailTemplate, sendEmail } from '@/lib/email'
import { cerrarVistaPrevia, formatoFechaColombia } from '@/lib/vistaPrevia'

/**
 * RELOJ DE LA VISTA PREVIA — se llama una vez al día desde vercel.json.
 *
 * Para cada proyecto con vista previa abierta:
 *   - Si ya no está pendiente de pago (pagó), se apaga el reloj.
 *   - Esperando cita: si pasó el límite para agendar → se cierra y se borra todo.
 *     Si falta 48 horas o menos y no se ha avisado → recordatorio con la fecha exacta
 *     (el recordatorio NO amplía el plazo).
 *   - Reunión hecha: si pasaron las 48 horas sin decisión → se cierra y se borra todo.
 *
 * Como corre una vez al día, el borrado puede llegar hasta ~24 horas después del plazo.
 * Se puede probar con ?probar=1: no envía ni borra nada, solo muestra qué haría.
 */

export const maxDuration = 300

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const HORAS_AVISO_PREVIO = 48

export async function GET(req: NextRequest) {
  try {
    if (!(await motorAutorizado(req, null))) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    const soloProbar = req.nextUrl.searchParams.get('probar') === '1'
    const ahora = Date.now()

    const { data: proyectos, error } = await supabase
      .from('proyectos_clientes_serving')
      .select(
        'id, nombre_cliente, correo_cliente, nombre_iniciativa, estado_actual, vista_previa_estado, vista_previa_agendar_hasta, vista_previa_decidir_hasta, vista_previa_recordatorio_enviado',
      )
      .not('vista_previa_estado', 'is', null)
    if (error) {
      console.error('Vista previa: no se pudo leer la lista:', JSON.stringify(error))
      return NextResponse.json({ error: 'No se pudo consultar la lista de proyectos' }, { status: 500 })
    }

    const resultado = { apagados: [] as string[], recordatorios: [] as string[], cerrados: [] as string[], errores: [] as string[] }

    for (const p of proyectos || []) {
      const id = String(p.id)
      try {
        if (p.estado_actual !== 'pendiente_pago') {
          if (!soloProbar) {
            await supabase
              .from('proyectos_clientes_serving')
              .update({ vista_previa_estado: null, vista_previa_agendar_hasta: null, vista_previa_decidir_hasta: null })
              .eq('id', id)
          }
          resultado.apagados.push(id)
          continue
        }

        const correo = p.correo_cliente ? String(p.correo_cliente) : ''
        const nombre = p.nombre_cliente ? String(p.nombre_cliente).split(' ')[0] : 'Hola'

        if (p.vista_previa_estado === 'esperando_cita' && p.vista_previa_agendar_hasta) {
          const limite = new Date(p.vista_previa_agendar_hasta).getTime()
          if (limite <= ahora) {
            if (!soloProbar) {
              await cerrarVistaPrevia(id, 'sin_cita')
              if (correo) {
                await sendEmail({
                  to: correo,
                  subject: 'Cerramos tu caso y borramos tus archivos',
                  html: buildEmailTemplate({
                    title: 'Cerramos tu caso',
                    greeting: `${nombre},`,
                    bodyLines: [
                      'No quedó agendada la reunión dentro del plazo, así que cerramos tu caso.',
                      'Como te dijimos desde el principio, borramos de nuestros archivos todo lo que nos enviaste, incluido tu documento. No lo usamos ni lo conservamos.',
                      'Si más adelante quieres retomar, con gusto empezamos de nuevo.',
                    ],
                  }),
                })
              }
            }
            resultado.cerrados.push(id)
          } else if (!p.vista_previa_recordatorio_enviado && limite - ahora <= HORAS_AVISO_PREVIO * 3600 * 1000) {
            if (!soloProbar && correo) {
              const envio = await sendEmail({
                to: correo,
                subject: 'Agenda tu reunión de 15 minutos antes de esta fecha',
                html: buildEmailTemplate({
                  title: 'Agenda tu reunión',
                  greeting: `${nombre},`,
                  bodyLines: [
                    `Tu reunión de 15 minutos debe quedar agendada a más tardar el ${formatoFechaColombia(p.vista_previa_agendar_hasta)}.`,
                    'Este aviso no amplía el plazo. Pasada esa fecha cerramos tu caso y borramos de nuestros archivos todo lo que nos enviaste, incluido tu documento.',
                    'Escríbenos por WhatsApp al 312 333 5966 para agendar.',
                  ],
                  ctaText: 'Agendar por WhatsApp',
                  ctaUrl: 'https://wa.me/573123335966',
                }),
              })
              if (envio.success) {
                await supabase.from('proyectos_clientes_serving').update({ vista_previa_recordatorio_enviado: true }).eq('id', id)
              }
            }
            resultado.recordatorios.push(id)
          }
        }

        if (p.vista_previa_estado === 'reunion_hecha' && p.vista_previa_decidir_hasta) {
          if (new Date(p.vista_previa_decidir_hasta).getTime() <= ahora) {
            if (!soloProbar) {
              await cerrarVistaPrevia(id, 'sin_decision')
              if (correo) {
                await sendEmail({
                  to: correo,
                  subject: 'Cerramos tu caso y borramos tus archivos',
                  html: buildEmailTemplate({
                    title: 'Cerramos tu caso',
                    greeting: `${nombre},`,
                    bodyLines: [
                      'Pasaron las 48 horas después de la reunión y no recibimos tu decisión, así que cerramos tu caso.',
                      'Como te dijimos desde el principio, borramos de nuestros archivos todo lo que nos enviaste, incluido tu documento. No lo usamos ni lo conservamos.',
                      'Si más adelante quieres retomar, con gusto empezamos de nuevo.',
                    ],
                  }),
                })
              }
            }
            resultado.cerrados.push(id)
          }
        }
      } catch (e) {
        console.error(`Vista previa: error con el proyecto ${id}:`, e)
        resultado.errores.push(id)
      }
    }

    return NextResponse.json({ ok: true, probar: soloProbar, revisados: (proyectos || []).length, ...resultado })
  } catch (err) {
    console.error('Error en vista-previa-vencidas:', err)
    return NextResponse.json({ error: 'Error revisando las vistas previas' }, { status: 500 })
  }
}
