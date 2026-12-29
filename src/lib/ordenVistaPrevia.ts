/**
 * Número de orden de Bold para el pago de US$97.
 *
 * Bold exige uno distinto por intento y el botón pide uno nuevo cada vez que se muestra. Por eso
 * lleva adentro el id del proyecto: si el cliente paga y el botón se vuelve a mostrar antes de que
 * llegue la confirmación, ese primer pago se reconoce igual.
 */
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const ORDEN = new RegExp(`^VP-(${UUID})-[0-9a-z]+$`, 'i')

export function ordenVistaPrevia(proyectoId: string, ahora = Date.now()): string {
  return `VP-${proyectoId}-${ahora.toString(36)}`
}

/** El id del proyecto que va dentro de la orden, o null si la orden no es de este pago. */
export function proyectoDeOrden(orden: string): string | null {
  return ORDEN.exec(orden)?.[1] ?? null
}
