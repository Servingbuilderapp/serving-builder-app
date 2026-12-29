import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { armarBotonBold } from '@/lib/bold'
import { ordenBold } from '@/lib/ordenBold'
import { leerAcompanamientoPropio } from '@/lib/duenoPostGane'
import { cobroDeUnMes, pagoPendiente } from '@/lib/ofertaPostGane'
import { ACOMPANAMIENTO_POSTGANE } from '@/lib/acompanamientoPostGane'

/**
 * Arma el botón de Bold para el mes que toca pagar. El valor se calcula aquí, en el
 * servidor, con la TRM de hoy (Colombia, + IVA) o en dólares (exterior).
 */
export async function POST(req: Request) {
  try {
    const { acompanamientoId } = await req.json()
    if (!acompanamientoId) return NextResponse.json({ error: 'Falta el acompañamiento' }, { status: 400 })
    const { a, esDueno, esEquipo } = await leerAcompanamientoPropio(String(acompanamientoId))
    if (!a) return NextResponse.json({ error: 'No se encontró el acompañamiento' }, { status: 404 })
    if (!esDueno && !esEquipo) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })

    const pago = await pagoPendiente(supabaseAdmin, a)
    if (!pago) return NextResponse.json({ error: 'No hay ningún pago pendiente en este momento.' }, { status: 409 })

    const cobro = await cobroDeUnMes(a)
    const origin = new URL(req.url).origin
    const boton = armarBotonBold({
      orderId: ordenBold('postGane', String(pago.id)),
      amount: cobro.monto,
      currency: cobro.moneda,
      description: `Acompañamiento después de ganar · mes ${pago.mes} de ${ACOMPANAMIENTO_POSTGANE.mesesDuracion}`,
      redirectionUrl: `${origin}/ayuda-despues-de-ganar?pago=en_proceso`,
    })
    // Se guarda para que el aviso de Bold sepa qué mes se pagó.
    await supabaseAdmin
      .from('pagos_postgane')
      .update({ bold_order_id: boton.orderId, moneda: cobro.moneda, monto: cobro.monto, tasa: cobro.tasa })
      .eq('id', pago.id)
    return NextResponse.json(boton)
  } catch (e) {
    console.error('[postgane/pagar]', e)
    const mensaje = e instanceof Error ? e.message : 'Error al preparar el pago'
    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}
