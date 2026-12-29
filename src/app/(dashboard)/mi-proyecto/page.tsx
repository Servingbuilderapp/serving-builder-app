import React from 'react'
import { resolverProyectoVisto, type ProyectoVisto } from '@/lib/proyectoVisto'
import { BannerProyectoVisto } from '@/components/panel/BannerProyectoVisto'
import {
  AvanceProyecto,
  AvanceSinProyecto,
  AvancePendienteDePago,
  type PasoAvance,
} from '@/components/panel/AvanceProyecto'
import { MensajesProyecto } from '@/components/panel/MensajesProyecto'
import { EntregablesProyecto } from '@/components/panel/EntregablesProyecto'
import Link from 'next/link'
import { Inbox } from 'lucide-react'
import { redirect } from 'next/navigation'
import { MODALIDADES_ESTRUCTURACION } from '@/lib/estructuracionMapping'
import { PLAN_IMPULSO, NOMBRE_PLAN_IMPULSO } from '@/lib/planImpulso'
import { planServing } from '@/lib/ofertaServing'
import { PLAN_RECONSTRUIR, NOMBRE_PLAN_RECONSTRUIR } from '@/lib/planReconstruir'

export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * "Avance de mi proyecto" — la pantalla del CLIENTE dentro del panel.
 *
 * Antes esta entrada del menú llevaba a /estructuracion, que es la página de
 * venta: un cliente que ya había contratado volvía a caer en el selector de
 * modalidades, como si nunca hubiera pagado. Aquí se lee su proyecto real de la
 * base de datos y se muestra en qué punto va.
 */
export default async function MiProyectoPage({
  searchParams,
}: {
  searchParams?: Promise<{ proyecto?: string }>
}) {
  const params = searchParams ? await searchParams : undefined
  const vista = await resolverProyectoVisto(params?.proyecto)
  const contenido = await contenidoMiProyecto(vista)
  return (
    <>
      <BannerProyectoVisto vista={vista} />
      {contenido}
    </>
  )
}

