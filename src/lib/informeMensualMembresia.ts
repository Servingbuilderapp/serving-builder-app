import type { SupabaseClient } from '@supabase/supabase-js'
import { nivelPorSlug } from '@/lib/membresias'
import { periodoMensual } from '@/lib/membresiasUso'
import { TODOS_LOS_PASOS, pasoCompleto, porcentajeProyecto, type RespuestasProyecto } from '@/lib/miProyectoPasos'
import {
  esProyectoTraido,
  fechaCierrePostulacion,
  leerPostulaciones,
  MAX_POSTULACIONES_POR_PROYECTO,
} from '@/lib/miProyectoListo'
import { palabrasDelProyecto, puntuarConvocatoria, type ConvocatoriaParaPuntaje } from '@/lib/puntajeRapido'

/**
 * ENTREGABLE MENSUAL DE LA MEMBRESÍA (aprobado por el dueño el 7 dic 2026)
 *
 * Un informe de una página que se arma solo, sin trabajo del equipo:
 *   1. el avance de cada proyecto del miembro,
 *   2. cuántas postulaciones lleva de las 3 que tiene cada proyecto,
 *   3. las 5 convocatorias nuevas de Centinela que mejor encajan con sus proyectos,
 *   4. qué le falta para postular.
 *
 * Se ve en el panel (/mi-informe, con botón para guardarlo en PDF) y le llega por
 * correo cuando se cierra su mes (/api/membresias/informe-mensual, una vez al día).
 * No usa IA. Para cambiar un texto, se edita solo este archivo.
 */

export const CONVOCATORIAS_EN_EL_INFORME = 5
/** Encaje mínimo para mostrar una convocatoria (el mismo del veredicto antes de pagar). */
const PUNTAJE_MINIMO_INFORME = 35
/** Cuántos pasos pendientes se nombran por proyecto (para que quepa en una página). */
const PASOS_PENDIENTES_A_NOMBRAR = 3

export type MembresiaParaInforme = {
  id: string
  nivel: string
  ciclo: string | null
  fecha_inicio: string | null
  fecha_proximo_pago: string | null
}

export type ProyectoEnInforme = {
  id: string
  nombre: string
  traido: boolean
  porcentaje: number
  pasosPendientes: number
  /** Nombres de los primeros pasos que le faltan. */
  siguientesPasos: string[]
  postulaciones: number
  maxPostulaciones: number
  cierrePostulacion: string | null
}

export type ConvocatoriaEnInforme = {
  id: string
  nombre: string
  entidad: string | null
  fechaCierre: string | null
  puntaje: number
  nueva: boolean
}

export type InformeMensual = {
  nombreNivel: string
  desde: string
  hasta: string
  /** true cuando el mes ya terminó (el informe es el cierre); false = va al día de hoy. */
  cerrado: boolean
  proyectos: ProyectoEnInforme[]
  convocatorias: ConvocatoriaEnInforme[]
  queLeFalta: string[]
}

/** El mes de membresía que contiene la fecha dada. */
export function periodoDelInforme(m: MembresiaParaInforme, referencia: Date = new Date()): { desde: Date; hasta: Date } {
  if (m.ciclo !== 'anual' && m.fecha_inicio && m.fecha_proximo_pago) {
    return { desde: new Date(m.fecha_inicio), hasta: new Date(m.fecha_proximo_pago) }
  }
  return periodoMensual(m.fecha_inicio, referencia)
}

