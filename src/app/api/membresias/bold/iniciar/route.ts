import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { armarBotonBold } from '@/lib/bold'
import { nivelPorSlug, precioAnualUsd } from '@/lib/membresias'

/**
 * Arma los datos firmados que necesita el botón de Bold para cobrar una
 * membresía que ya se creó como 'pendiente_pago' (ver /api/membresias/crear).
 *
 * Usa la llave de service role porque `membresias_clientes` tiene el
 * candado de seguridad (RLS) activado sin políticas abiertas para esto.
 */
export async function POST(req: Request) {
  try {
    const { membresiaId } = await req.json()
    if (!membresiaId) {
      return NextResponse.json({ error: 'Falta el id de la membresía' }, { status: 400 })
    }

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    const { data: membresia, error } = await supabaseAdmin
      .from('membresias_clientes')
      .select('id, nivel, ciclo, estado, pais, monto_cop')
      .eq('id', membresiaId)
      .single()

    if (error || !membresia) {
      return NextResponse.json({ error: 'No se encontró la membresía' }, { status: 404 })
    }
    if (membresia.estado !== 'pendiente_pago') {
      return NextResponse.json({ error: 'Esta membresía ya no está pendiente de pago' }, { status: 409 })
    }
    const origin = new URL(req.url).origin

    // Cliente de otro país: se cobra en dólares, sin IVA. El precio se calcula
    // aquí con la tabla de niveles, no con lo que mande el navegador.
    if (membresia.pais !== 'colombia') {
      const nivel = nivelPorSlug(membresia.nivel)
      if (!nivel) {
        return NextResponse.json({ error: 'No se encontró el nivel de esta membresía' }, { status: 400 })
      }
      const montoUsd = membresia.ciclo === 'anual' ? precioAnualUsd(nivel) : nivel.precioMensualUsd
      const botonUsd = armarBotonBold({
        orderId: membresia.id,
        amount: Math.round(Number(montoUsd)),
        currency: 'USD',
        description: `Membresía ${membresia.nivel} (${membresia.ciclo})`.slice(0, 100),
        redirectionUrl: `${origin}/membresia?pago=en_proceso`,
      })
      await supabaseAdmin.from('membresias_clientes').update({ bold_order_id: botonUsd.orderId }).eq('id', membresia.id)
      return NextResponse.json(botonUsd)
    }

    if (!membresia.monto_cop) {
      return NextResponse.json({ error: 'Esta membresía no tiene precio en pesos' }, { status: 400 })
    }

    const boton = armarBotonBold({
      orderId: membresia.id,
      amount: membresia.monto_cop,
      currency: 'COP',
      description: `Membresía ${membresia.nivel} (${membresia.ciclo})`.slice(0, 100),
      redirectionUrl: `${origin}/membresia?pago=en_proceso`,
    })

    // Se guarda para poder relacionar el webhook con esta membresía.
    await supabaseAdmin.from('membresias_clientes').update({ bold_order_id: boton.orderId }).eq('id', membresia.id)

    return NextResponse.json(boton)
  } catch (error: unknown) {
    console.error('Error iniciando cobro de Bold para una membresía:', error)
    const mensaje = error instanceof Error ? error.message : 'Error al iniciar el pago'
    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}
