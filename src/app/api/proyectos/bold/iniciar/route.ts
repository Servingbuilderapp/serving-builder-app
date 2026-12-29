import { NOMBRE_MINIMA, esMinima } from '@/lib/estructuracionMinima'
import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { armarBotonBold } from '@/lib/bold'
import { COBRO_EXTERIOR, desglosarPrecio } from '@/lib/mediosDePago'
import { PLAN_EMPRENDEDOR } from '@/lib/planEmprendedor'
import { PLAN_IMPULSO } from '@/lib/planImpulso'
import { PLAN_RECONSTRUIR } from '@/lib/planReconstruir'
import { PLAN_VISTA_PREVIA, PRECIO_VISTA_PREVIA_USD } from '@/lib/vistaPrevia'
import { tieneBono } from '@/lib/ofertaServing'
import { ordenBold } from '@/lib/ordenBold'
import { obtenerTasa, precioColombia } from '@/lib/tasaCambio'

/**
 * Arma los datos firmados que necesita el botón de Bold para cobrar el
 * ANTICIPO (mitad al firmar) de un proyecto de Estructuración que ya se
 * creó como 'pendiente_pago' (ver /api/proyectos/crear).
 *
 * Solo cobra el anticipo automático, igual que hoy hace el equipo a mano en
 * /api/proyectos/marcar-pagado. El segundo pago (saldo, el día de la
 * entrega) sigue funcionando como hasta ahora — no lo toca esta ruta.
 *
 * Usa la llave de service role porque `proyectos_clientes_serving` tiene el
 * candado de seguridad (RLS) activado sin políticas abiertas para esto.
 */
