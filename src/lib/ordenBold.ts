/**
 * Números de orden de Bold que llevan adentro qué se está pagando.
 *
 * El botón pide un número nuevo cada vez que se muestra y en la base solo se guarda el último. Si el
 * cliente paga y el botón se vuelve a mostrar antes de la confirmación, el número guardado ya es otro.
 * Con el id adentro, el pago se reconoce igual. Bold acepta letras, números y guiones, hasta 60.
 */
export const COBROS = {
  vistaPrevia: 'VP',
  segundaMitad: 'SM',
  postGane: 'PG',
  planSencillo: 'CS',
  planCompleto: 'CC',
  proyectoHecho: 'PH',
  ampliarA2: 'A2',
  ampliarA4: 'A4',
} as const

export type Cobro = keyof typeof COBROS

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'

export function ordenBold(cobro: Cobro, id: string, ahora = Date.now()): string {
  return `${COBROS[cobro]}-${id}-${ahora.toString(36)}`
}

/** El id que va dentro de la orden, o null si la orden no es de ese cobro. */
export function idDeOrden(orden: string, cobro: Cobro): string | null {
  return new RegExp(`^${COBROS[cobro]}-(${UUID})-[0-9a-z]+$`, 'i').exec(orden)?.[1] ?? null
}
