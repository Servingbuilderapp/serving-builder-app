import type { SupabaseClient } from '@supabase/supabase-js'
import { MODALIDADES_ESTRUCTURACION } from '@/lib/estructuracionMapping'
import { PLAN_IMPULSO, NOMBRE_PLAN_IMPULSO, MESES_IMPULSO } from '@/lib/planImpulso'
import { PLAN_RECONSTRUIR, NOMBRE_PLAN_RECONSTRUIR, MESES_RECONSTRUIR } from '@/lib/planReconstruir'
import { PLAN_EMPRENDEDOR, NOMBRE_PLAN_EMPRENDEDOR, MESES_EMPRENDEDOR } from '@/lib/planEmprendedor'
import { cupoSemanalDelPlan } from '@/lib/cupoPostulaciones'
import { firmoOfertaCita, planServing } from '@/lib/ofertaServing'
import { cargarPendientesCliente } from '@/lib/cargarPendientesCliente'

/**
 * INFORME SEMANAL DE LA ESTRUCTURACIÓN (pedido por el dueño el 7 dic 2026)
 *
 * El mismo formato del informe mensual de la membresía, pero cada semana y para
 * los clientes de estructuración (Élite, Estratégica, Impulso y los demás planes):
 *   1. en qué paso va la estructuración,
 *   2. las convocatorias que le llegaron y cuáles aceptó, dejó en espera o descartó,
 *   3. cuántas postulaciones lleva esta semana frente a su cupo semanal,
 *   4. cuántos días le quedan de plan,
 *   5. qué le falta hacer a él.
 *
 * Se ve en el panel (/mi-informe-semanal, con botón para guardarlo en PDF) y le
 * llega por correo cada lunes (/api/informe-semanal). No usa IA. Para cambiar un
 * texto, se edita solo este archivo.
 */

/** Meses de búsqueda de cada plan, sin el mes de cortesía (que solo aplica si no hubo convocatorias acordes). */
export const MESES_POR_PLAN: Record<string, number> = {
  esencial: 2,
  completo: 3,
  [PLAN_IMPULSO]: MESES_IMPULSO,
  [PLAN_RECONSTRUIR]: MESES_RECONSTRUIR,
  [PLAN_EMPRENDEDOR]: MESES_EMPRENDEDOR,
}

/** Estados en los que el pago ya está confirmado (los mismos de «Mi proyecto»). */
export const ESTADOS_CON_PAGO_CONFIRMADO = [
  'pagado',
  'pago_aprobado',
  'en_estructuracion',
  'estructurando_ia',
  'estructurado',
  'en_encaje',
  'postulado',
]

const CONVOCATORIAS_NUEVAS_A_NOMBRAR = 5
const DIA_MS = 86400000

export type ConvocatoriaDeLaSemana = {
  id: string
  nombre: string
  entidad: string | null
  fechaCierre: string | null
  eleccion: 'elegida' | 'en_espera' | 'descartada' | 'sin_decidir'
}

export type InformeSemanal = {
  nombreProyecto: string
  nombrePlan: string
  desde: string
  hasta: string
  estructuracion: {
    porcentaje: number
    pasoActual: string | null
    pasosHechos: number
    pasosTotales: number
    terminada: boolean
  }
  convocatorias: {
    nuevasEstaSemana: ConvocatoriaDeLaSemana[]
    totalNuevasEstaSemana: number
    aceptadas: number
    enEspera: number
    descartadas: number
    sinDecidir: number
  }
  postulaciones: { estaSemana: number; cupoSemanal: number | null; total: number; limiteTotal: number | null }
  plan: { inicio: string; fin: string; diasRestantes: number; meses: number; sinDuracion: boolean }
  queLeFalta: string[]
}

type FilaProyecto = {
  id: string | number
  nombre_iniciativa: string | null
  plan_pago: string | null
  estado_actual: string | null
  fecha_inicio_plan: string | null
  created_at: string | null
  contrato_firmado: boolean | null
  pago_en_dos_partes: boolean | null
  saldo_pagado_en: string | null
  firma_digital?: unknown
}

export const COLUMNAS_PROYECTO_INFORME =
  'id, nombre_iniciativa, plan_pago, estado_actual, fecha_inicio_plan, created_at, contrato_firmado, pago_en_dos_partes, saldo_pagado_en, firma_digital'