export async function POST(req: Request) {
  try {
    const { proyectoId, pagoCompleto } = await req.json()
    if (!proyectoId) {
      return NextResponse.json({ error: 'Falta el id del proyecto' }, { status: 400 })
    }

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    const { data: proyecto, error } = await supabaseAdmin
      .from('proyectos_clientes_serving')
      .select('id, nombre_iniciativa, estado_actual, monto_solicitado_cop, monto_solicitado_usd, pasarela_pago, plan_pago, vista_previa_estado, vista_previa_abono_aplicado, firma_digital')
      .eq('id', proyectoId)
      .single()

    if (error || !proyecto) {
      return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 })
    }
    if (proyecto.estado_actual !== 'pendiente_pago') {
      return NextResponse.json({ error: 'Este proyecto ya no está pendiente de pago' }, { status: 409 })
    }
    // Ver el proyecto estructurado antes de pagar: US$97, precio único.
    // Exterior: US$97 sin IVA. Colombia: su equivalente en pesos con la TRM del día + IVA (19 %).
    // Lleva su propio número de orden para que el webhook no lo confunda con el pago del plan.
    if (proyecto.plan_pago === PLAN_VISTA_PREVIA) {
      if (proyecto.vista_previa_estado !== 'por_pagar') {
        return NextResponse.json({ error: 'Este pago ya se hizo' }, { status: 409 })
      }
      const enPesos = proyecto.pasarela_pago !== 'Bold USD'
      const montoVp = enPesos
        ? precioColombia(PRECIO_VISTA_PREVIA_USD, (await obtenerTasa()).tasa).total
        : PRECIO_VISTA_PREVIA_USD
      const origenVp = new URL(req.url).origin
      const botonVp = armarBotonBold({
        orderId: ordenBold('vistaPrevia', String(proyecto.id)),
        amount: montoVp,
        currency: enPesos ? 'COP' : 'USD',
        description: `${esMinima(proyecto.firma_digital) ? NOMBRE_MINIMA : 'Ver mi proyecto estructurado'} — ${(proyecto.nombre_iniciativa || 'Proyecto').slice(0, 80)}`,
        redirectionUrl: `${origenVp}/gracias?de=${esMinima(proyecto.firma_digital) ? 'minima' : 'plan'}`,
      })
      await supabaseAdmin
        .from('proyectos_clientes_serving')
        .update({ vista_previa_bold_order_id: botonVp.orderId })
        .eq('id', proyecto.id)
      return NextResponse.json(botonVp)
    }

    // Si ya pagó los US$97 y contrata un plan con abono dentro de los 7 días,
    // se le descuentan (ver /api/proyectos/crear, que marca vista_previa_abono_aplicado).
    const abonoUsd = proyecto.vista_previa_abono_aplicado === true ? PRECIO_VISTA_PREVIA_USD : 0

    // Cliente de otro país: se cobra TODO de una vez, en dólares, sin IVA.
    if (proyecto.pasarela_pago === 'Bold USD') {
      const montoUsdPlan = COBRO_EXTERIOR.precioUsdFijo[proyecto.plan_pago] ?? proyecto.monto_solicitado_usd
      const montoUsd = montoUsdPlan ? Math.max(0, Number(montoUsdPlan) - abonoUsd) : montoUsdPlan
      if (!montoUsd) {
        return NextResponse.json({ error: 'Este proyecto no tiene precio en dólares' }, { status: 400 })
      }
      const origenUsd = new URL(req.url).origin
      const botonUsd = armarBotonBold({
        orderId: proyecto.id,
        amount: Math.round(Number(montoUsd)),
        currency: 'USD',
        description: `Pago total — ${(proyecto.nombre_iniciativa || 'Estructuración').slice(0, 90)}`,
        redirectionUrl: `${origenUsd}/gracias?de=plan`,
      })
      await supabaseAdmin.from('proyectos_clientes_serving').update({ bold_order_id: botonUsd.orderId }).eq('id', proyecto.id)
      return NextResponse.json(botonUsd)
    }
    if (proyecto.pasarela_pago !== 'Manual' || !proyecto.monto_solicitado_cop) {
      return NextResponse.json(
        { error: 'Este proyecto no tiene un cobro automático disponible' },
        { status: 400 }
      )
    }

    const precio = desglosarPrecio(proyecto.monto_solicitado_cop)
    // El cliente puede elegir pagar todo de una vez (pagoCompleto) o en dos
    // partes (por defecto: la mitad al firmar, la otra mitad la cobra el equipo).
    // Los planes Emprendedor, Impulso y Reconstruir siempre se pagan completos (un solo pago, con IVA).
    const pagaTodo =
      pagoCompleto === true ||
      tieneBono(proyecto.firma_digital) ||
      proyecto.plan_pago === PLAN_EMPRENDEDOR ||
      proyecto.plan_pago === PLAN_IMPULSO ||
      proyecto.plan_pago === PLAN_RECONSTRUIR
    // El abono de los US$97 se pasa a pesos con la TRM del día, con su IVA (como se cobró en
    // Colombia), y se descuenta del primer pago, que también lleva IVA.
    const abonoCop = abonoUsd > 0 ? precioColombia(abonoUsd, (await obtenerTasa()).tasa).total : 0
    const montoACobrar = Math.max(
      0,
      (pagaTodo || precio.anticipoConIva === 0 ? precio.total : precio.anticipoConIva) - abonoCop,
    )
    if (!montoACobrar) {
      return NextResponse.json(
        { error: 'Este proyecto no tiene costo de estructuración (solo comisión de éxito)' },
        { status: 400 }
      )
    }

    const origin = new URL(req.url).origin
    const boton = armarBotonBold({
      orderId: proyecto.id,
      amount: montoACobrar,
      currency: 'COP',
      description: `${pagaTodo ? 'Pago total' : 'Anticipo'} — ${(proyecto.nombre_iniciativa || 'Estructuración').slice(0, 90)}`,
      redirectionUrl: `${origin}/gracias?de=plan`,
    })

    // Se guarda para poder relacionar el webhook con este proyecto.
    await supabaseAdmin.from('proyectos_clientes_serving').update({ bold_order_id: boton.orderId }).eq('id', proyecto.id)

    // Se deja anotado si el cliente eligió pagar en dos partes y cuánto queda por pagar:
    // con eso el panel le muestra el botón de la segunda mitad. Va en un guardado aparte
    // para que, si faltara correr supabase_migration_segundo_pago.sql, el cobro del
    // anticipo no se dañe.
    const enDosPartes = !pagaTodo && precio.anticipoConIva > 0
    const { error: errorDosPartes } = await supabaseAdmin
      .from('proyectos_clientes_serving')
      .update({ pago_en_dos_partes: enDosPartes, saldo_cop: enDosPartes ? precio.saldoConIva : null })
      .eq('id', proyecto.id)
    if (errorDosPartes) console.error('No se pudo anotar el pago en dos partes (¿falta el SQL del segundo pago?):', errorDosPartes)

    return NextResponse.json(boton)
  } catch (error: unknown) {
    console.error('Error iniciando cobro de Bold para un proyecto:', error)
    const mensaje = error instanceof Error ? error.message : 'Error al iniciar el pago'
    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}
