/**
 * ACOMPAÑAMIENTO DESPUÉS DE GANAR
 * ================================
 *
 * Servicio APARTE del porcentaje de éxito. Se ofrece al cliente que ya ganó
 * los recursos, para acompañar la ejecución del proyecto durante 12 meses.
 *
 * Es el único sitio donde viven estos valores. Para ajustar un corte o un
 * valor, se cambia aquí y se refleja en la pantalla de contratar.
 *
 * Tabla APROBADA por el dueño el 7 dic 2026 (ya no es borrador).
 * Si el cliente gana más de USD 6.000.000, paga lo mismo que la última fila
 * (USD 3.500 al mes).
 */

export const ACOMPANAMIENTO_POSTGANE = {
  mesesDuracion: 12,
  /** Monto ganado, en USD, desde el cual aplica este servicio. */
  desdeUsdGanados: 200_000,
  filas: [
    { desde: 200_000, hasta: 500_000, mensualUsd: 1_000 },
    { desde: 500_001, hasta: 1_000_000, mensualUsd: 1_500 },
    { desde: 1_000_001, hasta: 2_000_000, mensualUsd: 2_200 },
    { desde: 2_000_001, hasta: 4_000_000, mensualUsd: 2_800 },
    { desde: 4_000_001, hasta: 6_000_000, mensualUsd: 3_500 },
  ],
} as const

/** Pago mensual en USD según lo ganado. null si no llega al mínimo. */
export function mensualidadPostGane(usdGanados: number): number | null {
  const { filas, desdeUsdGanados } = ACOMPANAMIENTO_POSTGANE
  if (usdGanados < desdeUsdGanados) return null
  const fila = filas.find((f) => usdGanados <= f.hasta)
  return (fila ?? filas[filas.length - 1]).mensualUsd
}

export function formatoUsd(valor: number): string {
  return `USD ${valor.toLocaleString('es-CO')}`
}

/** Días que tiene el cliente para aceptar la oferta desde que se registra el gane. */
export const PLAZO_ACEPTAR_DIAS = 30
/** Días antes de cada fecha de pago en que se le manda el enlace del mes. */
export const AVISO_PAGO_DIAS_ANTES = 5
/** Correo del equipo que recibe los avisos de este servicio. */
export const CORREO_EQUIPO_POSTGANE = 'contacto@portalarquitecturadigital.com'

export type EstadoPostGane = 'ofrecida' | 'aceptada' | 'activa' | 'detenida' | 'vencida' | 'terminada' | 'no_aplica'

export const NOMBRE_ESTADO_POSTGANE: Record<EstadoPostGane, string> = {
  ofrecida: 'Oferta enviada',
  aceptada: 'Aceptada, falta el primer pago',
  activa: 'Activa',
  detenida: 'Detenida por falta de pago',
  vencida: 'Oferta vencida',
  terminada: 'Terminada (12 meses)',
  no_aplica: 'No aplica (menos de USD 200.000)',
}

/** Condiciones que el cliente lee y acepta. Reglas aprobadas por el dueño el 8 dic 2026. */
export function condicionesPostGane(o: { mensualUsd: number; exterior: boolean }): string[] {
  const { mesesDuracion } = ACOMPANAMIENTO_POSTGANE
  return [
    'Es un acompañamiento del equipo de Serving durante la ejecución de tu proyecto ganado, según lo que necesite tu proyecto. Es un servicio aparte: no hace parte de la comisión de éxito.',
    `Dura ${mesesDuracion} meses. El valor es de ${formatoUsd(o.mensualUsd)} al mes, según la tabla y el monto que ganaste.`,
    o.exterior
      ? 'Pagas en dólares, sin IVA.'
      : 'Pagas en pesos colombianos: el valor en dólares se pasa con la TRM oficial del día en que pagas, y se le suma el IVA del 19 %.',
    `Pagas mes a mes con el botón de Bold, desde tu panel. ${AVISO_PAGO_DIAS_ANTES} días antes de cada fecha te llega el enlace por correo.`,
    'Si un mes no se paga a tiempo, el acompañamiento se detiene. Lo ya pagado no se devuelve.',
    `Esta oferta vale ${PLAZO_ACEPTAR_DIAS} días desde que registramos que ganaste. El primer pago debe hacerse dentro de ese mismo plazo.`,
    'Aplican los Términos y Condiciones de Serving.',
  ]
}