export function nombreDelPlan(planPago: string | null | undefined): string {
  return (
    MODALIDADES_ESTRUCTURACION.find((m) => m.id === String(planPago || ''))?.nombre ||
    planServing(planPago)?.nombre ||
    (planPago === PLAN_IMPULSO ? NOMBRE_PLAN_IMPULSO : null) ||
    (planPago === PLAN_RECONSTRUIR ? NOMBRE_PLAN_RECONSTRUIR : null) ||
    (planPago === PLAN_EMPRENDEDOR ? NOMBRE_PLAN_EMPRENDEDOR : null) ||
    'Estructuración'
  )
}

/** Inicio y fin del plan. Se cuenta desde la fecha de inicio del plan (cuando firmó y entró a pagar). */
export function vigenciaDelPlan(p: Pick<FilaProyecto, 'plan_pago' | 'fecha_inicio_plan' | 'created_at'>) {
  const inicio = new Date(p.fecha_inicio_plan || p.created_at || Date.now())
  const plan = planServing(p.plan_pago)
  // Los planes por número de convocatorias no tienen duración: siguen vigentes hasta que se completan.
  const sinDuracion = plan !== null && plan.meses === null
  const meses = MESES_POR_PLAN[p.plan_pago || ''] ?? plan?.meses ?? (sinDuracion ? 12 : 1)
  const fin = new Date(inicio)
  fin.setMonth(fin.getMonth() + meses)
  return { inicio, fin, meses, sinDuracion }
}