function fechaCorta(fecha: Date | string): string {
  // Una fecha sola ("2027-02-28") se lee tal cual; una fecha con hora, en hora de Colombia.
  const soloFecha = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
  return new Date(fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', timeZone: soloFecha ? 'UTC' : 'America/Bogota' })
}

type FilaProyecto = { id: string; nombre: string; estado: string | null; respuestas: RespuestasProyecto | null; created_at: string }

const COLUMNAS_BIBLIOTECA =
  'id, nombre, entidad, sector, objetivo, linea_tematica, territorio, paises_elegibles, tipo_postulante, monto_maximo, moneda, contrapartida_exigida, contrapartida_detalle, requisitos_habilitantes, fecha_cierre, primera_vez_vista'

type FilaBiblioteca = ConvocatoriaParaPuntaje & { primera_vez_vista?: string | null }

export async function armarInformeMensual(
  servicio: SupabaseClient,
  correo: string,
  membresia: MembresiaParaInforme,
  referencia: Date = new Date(),
): Promise<InformeMensual> {
  const { desde, hasta } = periodoDelInforme(membresia, referencia)
  const ahora = new Date()
  const cerrado = hasta.getTime() <= ahora.getTime()

  /* ---- 1 y 2. Proyectos, avance y postulaciones ---- */
  const { data: filasProyectos } = await servicio
    .from('membresias_proyectos')
    .select('id, nombre, estado, respuestas, created_at')
    .ilike('correo_cliente', correo)
    .lt('created_at', hasta.toISOString())
    .order('created_at', { ascending: false })
    .limit(20)

  const proyectosBrutos = (filasProyectos || []) as FilaProyecto[]
  const proyectos: ProyectoEnInforme[] = proyectosBrutos.map((p) => {
    const respuestas = p.respuestas || {}
    const traido = esProyectoTraido(respuestas)
    const pendientes = traido ? [] : TODOS_LOS_PASOS.filter((paso) => !pasoCompleto(paso, respuestas))
    const cierre = fechaCierrePostulacion(p.created_at, membresia.fecha_inicio)
    return {
      id: p.id,
      nombre: (respuestas.titulo_elegido?.trim() || p.nombre).slice(0, 140),
      traido,
      porcentaje: traido || p.estado === 'terminado' ? 100 : porcentajeProyecto(respuestas),
      pasosPendientes: pendientes.length,
      siguientesPasos: pendientes.slice(0, PASOS_PENDIENTES_A_NOMBRAR).map((paso) => paso.titulo),
      postulaciones: Math.min(MAX_POSTULACIONES_POR_PROYECTO, leerPostulaciones(respuestas).length),
      maxPostulaciones: MAX_POSTULACIONES_POR_PROYECTO,
      cierrePostulacion: cierre ? cierre.toISOString() : null,
    }
  })

  /* ---- 3. Convocatorias de Centinela que mejor encajan ---- */
  let convocatorias: ConvocatoriaEnInforme[] = []
  if (proyectosBrutos.length > 0) {
    const hoy = ahora.toISOString().slice(0, 10)
    const { data: filasBiblioteca } = await servicio
      .from('biblioteca_convocatorias')
      .select(COLUMNAS_BIBLIOTECA)
      .or(`fecha_cierre.is.null,fecha_cierre.gte.${hoy}`)
      .limit(2000)
    const biblioteca = ((filasBiblioteca || []) as unknown as FilaBiblioteca[]).filter((c) => c.nombre)

    const textoProyectos = proyectosBrutos
      .map((p) => [p.nombre, ...Object.entries(p.respuestas || {}).filter(([k]) => !k.startsWith('_')).map(([, v]) => v)].join(' '))
      .join(' ')
      .slice(0, 8000)
    const claves = palabrasDelProyecto(textoProyectos, biblioteca)

    const esNueva = (c: FilaBiblioteca) =>
      !!c.primera_vez_vista && c.primera_vez_vista >= desde.toISOString() && c.primera_vez_vista < hasta.toISOString()

    const puntuadas = biblioteca
      .map((c) => ({ c, puntaje: puntuarConvocatoria(c, claves, {}).puntaje, nueva: esNueva(c) }))
      .filter((x) => x.puntaje >= PUNTAJE_MINIMO_INFORME)
      // Primero las nuevas de este mes; si no alcanzan a 5, se completan con otras abiertas.
      .sort((a, b) => Number(b.nueva) - Number(a.nueva) || b.puntaje - a.puntaje)
      .slice(0, CONVOCATORIAS_EN_EL_INFORME)

    convocatorias = puntuadas.map(({ c, puntaje, nueva }) => ({
      id: c.id,
      nombre: c.nombre || 'Convocatoria',
      entidad: c.entidad,
      fechaCierre: c.fecha_cierre || null,
      puntaje,
      nueva,
    }))
  }

  /* ---- 4. Qué le falta para postular ---- */
  const queLeFalta: string[] = []
  if (proyectos.length === 0) {
    queLeFalta.push('Todavía no has abierto un proyecto. Entra a «Mis proyectos» y arma el tuyo, o sube uno que ya tengas hecho.')
  }
  for (const p of proyectos) {
    if (p.porcentaje < 100) {
      queLeFalta.push(
        `Termina «${p.nombre}»: te ${p.pasosPendientes === 1 ? 'falta 1 paso' : `faltan ${p.pasosPendientes} pasos`}${
          p.siguientesPasos[0] ? `, empezando por «${p.siguientesPasos[0]}»` : ''
        }.`,
      )
    } else if (p.postulaciones < p.maxPostulaciones) {
      const quedan = p.maxPostulaciones - p.postulaciones
      const plazo = p.cierrePostulacion && new Date(p.cierrePostulacion).getTime() > ahora.getTime()
        ? ` antes del ${fechaCorta(p.cierrePostulacion)}`
        : ''
      queLeFalta.push(
        `«${p.nombre}» está listo: ${p.postulaciones === 0 ? 'postúlalo' : 'sigue postulando'}${plazo}. Te ${quedan === 1 ? 'queda 1 postulación' : `quedan ${quedan} postulaciones`}.`,
      )
    }
  }
  if (proyectos.length > 0 && convocatorias.length > 0 && proyectos.some((p) => p.porcentaje === 100 && p.postulaciones < p.maxPostulaciones)) {
    queLeFalta.push('Revisa las convocatorias de este informe: son las que mejor encajan con tus proyectos.')
  }
  if (proyectos.length > 0 && queLeFalta.length === 0) {
    queLeFalta.push('Tus proyectos están terminados y usaste todas tus postulaciones. ¡Buen trabajo!')
  }

  return {
    nombreNivel: nivelPorSlug(membresia.nivel)?.nombre || membresia.nivel,
    desde: desde.toISOString(),
    hasta: hasta.toISOString(),
    cerrado,
    proyectos,
    convocatorias,
    queLeFalta,
  }
}

/** El informe en texto con formato, para guardarlo en PDF o mandarlo por correo. */
export function informeAMarkdown(inf: InformeMensual): string {
  const lineas: string[] = []
  lineas.push(`Membresía ${inf.nombreNivel} · del ${fechaCorta(inf.desde)} al ${fechaCorta(inf.hasta)}`)
  lineas.push('')
  lineas.push('## Tus proyectos')
  if (inf.proyectos.length === 0) lineas.push('Todavía no has abierto un proyecto.')
  for (const p of inf.proyectos) {
    lineas.push(
      `- **${p.nombre}**: ${p.traido ? 'proyecto traído ya hecho' : `${p.porcentaje} % de avance`} · ${p.postulaciones} de ${p.maxPostulaciones} postulaciones`,
    )
  }
  lineas.push('')
  lineas.push('## Convocatorias de Centinela que mejor encajan')
  if (inf.convocatorias.length === 0) lineas.push('Este mes no encontramos convocatorias abiertas que encajen con tus proyectos.')
  for (const c of inf.convocatorias) {
    lineas.push(
      `- **${c.nombre}**${c.entidad ? ` (${c.entidad})` : ''} · encaje ${c.puntaje} %${c.fechaCierre ? ` · cierra el ${fechaCorta(c.fechaCierre)}` : ''}${c.nueva ? ' · nueva este mes' : ''}`,
    )
  }
  lineas.push('')
  lineas.push('## Qué te falta para postular')
  for (const f of inf.queLeFalta) lineas.push(`- ${f}`)
  return lineas.join('\n')
}

/** Trozo de HTML simple (sin estilos propios) para el cuerpo del correo. */
export function informeAHtmlCorreo(inf: InformeMensual): string[] {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const bloques: string[] = []
  bloques.push(
    `<strong>Tus proyectos</strong><br>${
      inf.proyectos.length === 0
        ? 'Todavía no has abierto un proyecto.'
        : inf.proyectos
            .map((p) => `• ${esc(p.nombre)}: ${p.traido ? 'traído ya hecho' : `${p.porcentaje} % de avance`} · ${p.postulaciones} de ${p.maxPostulaciones} postulaciones`)
            .join('<br>')
    }`,
  )
  if (inf.convocatorias.length > 0) {
    bloques.push(
      `<strong>Convocatorias que mejor encajan</strong><br>${inf.convocatorias
        .map((c) => `• ${esc(c.nombre)}${c.fechaCierre ? ` (cierra el ${fechaCorta(c.fechaCierre)})` : ''}`)
        .join('<br>')}`,
    )
  }
  bloques.push(`<strong>Qué te falta para postular</strong><br>${inf.queLeFalta.map((f) => `• ${esc(f)}`).join('<br>')}`)
  return bloques
}
