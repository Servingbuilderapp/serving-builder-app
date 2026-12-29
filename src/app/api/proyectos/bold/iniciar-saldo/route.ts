import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { armarBotonBold } from '@/lib/bold'
import { ordenBold } from '@/lib/ordenBold'

/**
 * Arma los datos firmados que necesita el botón de Bold para cobrar la
 * SEGUNDA MITAD de una estructuración que el cliente eligió pagar en dos partes.
 *
 * Esa segunda mitad es lo que pone en marcha la búsqueda de convocatorias:
 * mientras no se pague, la búsqueda no arranca (ver lanzarBusquedaConvocatorias).
 *
 * Usa un número de orden NUEVO (distinto al del anticipo) para que el aviso de
 * Bold sepa que este pago es la segunda mitad y no el anticipo.
 */
export async function POST(req: Request) {
  try {
    const { proyectoId } = await req.json()
    if (!proyectoId) {
      return NextResponse.json({ error: 'Falta el id del proyecto' }, { status: 400 })
    }

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    const { data: proyecto, error } = await supabaseAdmin
      .from('proyectos_clientes_serving')
      .select('id, nombre_iniciativa, estado_actual, pago_en_dos_partes, saldo_cop, saldo_pagado_en')
      .eq('id', proyectoId)
      .single()

    if (error || !proyecto) {
      return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 })
    }
    if (!proyecto.pago_en_dos_partes || !proyecto.saldo_cop) {
      return NextResponse.json({ error: 'Este proyecto no tiene una segunda mitad por pagar' }, { status: 400 })
    }
    if (proyecto.saldo_pagado_en) {
      return NextResponse.json({ error: 'La segunda mitad de este proyecto ya está pagada' }, { status: 409 })
    }
    if (proyecto.estado_actual === 'pendiente_pago') {
      return NextResponse.json({ error: 'Primero hay que pagar la primera mitad' }, { status: 409 })
    }

    const origin = new URL(req.url).origin
    const boton = armarBotonBold({
      orderId: ordenBold('segundaMitad', String(proyecto.id)),
      amount: Math.round(Number(proyecto.saldo_cop)),
      currency: 'COP',
      description: `Segunda mitad — ${(proyecto.nombre_iniciativa || 'Estructuración').slice(0, 90)}`,
      redirectionUrl: `${origin}/dashboard?pago=en_proceso`,
    })

    // Se guarda para poder relacionar el aviso de Bold con la segunda mitad de este proyecto.
    await supabaseAdmin.from('proyectos_clientes_serving').update({ saldo_bold_order_id: boton.orderId }).eq('id', proyecto.id)

    return NextResponse.json(boton)
  } catch (error: unknown) {
    console.error('Error iniciando el cobro de la segunda mitad:', error)
    const mensaje = error instanceof Error ? error.message : 'Error al iniciar el pago'
    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}