function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`
}

type FilaCandidata = {
  id: string | number
  nombre: string | null
  entidad: string | null
  fecha_cierre: string | null
  eleccion_cliente: string | null
  creado_en: string | null
}

function eleccionSencilla(e: string | null): ConvocatoriaDeLaSemana['eleccion'] {
  if (e === 'elegida') return 'elegida'
  if (e === 'en_espera' || e === 'permiso_pedido') return 'en_espera'
  if (e === 'no_elegida') return 'descartada'
  return 'sin_decidir'
}

export async function armarInformeSemanal(
  db: SupabaseClient,
  proyecto: FilaProyecto,
  ahora: Date = new Date(),
): Promise<InformeSemanal> {
  const proyectoId = String(proyecto.id)
  const desde = new Date(ahora.getTime() - 7 * DIA_MS)

  const [{ data: pasosOficiales }, { data: avance }, { data: porcentajeRpc }, { data: candidatas }, { data: postulaciones }] =
    await Promise.all([
      db.from('pasos_estructuracion').select('id, orden_secuencia, nombre_paso').order('orden_secuencia', { ascending: true }),
      db.from('avance_estructuracion_proyecto').select('paso_id, completado').eq('proyecto_id', proyectoId),
      db.rpc('calcular_avance_estructuracion', { id_proyecto: proyectoId }),
      db
        .from('convocatorias_candidatas_proyecto')
        .select('id, nombre, entidad, fecha_cierre, eleccion_cliente, creado_en')
        .eq('id_proyecto', proyectoId)
        .eq('seleccionada', true)
        .order('creado_en', { ascending: false })
        .limit(500),
      db.from('postulaciones').select('id, actualizada_en').eq('proyecto_id', proyectoId).limit(500),
    ])

  /* ---- 1. Estructuración ---- */
  const hechos = new Set(
    ((avance || []) as { paso_id: number | string; completado: boolean | null }[])
      .filter((a) => a.completado)
      .map((a) => String(a.paso_id)),
  )
  const pasos = (pasosOficiales || []) as { id: number | string; orden_secuencia: number; nombre_paso: string }[]
  const pendiente = pasos.find((p) => !hechos.has(String(p.id)))
  const pasosHechos = pasos.filter((p) => hechos.has(String(p.id))).length
  const porcentaje =
    typeof porcentajeRpc === 'number'
      ? Math.round(porcentajeRpc)
      : pasos.length > 0
        ? Math.round((pasosHechos / pasos.length) * 100)
        : 0
  const terminada = pasos.length > 0 ? !pendiente : porcentaje >= 100

  /* ---- 2. Convocatorias ---- */
  const todas = ((candidatas || []) as FilaCandidata[]).map((c) => ({
    id: String(c.id),
    nombre: c.nombre || 'Convocatoria',
    entidad: c.entidad,
    fechaCierre: c.fecha_cierre,
    eleccion: eleccionSencilla(c.eleccion_cliente),
    creado: c.creado_en,
  }))
  const nuevas = todas.filter((c) => c.creado && new Date(c.creado).getTime() >= desde.getTime())
  const contar = (e: ConvocatoriaDeLaSemana['eleccion']) => todas.filter((c) => c.eleccion === e).length

  /* ---- 3. Postulaciones ---- */
  const filasPost = (postulaciones || []) as { actualizada_en: string | null }[]
  const estaSemana = filasPost.filter((p) => p.actualizada_en && new Date(p.actualizada_en).getTime() >= desde.getTime()).length
  // Con la oferta de la cita no hay cupo por semana: el límite es el total de convocatorias del plan, o ninguno.
  const planOferta = firmoOfertaCita(proyecto.firma_digital) ? planServing(proyecto.plan_pago) : null
  const cupoSemanal = planOferta ? null : cupoSemanalDelPlan(proyecto.plan_pago)
  const limiteTotal = planOferta?.convocatorias ?? null

  /* ---- 4. Plan ---- */
  let { inicio, fin } = vigenciaDelPlan(proyecto)
  const { meses, sinDuracion } = vigenciaDelPlan(proyecto)
  // Cortesías (y laboratorio): su plazo es el de la cortesía, en días, no el de un plan.
  if (proyecto.plan_pago === 'cortesia') {
    const { data: cort } = await db
      .from('cortesias')
      .select('inicia_en, vence_en, dias')
      .eq('proyecto_id', proyectoId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    const c = cort as { inicia_en: string | null; vence_en: string | null; dias: number | null } | null
    if (c?.vence_en) {
      inicio = new Date(c.inicia_en || inicio)
      fin = new Date(c.vence_en)
    } else if (c?.dias) {
      // Los días todavía no arrancan (cuentan desde que sube su documento).
      inicio = ahora
      fin = new Date(ahora.getTime() + c.dias * DIA_MS)
    }
  }
  const diasRestantes = Math.max(0, Math.ceil((fin.getTime() - ahora.getTime()) / DIA_MS))

  /* ---- 5. Qué le falta hacer ---- */
  const queLeFalta: string[] = []
  if (!proyecto.contrato_firmado) {
    queLeFalta.push('Acepta tu contrato. Sin contrato no podemos postular por ti.')
  }
  if (proyecto.pago_en_dos_partes && !proyecto.saldo_pagado_en) {
    queLeFalta.push(
      planOferta
        ? 'Completa tu pago: con él se liberan la postulación y el acompañamiento.'
        : 'Paga la segunda mitad: con ella arranca la búsqueda de convocatorias.',
    )
  }
  try {
    const pend = await cargarPendientesCliente(db, { id: proyectoId, nombre_iniciativa: proyecto.nombre_iniciativa })
    if (pend.preguntas.length > 0) {
      queLeFalta.push(`Responde ${plural(pend.preguntas.length, 'pregunta', 'preguntas')} en «Lo que me piden».`)
    }
    if (pend.documentosPedidos.length > 0) {
      queLeFalta.push(`Sube ${plural(pend.documentosPedidos.length, 'documento', 'documentos')} que te pedimos en «Lo que me piden».`)
    }
    if (pend.pasosDebiles.length > 0) {
      queLeFalta.push(`Revisa ${plural(pend.pasosDebiles.length, 'parte', 'partes')} de tu proyecto que necesitan más información.`)
    }
  } catch (e) {
    console.error('[informe-semanal] No se pudieron leer los pendientes de', proyectoId, e)
  }
  const sinDecidir = contar('sin_decidir')
  if (sinDecidir > 0) {
    queLeFalta.push(`Decide sobre ${plural(sinDecidir, 'convocatoria', 'convocatorias')} en «Convocatorias para ti»: acéptala, déjala en espera o descártala.`)
  }
  const quedanEstaSemana = cupoSemanal === null ? 0 : Math.max(0, cupoSemanal - estaSemana)
  if (contar('elegida') > 0 && quedanEstaSemana > 0 && diasRestantes > 0) {
    queLeFalta.push(`Esta semana todavía puedes postular a ${plural(quedanEstaSemana, 'convocatoria más', 'convocatorias más')}.`)
  }
  if (queLeFalta.length === 0) {
    queLeFalta.push('Esta semana no tienes nada pendiente. Nosotros seguimos trabajando en tu proyecto.')
  }

  return {
    nombreProyecto: proyecto.nombre_iniciativa || 'Tu proyecto',
    nombrePlan: nombreDelPlan(proyecto.plan_pago),
    desde: desde.toISOString(),
    hasta: ahora.toISOString(),
    estructuracion: {
      porcentaje: Math.max(0, Math.min(100, porcentaje)),
      pasoActual: pendiente?.nombre_paso || null,
      pasosHechos,
      pasosTotales: pasos.length,
      terminada,
    },
    convocatorias: {
      nuevasEstaSemana: nuevas.slice(0, CONVOCATORIAS_NUEVAS_A_NOMBRAR).map((c) => ({
        id: c.id,
        nombre: c.nombre,
        entidad: c.entidad,
        fechaCierre: c.fechaCierre,
        eleccion: c.eleccion,
      })),
      totalNuevasEstaSemana: nuevas.length,
      aceptadas: contar('elegida'),
      enEspera: contar('en_espera'),
      descartadas: contar('descartada'),
      sinDecidir,
    },
    postulaciones: { estaSemana, cupoSemanal, total: filasPost.length, limiteTotal },
    plan: { inicio: inicio.toISOString(), fin: fin.toISOString(), diasRestantes, meses, sinDuracion },
    queLeFalta,
  }
}

function fechaCorta(fecha: string): string {
  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(fecha)
  return new Date(fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', timeZone: soloFecha ? 'UTC' : 'America/Bogota' })
}

export const TEXTO_ELECCION: Record<ConvocatoriaDeLaSemana['eleccion'], string> = {
  elegida: 'Aceptada',
  en_espera: 'En espera',
  descartada: 'Descartada',
  sin_decidir: 'Por decidir',
}

export function textoPostulaciones(inf: InformeSemanal): string {
  const { estaSemana, cupoSemanal, total, limiteTotal } = inf.postulaciones
  return `Esta semana: ${estaSemana}${cupoSemanal === null ? '' : ` de ${cupoSemanal}`}. En total: ${total}${limiteTotal === null ? '' : ` de ${limiteTotal}`}.`
}

export function textoPlan(inf: InformeSemanal): string {
  if (inf.plan.sinDuracion) return 'Termina cuando se completan tus postulaciones.'
  return `Te ${inf.plan.diasRestantes === 1 ? 'queda 1 día' : `quedan ${inf.plan.diasRestantes} días`}: termina el ${fechaCorta(inf.plan.fin)}.`
}

/** El informe en texto con formato, para guardarlo en PDF. */
export function informeSemanalAMarkdown(inf: InformeSemanal): string {
  const l: string[] = []
  l.push(`${inf.nombreProyecto} · ${inf.nombrePlan} · semana del ${fechaCorta(inf.desde)} al ${fechaCorta(inf.hasta)}`)
  l.push('')
  l.push('## Tu estructuración')
  l.push(
    inf.estructuracion.terminada
      ? `- Terminada (${inf.estructuracion.porcentaje} %).`
      : `- ${inf.estructuracion.porcentaje} % de avance. Vamos en: ${inf.estructuracion.pasoActual || 'por iniciar'}.`,
  )
  l.push('')
  l.push('## Convocatorias')
  l.push(`- Te llegaron ${inf.convocatorias.totalNuevasEstaSemana} esta semana.`)
  for (const c of inf.convocatorias.nuevasEstaSemana) {
    l.push(`  - **${c.nombre}**${c.entidad ? ` (${c.entidad})` : ''} · ${TEXTO_ELECCION[c.eleccion]}`)
  }
  l.push(
    `- En total: ${inf.convocatorias.aceptadas} aceptadas, ${inf.convocatorias.enEspera} en espera, ${inf.convocatorias.descartadas} descartadas y ${inf.convocatorias.sinDecidir} por decidir.`,
  )
  l.push('')
  l.push('## Postulaciones')
  l.push(`- ${textoPostulaciones(inf)}`)
  l.push('')
  l.push('## Tu plan')
  l.push(`- ${textoPlan(inf)}`)
  l.push('')
  l.push('## Qué te falta hacer')
  for (const f of inf.queLeFalta) l.push(`- ${f}`)
  return l.join('\n')
}

/** Párrafos para el cuerpo del correo. */
export function informeSemanalAHtmlCorreo(inf: InformeSemanal): string[] {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return [
    `<strong>Tu estructuración</strong><br>${
      inf.estructuracion.terminada
        ? 'Terminada.'
        : `${inf.estructuracion.porcentaje} % de avance. Vamos en: ${esc(inf.estructuracion.pasoActual || 'por iniciar')}.`
    }`,
    `<strong>Convocatorias</strong><br>Te llegaron ${inf.convocatorias.totalNuevasEstaSemana} esta semana. En total: ${inf.convocatorias.aceptadas} aceptadas, ${inf.convocatorias.enEspera} en espera, ${inf.convocatorias.descartadas} descartadas y ${inf.convocatorias.sinDecidir} por decidir.`,
    `<strong>Postulaciones</strong><br>${textoPostulaciones(inf)}`,
    `<strong>Tu plan</strong><br>${textoPlan(inf)}`,
    `<strong>Qué te falta hacer</strong><br>${inf.queLeFalta.map((f) => `• ${esc(f)}`).join('<br>')}`,
  ]
}
