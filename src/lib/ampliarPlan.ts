/**
 * PASAR DE 1 A 2 O 4 CONVOCATORIAS PAGANDO LA DIFERENCIA (aprobado por el dueño el 29 dic 2026).
 *
 * Solo para la oferta de la cita y con el plan ya pagado completo. El cliente acepta un anexo corto,
 * que queda dentro de firma_digital.ampliaciones, y el plan cambia cuando Bold confirma el pago.
 */
import { COBRO_EXTERIOR, desglosarPrecio } from '@/lib/mediosDePago'
import { PLANES_SERVING, firmoOfertaCita, leerFirma, planServing } from '@/lib/ofertaServing'
import type { Cobro } from '@/lib/ordenBold'

const DESTINOS: Record<string, string[]> = {
  convocatorias_1: ['convocatorias_2', 'convocatorias_4'],
  convocatorias_2: ['convocatorias_4'],
}

/** El número de orden dice a qué plan pasa, para reconocer el pago aunque se haya mirado otra opción. */
export const COBRO_AMPLIACION: Record<string, Cobro> = { convocatorias_2: 'ampliarA2', convocatorias_4: 'ampliarA4' }

export type Ampliacion = {
  de: string
  a: string
  aceptada_en: string
  ip: string
  /** Lo que se cobra, con IVA en pesos. */
  valor: number
  moneda: 'COP' | 'USD'
  texto: string
  pagada_en?: string
  bold_payment_id?: string | null
  /** El pago llegó cuando el plan ya era igual o mayor: el equipo debe revisarlo con el cliente. */
  revisar?: boolean
}

export type ProyectoAmpliable = {
  estado_actual?: string | null
  plan_pago?: string | null
  firma_digital?: unknown
  pasarela_pago?: string | null
  pago_en_dos_partes?: boolean | null
  saldo_pagado_en?: string | null
}

export type OpcionAmpliar = { plan: string; convocatorias: number; valor: number; moneda: 'COP' | 'USD' }

const SIN_PAGAR = ['pendiente_pago', 'pendiente_aval', 'aval_rechazado']

/** A qué planes puede pasar hoy y cuánto le falta pagar. Vacío si todavía no le corresponde. */
export function opcionesAmpliar(p: ProyectoAmpliable): OpcionAmpliar[] {
  const actual = planServing(p.plan_pago)
  if (!actual || !p.plan_pago || !p.estado_actual || SIN_PAGAR.includes(p.estado_actual)) return []
  if (!firmoOfertaCita(p.firma_digital)) return []
  if (p.pago_en_dos_partes && !p.saldo_pagado_en) return []
  const enDolares = p.pasarela_pago === 'Bold USD'
  return (DESTINOS[p.plan_pago] || []).map((slug) => ({
    plan: slug,
    convocatorias: PLANES_SERVING[slug].convocatorias!,
    valor: enDolares
      ? COBRO_EXTERIOR.precioUsdFijo[slug] - COBRO_EXTERIOR.precioUsdFijo[p.plan_pago!]
      : desglosarPrecio(PLANES_SERVING[slug].montoCop - actual.montoCop).total,
    moneda: enDolares ? 'USD' : 'COP',
  }))
}

export const valorTexto = (o: { valor: number; moneda: 'COP' | 'USD' }) =>
  o.moneda === 'USD' ? `US$${o.valor.toLocaleString('es-CO')}` : `$${o.valor.toLocaleString('es-CO')}`

/** Lo que el cliente acepta antes de pagar. Es un anexo de su contrato. */
export function textoAmpliacion(de: string, o: OpcionAmpliar): string {
  const antes = PLANES_SERVING[de].convocatorias!
  return `ANEXO: MÁS CONVOCATORIAS PARA SU PLAN

1. Su plan pasa de ${antes} a ${o.convocatorias} convocatorias en total. Las que ya usó cuentan
   dentro de ese total.
2. Paga solo la diferencia entre los dos planes: ${valorTexto(o)}${o.moneda === 'USD' ? ', sin IVA' : ' COP, IVA incluido'}, en un
   solo pago. El cambio empieza cuando se confirme el pago.
3. Las convocatorias adicionales se escogen entre las que encajen con el mismo
   proyecto. Incluyen sus términos de referencia, la postulación y el
   acompañamiento, como en su contrato.
4. Este pago no se devuelve en dinero, sin perjuicio de los derechos que la ley
   le reconoce como consumidor. SERVING no garantiza la aprobación de ninguna
   convocatoria.
5. Lo demás de su contrato sigue igual, incluida la comisión de éxito.`
}

export const ampliacionesDe = (firma: unknown): Ampliacion[] => {
  const lista = leerFirma(firma)?.ampliaciones
  return Array.isArray(lista) ? (lista as Ampliacion[]) : []
}

/** La aceptación queda guardada. Si vuelve a aceptar la misma opción sin haber pagado, se reemplaza. */
export function firmaConAceptacion(firma: unknown, nueva: Ampliacion): Record<string, unknown> {
  const otras = ampliacionesDe(firma).filter((x) => x.pagada_en || x.a !== nueva.a)
  return { ...(leerFirma(firma) || {}), ampliaciones: [...otras, nueva] }
}

/**
 * Qué se guarda cuando Bold confirma el pago. null = ese pago ya estaba anotado.
 * Nunca baja un plan: si ya tenía uno igual o mayor, solo deja el pago marcado para revisar.
 */
export function aplicarAmpliacion(
  p: { plan_pago: string | null; firma_digital: unknown },
  a: string,
  paymentId: string | null,
  ahora: string,
): { cambios: Record<string, unknown>; revisar: boolean } | null {
  const lista = ampliacionesDe(p.firma_digital)
  if (paymentId && lista.some((x) => x.bold_payment_id === paymentId)) return null
  const pendiente = lista.find((x) => x.a === a && !x.pagada_en)
  const tiene = planServing(p.plan_pago)?.convocatorias ?? Infinity
  const nuevo = PLANES_SERVING[a]
  // También se revisa si aceptó desde otro plan: el valor que pagó ya no es la diferencia justa.
  const sube = nuevo.convocatorias! > tiene
  const revisar = !sube || !pendiente || pendiente.de !== p.plan_pago
  const pagada = { ...(pendiente || { de: p.plan_pago, a }), pagada_en: ahora, bold_payment_id: paymentId, ...(revisar ? { revisar: true } : {}) }
  return {
    revisar,
    cambios: {
      ...(sube
        ? { plan_pago: a, monto_solicitado_cop: nuevo.montoCop, monto_solicitado_usd: COBRO_EXTERIOR.precioUsdFijo[a] ?? null }
        : {}),
      firma_digital: { ...(leerFirma(p.firma_digital) || {}), ampliaciones: [...lista.filter((x) => x !== pendiente), pagada] },
    },
  }
}
