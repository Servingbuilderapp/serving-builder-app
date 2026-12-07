import { createClient } from '@supabase/supabase-js'

/**
 * VISTA PREVIA ANTES DE PAGAR — reglas del dueño (7 dic 2026)
 *
 * - La reunión debe quedar AGENDADA dentro de la misma semana: si el cliente dijo
 *   que sí de lunes a miércoles, hasta el viernes; si lo dijo jueves o viernes,
 *   tiene 3 días hábiles. Sábado y domingo cuentan como lunes. No se descuentan festivos.
 * - Las 48 horas para decidir empiezan cuando TERMINA la reunión. Sin prórroga.
 * - Sin cita o sin decisión a tiempo: se borra TODO lo que el cliente envió, incluido
 *   su documento, y el proyecto. Solo queda un registro sin datos personales.
 * - Si el cliente paga, la vista previa deja de contar (el proyecto ya no está pendiente de pago).
 */

export const HORAS_PARA_DECIDIR = 48
export const BUCKET_DOCUMENTOS = 'documentos-proyectos'

// Colombia no tiene horario de verano: siempre UTC-5.
const DESFASE_COLOMBIA_HORAS = 5

/** Fecha límite (23:59:59 hora de Colombia) para tener la reunión agendada. */
export function calcularLimiteParaAgendar(ahora: Date = new Date()): Date {
  // Se trabaja con la hora de Colombia "corrida" a UTC para leer día y fecha fácilmente.
  const col = new Date(ahora.getTime() - DESFASE_COLOMBIA_HORAS * 3600 * 1000)
  const dia = col.getUTCDay() // 0 domingo ... 6 sábado
  const limite = new Date(Date.UTC(col.getUTCFullYear(), col.getUTCMonth(), col.getUTCDate(), 23, 59, 59))

  if (dia === 6) limite.setUTCDate(limite.getUTCDate() + 2) // sábado → lunes
  if (dia === 0) limite.setUTCDate(limite.getUTCDate() + 1) // domingo → lunes
  const diaBase = dia === 6 || dia === 0 ? 1 : dia

  if (diaBase >= 1 && diaBase <= 3) {
    // Lunes a miércoles: hasta el viernes de esa semana.
    limite.setUTCDate(limite.getUTCDate() + (5 - diaBase))
  } else {
    // Jueves o viernes: 3 días hábiles.
    let faltan = 3
    while (faltan > 0) {
      limite.setUTCDate(limite.getUTCDate() + 1)
      const d = limite.getUTCDay()
      if (d !== 0 && d !== 6) faltan--
    }
  }
  // Se devuelve en el instante real (UTC).
  return new Date(limite.getTime() + DESFASE_COLOMBIA_HORAS * 3600 * 1000)
}

export function limiteParaDecidir(finReunion: Date = new Date()): Date {
  return new Date(finReunion.getTime() + HORAS_PARA_DECIDIR * 3600 * 1000)
}

export function formatoFechaColombia(fecha: string | Date): string {
  return new Date(fecha).toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  })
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
 * Cierra una vista previa vencida: borra los archivos y el proyecto (lo que depende
 * de él se borra solo en cascada) y deja un registro SIN datos del cliente.
 * Si falla el borrado de archivos, NO borra el proyecto: se reintenta mañana.
 */
export async function cerrarVistaPrevia(proyectoId: string, motivo: 'sin_cita' | 'sin_decision'): Promise<void> {
  const supabase = admin()
  const archivos = await borrarCarpeta(supabase, proyectoId)
  const { error } = await supabase.from('proyectos_clientes_serving').delete().eq('id', proyectoId)
  if (error) throw error
  await supabase.from('vista_previa_cierres').insert({ proyecto_id: proyectoId, motivo, archivos_borrados: archivos })
}
