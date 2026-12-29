import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { motorAutorizado } from '@/lib/candadoMotores'
import { buildEmailTemplate, sendEmail } from '@/lib/email'
import { esMinima } from '@/lib/estructuracionMinima'
import {
  cerrarVistaPrevia,
  formatoFechaColombia,
  sumarDias,
  DIAS_PARA_ABONAR,
  DIAS_GUARDADO,
  PRECIO_VISTA_PREVIA_USD,
} from '@/lib/vistaPrevia'

/**
 * RELOJ DE «VER MI PROYECTO ANTES DE PAGAR» (US$97) — se llama una vez al día desde vercel.json.
 *
 * Para cada proyecto que pagó los US$97 y todavía no contrató su plan:
 *   - 'pagada' y el proyecto ya quedó estructurado → pasa a 'lista'. Desde hoy corren
 *     los 7 días calendario del abono y el mes de guardado. Se le avisa al cliente.
 *   - 'lista': 2 días antes de que se acabe el abono → recordatorio (no amplía el plazo).
 *     5 días antes del borrado → aviso. Pasado el mes sin contratar → se borra todo.
 *   - 'conservar' (hay acuerdo verbal o escrito) y 'contratada' (ya firmó un plan) no se tocan.
 *
 * Como corre una vez al día, cada paso puede llegar hasta ~24 horas después.
 * Se puede probar con ?probar=1: no envía ni borra nada, solo muestra qué haría.
 */

export const maxDuration = 300

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const DIAS_AVISO_ABONO = 2
const DIAS_AVISO_BORRADO = 5

type Fila = {
  id: string
  nombre_cliente: string | null
  correo_cliente: string | null
  nombre_iniciativa: string | null
  estado_actual: string | null
  listo_para_encaje: boolean | null
  vista_previa_estado: string | null
  firma_digital: unknown
  vista_previa_abono_hasta: string | null
  vista_previa_borrar_el: string | null
  vista_previa_recordatorio_enviado: boolean | null
  vista_previa_aviso_borrado_enviado: boolean | null
}

