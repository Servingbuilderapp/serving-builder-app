/**
 * LABORATORIO DE PROYECTOS GRATIS (reglas aprobadas por el dueño el 7 dic 2026)
 *
 * Sirve para tener casos de demostración reales. Funciona con la herramienta de
 * cortesías: un participante del laboratorio es una cortesía con origen
 * «Laboratorio», y su proyecto queda con canal_origen = 'laboratorio'.
 *
 *   - 2 cupos cada quincena (4 al mes). Decisión del dueño, 7 dic 2026.
 *   - 15 días de búsqueda de convocatorias, no más, y se postula a UNA convocatoria.
 *   - Entra quien hizo el diagnóstico gratuito con 60 % o más y tiene al menos una
 *     convocatoria abierta que le encaja. Máximo 2 por sector. El dueño escoge.
 *   - A cambio: comisión de éxito del 10 % si gana, permiso para usar su caso (con
 *     o sin su nombre), un testimonio al recibir su proyecto y otro si gana, y
 *     responder en máximo 5 días hábiles (si no, pierde el cupo).
 *
 * Para cambiar una regla, se edita solo este archivo.
 */

/**
 * CERRADO el 11 dic 2026 (Gonzalo): ya no hay cupos gratis; quien quiera ver su proyecto
 * estructurado antes de pagar paga los US$97 (src/lib/vistaPrevia.ts). Con esto en false
 * no se pueden hacer invitaciones nuevas y el menú no muestra «Laboratorio». Los
 * participantes que ya estaban invitados siguen con las condiciones que aceptaron.
 */
export const LABORATORIO_ACTIVO = false

export const ORIGEN_LABORATORIO = 'Laboratorio'
export const CANAL_LABORATORIO = 'laboratorio'
export const CUPOS_POR_QUINCENA = 2
export const DIAS_LABORATORIO = 15
export const COMISION_LABORATORIO = 10
export const POSTULACIONES_LABORATORIO = 1
export const VIABILIDAD_MINIMA_LABORATORIO = 60
export const MAXIMO_POR_SECTOR = 2
export const DIAS_HABILES_PARA_RESPONDER = 5

/** Cómo quiere aparecer el participante cuando mostremos su caso. */
export type UsoDelCaso = 'con_nombre' | 'sin_nombre'

export function esLaboratorio(origen: string | null | undefined): boolean {
  return (origen || '').trim().toLowerCase() === ORIGEN_LABORATORIO.toLowerCase()
}

const DESFASE_COLOMBIA_MS = 5 * 3600 * 1000

/** La quincena (del 1 al 15, o del 16 a fin de mes, en hora de Colombia) que contiene la fecha. */
export function quincenaDe(fecha: Date = new Date()): { desde: Date; hasta: Date; etiqueta: string } {
  const col = new Date(fecha.getTime() - DESFASE_COLOMBIA_MS)
  const anio = col.getUTCFullYear()
  const mes = col.getUTCMonth()
  const primera = col.getUTCDate() <= 15
  const desdeCol = Date.UTC(anio, mes, primera ? 1 : 16)
  const hastaCol = primera ? Date.UTC(anio, mes, 16) : Date.UTC(anio, mes + 1, 1)
  const nombreMes = new Date(Date.UTC(anio, mes, 1)).toLocaleDateString('es-CO', { month: 'long', timeZone: 'UTC' })
  return {
    desde: new Date(desdeCol + DESFASE_COLOMBIA_MS),
    hasta: new Date(hastaCol + DESFASE_COLOMBIA_MS),
    etiqueta: primera ? `del 1 al 15 de ${nombreMes}` : `del 16 al ${new Date(hastaCol - 86400000).getUTCDate()} de ${nombreMes}`,
  }
}

/** Las condiciones del laboratorio, tal como las lee y las acepta el participante. */
export function textoCondicionesLaboratorio(): string[] {
  return [
    'Haces parte del Laboratorio de Serving: estructuramos tu proyecto sin costo para tenerlo como caso real.',
    `Desde el día en que subes tu documento, hay ${DIAS_LABORATORIO} días de búsqueda de convocatorias, no más, y postulamos tu proyecto a UNA convocatoria.`,
    `Si tu proyecto gana, Serving cobra el ${COMISION_LABORATORIO} % del valor que te desembolsen. Si no gana, no pagas nada.`,
    'Nos das permiso para usar tu caso como ejemplo. Tú eliges abajo si aparece con tu nombre o sin él.',
    'Nos das un testimonio corto (en video o por escrito) cuando recibas tu proyecto estructurado, y otro si ganas.',
    `Respondes las preguntas y subes los documentos que te pedimos en máximo ${DIAS_HABILES_PARA_RESPONDER} días hábiles. Si no, pierdes el cupo y entra la siguiente persona de la lista.`,
    'Serving pone todo su trabajo y experiencia, pero no puede garantizar que una convocatoria apruebe tu proyecto: la decisión es siempre de quien convoca.',
    'Aplican los Términos y Condiciones de Serving.',
  ]
}

export const TEXTO_USO_DEL_CASO: Record<UsoDelCaso, string> = {
  con_nombre: 'Pueden mostrar mi caso con mi nombre',
  sin_nombre: 'Pueden mostrar mi caso, pero sin mi nombre',
}