async function contenidoMiProyecto(vista: ProyectoVisto) {
  // Si el equipo abrió el proyecto de un cliente, las consultas van con la llave
  // de servicio (solo lectura) para ver lo mismo que ve el cliente.
  const supabase = vista.db

  const { data: proyecto } = vista.proyectoId
    ? await supabase
        .from('proyectos_clientes_serving')
        .select('id, nombre_iniciativa, estado_actual, plan_pago, dossier_markdown, vista_previa_estado')
        .eq('id', vista.proyectoId)
        .maybeSingle()
    : { data: null }

  if (!proyecto) return <AvanceSinProyecto />

  const nombreProyecto = String(proyecto.nombre_iniciativa || 'Tu proyecto')
  const estado = String(proyecto.estado_actual || '').toLowerCase()

  // Cortesía sin aceptar: primero se leen y aceptan las condiciones.
  if (estado === 'cortesia_pendiente' && !vista.vistaEquipo) redirect('/cortesia')

  // Mientras no esté confirmado el pago no hay estructuración que mostrar.
  // El pago quedó confirmado con cualquiera de estos nombres: la plataforma
  // guarda unas veces 'pagado' y otras 'pago_aprobado', y de ahí en adelante el
  // estado va cambiando a medida que avanza el proyecto.
  const ESTADOS_CON_PAGO_CONFIRMADO = [
    'pagado',
    'pago_aprobado',
    'en_estructuracion',
    'estructurando_ia',
    'estructurado',
    'en_encaje',
    'postulado',
  ]
  const activo = ESTADOS_CON_PAGO_CONFIRMADO.includes(estado)
  // Ver el proyecto antes de pagar (US$97): el cliente no lo tiene en su panel; el equipo sí,
  // para mostrárselo desde la pantalla de Serving.
  const vistaPreviaParaEquipo =
    vista.vistaEquipo && proyecto.plan_pago === 'vista_previa' && Boolean(proyecto.vista_previa_estado)
  if (!activo && !vistaPreviaParaEquipo) return <AvancePendienteDePago nombreProyecto={nombreProyecto} />

  const proyectoId = String(proyecto.id)

  const [{ data: pasosOficiales }, { data: avance }, { data: contenido }, { data: porcentaje }] =
    await Promise.all([
      supabase
        .from('pasos_estructuracion')
        .select('id, orden_secuencia, nombre_paso')
        .order('orden_secuencia', { ascending: true }),
      supabase
        .from('avance_estructuracion_proyecto')
        .select('paso_id, completado')
        .eq('proyecto_id', proyectoId),
      supabase
        .from('contenido_pasos_proyecto')
        .select('id_paso, advertencia')
        .eq('id_proyecto', proyectoId),
      supabase.rpc('calcular_avance_estructuracion', { id_proyecto: proyectoId }),
    ])

  // Cuántas preguntas están esperando respuesta del cliente. Se responden en
  // "Lo que me piden", no aquí: esta pantalla es para mirar el avance.
  const { count: preguntasPendientes } = await supabase
    .from('preguntas_pendientes_proyecto')
    .select('id', { count: 'exact', head: true })
    .eq('id_proyecto', proyectoId)
    .eq('respondida', false)

  // Entregables: el documento completo (dossier) y la Nota de Concepto, que
  // se genera sola apenas la estructuración queda lista.
  const { data: notaConceptoReciente } = await supabase
    .from('notas_concepto')
    .select('contenido_es')
    .eq('proyecto_id', proyectoId)
    .order('creada_en', { ascending: false })
    .limit(1)
    .maybeSingle()

  const mapaAvance = new Map((avance || []).map((a) => [a.paso_id, a.completado]))
  const mapaAdvertencias = new Map((contenido || []).map((c) => [c.id_paso, c.advertencia]))

  const pasos: PasoAvance[] = (pasosOficiales || []).map((p) => ({
    id: p.id,
    orden: p.orden_secuencia,
    nombre: p.nombre_paso,
    completado: Boolean(mapaAvance.get(p.id)),
    advertencia: (mapaAdvertencias.get(p.id) as string | null) || null,
  }))

  const modalidad =
    MODALIDADES_ESTRUCTURACION.find((m) => m.id === String(proyecto.plan_pago || ''))?.nombre ||
    planServing(proyecto.plan_pago)?.nombre ||
    (proyecto.plan_pago === PLAN_IMPULSO ? NOMBRE_PLAN_IMPULSO : null) ||
    (proyecto.plan_pago === PLAN_RECONSTRUIR ? NOMBRE_PLAN_RECONSTRUIR : null) ||
    null

  return (
    <>
      <AvanceProyecto
        datos={{
          proyecto: { id: proyectoId, nombre: nombreProyecto, estado, modalidad },
          pasos,
          porcentaje: typeof porcentaje === 'number' ? porcentaje : 0,
        }}
      />
      {preguntasPendientes && preguntasPendientes > 0 ? (
        <div className="px-4 pb-6 lg:px-6">
          <Link
            href="/pendientes"
            className="flex items-center gap-3 rounded-2xl border border-[#C99A3D]/40 bg-[#1E5A7A] px-5 py-4 shadow-[0_1px_2px_rgba(20,5,10,0.28),0_8px_24px_-14px_rgba(20,5,10,0.55)] transition-transform hover:-translate-y-px"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C99A3D]/20 text-[#E0B868]">
              <Inbox className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-extrabold text-[#F3E7DC]">
                {preguntasPendientes === 1
                  ? 'Hay una pregunta esperando tu respuesta'
                  : `Hay ${preguntasPendientes} preguntas esperando tu respuesta`}
              </span>
              <span className="block text-[12.5px] text-[#F3E7DC]/60">
                Respóndelas en «Lo que me piden» y el proyecto sigue avanzando.
              </span>
            </span>
          </Link>
        </div>
      ) : null}
      <div className="space-y-4 px-4 pb-6 lg:px-6">
        <EntregablesProyecto
          nombreProyecto={nombreProyecto}
          dossierMarkdown={(proyecto.dossier_markdown as string) || null}
          notaConceptoMarkdown={(notaConceptoReciente?.contenido_es as string) || null}
        />
        <MensajesProyecto proyectoId={proyectoId} />
      </div>
    </>
  )
}