export async function GET(req: NextRequest) {
  try {
    if (!(await motorAutorizado(req, null))) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    const soloProbar = req.nextUrl.searchParams.get('probar') === '1'
    const ahora = new Date()
    const origen = req.nextUrl.origin

    const { data, error } = await supabase
      .from('proyectos_clientes_serving')
      .select(
        'id, firma_digital, nombre_cliente, correo_cliente, nombre_iniciativa, estado_actual, listo_para_encaje, vista_previa_estado, vista_previa_abono_hasta, vista_previa_borrar_el, vista_previa_recordatorio_enviado, vista_previa_aviso_borrado_enviado',
      )
      .in('vista_previa_estado', ['pagada', 'lista'])
    if (error) {
      console.error('Vista previa: no se pudo leer la lista:', JSON.stringify(error))
      return NextResponse.json({ error: 'No se pudo consultar la lista de proyectos' }, { status: 500 })
    }

    const resultado = {
      listos: [] as string[],
      avisosAbono: [] as string[],
      avisosBorrado: [] as string[],
      borrados: [] as string[],
      errores: [] as string[],
    }

    for (const p of (data || []) as Fila[]) {
      const id = String(p.id)
      try {
        // Ya pagó su plan por otro camino: el reloj no aplica.
        if (p.estado_actual !== 'pendiente_pago') continue

        const correo = p.correo_cliente ? String(p.correo_cliente) : ''
        const nombre = p.nombre_cliente ? String(p.nombre_cliente).split(' ')[0] : 'Hola'
        const proyecto = p.nombre_iniciativa || 'tu proyecto'
        // Compró la estructuración mínima viable: el documento es suyo y lo descarga en su panel.
        const minima = esMinima(p.firma_digital)

        // 1) Quedó estructurado → empiezan los 7 días del abono y el mes de guardado.
        if (p.vista_previa_estado === 'pagada') {
          if (p.listo_para_encaje !== true) continue
          const abonoHasta = sumarDias(ahora, DIAS_PARA_ABONAR)
          const borrarEl = sumarDias(ahora, DIAS_GUARDADO)
          const { count } = await supabase
            .from('convocatorias_candidatas_proyecto')
            .select('id', { count: 'exact', head: true })
            .eq('id_proyecto', id)
            .eq('seleccionada', true)
          if (!soloProbar) {
            await supabase
              .from('proyectos_clientes_serving')
              .update({
                vista_previa_estado: 'lista',
                vista_previa_lista_en: ahora.toISOString(),
                vista_previa_abono_hasta: abonoHasta.toISOString(),
                vista_previa_borrar_el: borrarEl.toISOString(),
                vista_previa_recordatorio_enviado: false,
                vista_previa_aviso_borrado_enviado: false,
              })
              .eq('id', id)
            if (correo) {
              await sendEmail({
                to: correo,
                subject: minima ? 'Tu documento está listo' : 'Tu proyecto ya está estructurado',
                html: buildEmailTemplate({
                  title: minima ? 'Tu documento está listo' : 'Tu proyecto ya está estructurado',
                  greeting: `${nombre},`,
                  bodyLines: minima ? [
                    `Ya puedes descargar lo esencial de ${proyecto}, en Word o PDF. El documento es tuyo.`,
                    `Guardamos una copia hasta el ${formatoFechaColombia(borrarEl)}. Descárgalo antes.`,
                    `No es la estructuración completa. Si contratas la Estructuración Estratégica o la Élite a más tardar el ${formatoFechaColombia(abonoHasta)}, te descontamos los US$${PRECIO_VISTA_PREVIA_USD}.`,
                  ] : [
                    `Terminamos de estructurar ${proyecto}: árbol de problemas, cadena de valor, presupuesto y todo lo demás.`,
                    count && count > 0
                      ? `Encontramos ${count} ${count === 1 ? 'convocatoria' : 'convocatorias'} con un encaje de 60 % o más.`
                      : 'Seguimos buscando convocatorias con un encaje de 60 % o más para tu proyecto.',
                    `Para postular, elige tu plan desde tu panel. Si contratas la Estructuración Élite, la Estructuración Estratégica o el Plan Impulso a más tardar el ${formatoFechaColombia(abonoHasta)}, te descontamos los US$${PRECIO_VISTA_PREVIA_USD} que ya pagaste.`,
                    `Tu proyecto se guarda hasta el ${formatoFechaColombia(borrarEl)}. Si no contratas, ese día lo borramos.`,
                  ],
                  ctaText: minima ? 'Descargar mi documento' : 'Ver mi panel',
                  ctaUrl: `${origen}/dashboard`,
                }),
              })
            }
          }
          resultado.listos.push(id)
          continue
        }

        // 2) Lista: recordatorio del abono, aviso de borrado y borrado.
        const borrarEl = p.vista_previa_borrar_el ? new Date(p.vista_previa_borrar_el) : null
        const abonoHasta = p.vista_previa_abono_hasta ? new Date(p.vista_previa_abono_hasta) : null

        if (borrarEl && borrarEl.getTime() <= ahora.getTime()) {
          if (!soloProbar) {
            await cerrarVistaPrevia(id, 'mes_vencido')
            if (correo) {
              await sendEmail({
                to: correo,
                subject: minima ? 'Borramos nuestra copia de tu proyecto' : 'Borramos tu proyecto',
                html: buildEmailTemplate({
                  title: minima ? 'Borramos nuestra copia de tu proyecto' : 'Borramos tu proyecto',
                  greeting: `${nombre},`,
                  bodyLines: minima ? [
                    'Pasó el mes, así que borramos de nuestros archivos tu proyecto y lo que nos enviaste, como dice tu contrato.',
                    'El documento que descargaste sigue siendo tuyo. Tu cuenta sigue activa.',
                  ] : [
                    'Pasó el mes sin que contrataras tu plan, así que cerramos tu caso.',
                    'Como te dijimos desde el principio, borramos de nuestros archivos todo lo que nos enviaste, incluido tu documento y el proyecto estructurado. Tu cuenta sigue activa.',
                    'Si más adelante quieres retomar, con gusto empezamos de nuevo.',
                  ],
                }),
              })
            }
          }
          resultado.borrados.push(id)
          continue
        }

        if (
          abonoHasta &&
          !p.vista_previa_recordatorio_enviado &&
          abonoHasta.getTime() > ahora.getTime() &&
          abonoHasta.getTime() - ahora.getTime() <= DIAS_AVISO_ABONO * 86400000
        ) {
          if (!soloProbar && correo) {
            const envio = await sendEmail({
              to: correo,
              subject: `Tus US$${PRECIO_VISTA_PREVIA_USD} se descuentan solo hasta el ${formatoFechaColombia(abonoHasta)}`,
              html: buildEmailTemplate({
                title: 'Se acaba el descuento',
                greeting: `${nombre},`,
                bodyLines: [
                  `Si contratas la Estructuración Élite, la Estructuración Estratégica o el Plan Impulso a más tardar el ${formatoFechaColombia(abonoHasta)}, te descontamos los US$${PRECIO_VISTA_PREVIA_USD} que pagaste${minima ? '' : ' para ver tu proyecto'}.`,
                  'Este aviso no amplía el plazo.',
                ],
                ctaText: 'Elegir mi plan',
                ctaUrl: `${origen}/contratar?cita=1`,
              }),
            })
            if (envio.success) {
              await supabase.from('proyectos_clientes_serving').update({ vista_previa_recordatorio_enviado: true }).eq('id', id)
            }
          }
          resultado.avisosAbono.push(id)
        }

        if (
          borrarEl &&
          !p.vista_previa_aviso_borrado_enviado &&
          borrarEl.getTime() - ahora.getTime() <= DIAS_AVISO_BORRADO * 86400000
        ) {
          if (!soloProbar && correo) {
            const envio = await sendEmail({
              to: correo,
              subject: minima ? `Descarga tu documento antes del ${formatoFechaColombia(borrarEl)}` : `Tu proyecto se borra el ${formatoFechaColombia(borrarEl)}`,
              html: buildEmailTemplate({
                title: minima ? 'Descarga tu documento' : 'Tu proyecto se borra pronto',
                greeting: `${nombre},`,
                bodyLines: minima ? [
                  `Guardamos una copia hasta el ${formatoFechaColombia(borrarEl)}. Ese día la borramos de nuestros archivos.`,
                  'Si ya lo descargaste, no tienes que hacer nada: es tuyo.',
                ] : [
                  `Tu proyecto estructurado se guarda hasta el ${formatoFechaColombia(borrarEl)}. Si no contratas tu plan antes, ese día lo borramos junto con tu documento.`,
                  'Este aviso no amplía el plazo. Si quieres conversarlo, escríbenos por WhatsApp.',
                ],
                ctaText: minima ? 'Descargar mi documento' : 'Elegir mi plan',
                ctaUrl: `${origen}/${minima ? 'dashboard' : 'contratar'}`,
              }),
            })
            if (envio.success) {
              await supabase.from('proyectos_clientes_serving').update({ vista_previa_aviso_borrado_enviado: true }).eq('id', id)
            }
          }
          resultado.avisosBorrado.push(id)
        }
      } catch (e) {
        console.error(`Vista previa: error con el proyecto ${id}:`, e)
        resultado.errores.push(id)
      }
    }

    return NextResponse.json({ ok: true, probar: soloProbar, revisados: (data || []).length, ...resultado })
  } catch (err) {
    console.error('Error en vista-previa-vencidas:', err)
    return NextResponse.json({ error: 'Error revisando las vistas previas' }, { status: 500 })
  }
}
