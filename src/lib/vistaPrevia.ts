import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * VER MI PROYECTO ESTRUCTURADO ANTES DE PAGAR — reglas del dueño (10 dic 2026)
 *
 * Reemplaza la versión gratis del 7 dic (reunión de 15 minutos y 48 horas para decidir).
 *
 * - El diagnóstico sigue siendo gratis.
 * - Ver el proyecto estructurado cuesta US$97, precio único, pagado con Bold. Exterior: US$97 sin IVA.
 *   Colombia: su equivalente en pesos con la TRM oficial del día (src/lib/tasaCambio.ts) + IVA 19 %.
 * - Con ese pago Serving estructura el proyecto y busca las convocatorias. El cliente
 *   ve la estructuración (árbol de problemas, cadena de valor, presupuesto…) y CUÁNTAS
 *   convocatorias tienen encaje de 60 o más. NO postula: se detiene donde el cliente
 *   tendría que decidir si postula. Aquí decide si paga su plan.
 * - Los US$97 se abonan en todos los planes de la cita ($8M a $27M; dueño, 29 dic 2026) y en Impulso ($6M),
 *   y solo si contrata dentro de los 7 días calendario siguientes a que su proyecto quede listo.
 *   Emprendedor ($4M) y Reconstruir ($2M) no llevan abono.
 * - Si contrata después de los 7 días, su proyecto ya está listo, pero paga el plan completo.
 * - El proyecto se guarda hasta 1 mes desde que queda listo. Si no contrata, se borra,
 *   salvo que haya un contrato verbal o escrito (el equipo marca «Hay acuerdo: no borrar»).
 */

export const PLAN_VISTA_PREVIA = 'vista_previa'
export const NOMBRE_VISTA_PREVIA = 'Ver mi proyecto estructurado antes de pagar'
export const PRECIO_VISTA_PREVIA_USD = 97
export const DIAS_PARA_ABONAR = 7
export const DIAS_GUARDADO = 30
/** Planes en los que se descuentan los US$97: los de la cita e Impulso. */
export const PLANES_CON_ABONO = ['convocatorias_1', 'convocatorias_2', 'convocatorias_4', 'esencial', 'completo', 'vip', 'impulso']
/** Encaje mínimo para contar una convocatoria en lo que se le muestra al cliente. */
export const ENCAJE_MINIMO_VISTA_PREVIA = 60

export const BUCKET_DOCUMENTOS = 'documentos-proyectos'

/**
 * Estados de vista_previa_estado:
 *   'por_pagar'  firmó, falta pagar los US$97
 *   'pagada'     pagó; Serving está estructurando
 *   'lista'      el proyecto quedó estructurado; corren los 7 días del abono y el mes de guardado
 *   'conservar'  hay contrato verbal o escrito: no se borra
 *   'contratada' ya eligió y firmó un plan (falta o ya pagó ese plan)
 */
export type EstadoVistaPrevia = 'por_pagar' | 'pagada' | 'lista' | 'conservar' | 'contratada'

export function sumarDias(desde: Date, dias: number): Date {
  return new Date(desde.getTime() + dias * 86400000)
}

/** ¿Se descuentan los US$97 si hoy contrata este plan? */
export function abonoVigente(
  p: { vista_previa_pagada_en?: string | null; vista_previa_abono_hasta?: string | null },
  planNuevo: string,
  ahora: Date = new Date(),
): boolean {
  if (!p.vista_previa_pagada_en) return false
  if (!PLANES_CON_ABONO.includes(planNuevo)) return false
  // Mientras se estructura todavía no corren los 7 días: el abono sigue vigente.
  if (!p.vista_previa_abono_hasta) return true
  return new Date(p.vista_previa_abono_hasta).getTime() >= ahora.getTime()
}

export function formatoFechaColombia(fecha: string | Date): string {
  return new Date(fecha).toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

/**
 * ¿Este proyecto ya arrancó su estructuración cuando el cliente pagó los US$97?
 * Entonces, al pagar el plan, NO se vuelve a arrancar desde cero.
 */
export async function yaEstructuradoEnVistaPrevia(db: SupabaseClient, proyectoId: string): Promise<boolean> {
  const { data, error } = await db
    .from('proyectos_clientes_serving')
    .select('vista_previa_pagada_en, fecha_dia_cero')
    .eq('id', proyectoId)
    .maybeSingle<{ vista_previa_pagada_en: string | null; fecha_dia_cero: string | null }>()
  if (error || !data) return false
  return Boolean(data.vista_previa_pagada_en && data.fecha_dia_cero)
}

function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

/** Borra todos los archivos de un proyecto (documento, pruebas y lo que haya en su carpeta). */
async function borrarCarpeta(supabase: ReturnType<typeof admin>, carpeta: string): Promise<number> {
  const { data: items, error } = await supabase.storage.from(BUCKET_DOCUMENTOS).list(carpeta, { limit: 1000 })
  if (error) throw error
  let borrados = 0
  const rutas: string[] = []
  for (const item of items || []) {
    // Las subcarpetas (como «pruebas») no traen id: se recorren por dentro.
    if (!item.id) borrados += await borrarCarpeta(supabase, `${carpeta}/${item.name}`)
    else rutas.push(`${carpeta}/${item.name}`)
  }
  if (rutas.length > 0) {
    const { error: errorBorrar } = await supabase.storage.from(BUCKET_DOCUMENTOS).remove(rutas)
    if (errorBorrar) throw errorBorrar
    borrados += rutas.length
  }
  return borrados
}

/**
 * Cierra una vista previa vencida (pasó el mes sin contratar): borra los archivos y el
 * proyecto (lo que depende de él se borra solo en cascada) y deja un registro SIN datos
 * del cliente. La cuenta del cliente NO se borra.
 * Si falla el borrado de archivos, NO borra el proyecto: se reintenta mañana.
 */
export async function cerrarVistaPrevia(proyectoId: string, motivo: 'mes_vencido'): Promise<void> {
  const supabase = admin()
  const archivos = await borrarCarpeta(supabase, proyectoId)
  const { error } = await supabase.from('proyectos_clientes_serving').delete().eq('id', proyectoId)
  if (error) throw error
  await supabase.from('vista_previa_cierres').insert({ proyecto_id: proyectoId, motivo, archivos_borrados: archivos })
}
