import { NextResponse } from 'next/server'
import { armarBotonBold } from '@/lib/bold'
import { ordenBold } from '@/lib/ordenBold'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { COBRO_AMPLIACION, firmaConAceptacion, opcionesAmpliar, textoAmpliacion } from '@/lib/ampliarPlan'

/**
 * El cliente aceptó el anexo para postular a más convocatorias: se guarda su aceptación y se arma el
 * cobro de la diferencia. Solo el dueño del proyecto, con su sesión. El valor lo pone el servidor.
 */
export async function POST(req: Request) {
  try {
    const { proyectoId, plan, acepta } = await req.json()
    if (!proyectoId || !plan || acepta !== true) {
      return NextResponse.json({ error: 'Primero acepta las condiciones.' }, { status: 400 })
    }
    const { data: { user } } = await (await createClient()).auth.getUser()
    if (!user?.email) return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 })

    const { data: proyecto, error } = await supabaseAdmin
      .from('proyectos_clientes_serving')
      .select('id, nombre_iniciativa, correo_cliente, estado_actual, plan_pago, firma_digital, pasarela_pago, pago_en_dos_partes, saldo_pagado_en')
      .eq('id', proyectoId)
      .maybeSingle()
    if (error) throw error
    if (!proyecto || String(proyecto.correo_cliente || '').toLowerCase().trim() !== user.email.toLowerCase().trim()) {
      return NextResponse.json({ error: 'No encontramos tu proyecto.' }, { status: 404 })
    }
    const opcion = opcionesAmpliar(proyecto).find((o) => o.plan === plan)
    if (!opcion) return NextResponse.json({ error: 'Este cambio no está disponible para tu plan.' }, { status: 409 })

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida'
    const { error: errorFirma } = await supabaseAdmin
      .from('proyectos_clientes_serving')
      .update({
        firma_digital: firmaConAceptacion(proyecto.firma_digital, {
          de: proyecto.plan_pago,
          a: opcion.plan,
          aceptada_en: new Date().toISOString(),
          ip,
          valor: opcion.valor,
          moneda: opcion.moneda,
          texto: textoAmpliacion(proyecto.plan_pago, opcion),
        }),
      })
      .eq('id', proyecto.id)
    if (errorFirma) throw errorFirma

    return NextResponse.json(
      armarBotonBold({
        orderId: ordenBold(COBRO_AMPLIACION[opcion.plan], String(proyecto.id)),
        amount: opcion.valor,
        currency: opcion.moneda,
        description: `Pasar a ${opcion.convocatorias} convocatorias — ${(proyecto.nombre_iniciativa || 'Mi proyecto').slice(0, 80)}`,
        redirectionUrl: `${new URL(req.url).origin}/dashboard?pago=ampliacion`,
      }),
    )
  } catch (error: unknown) {
    console.error('Error iniciando el cobro de más convocatorias:', error)
    return NextResponse.json({ error: 'No pudimos preparar el pago. Intenta de nuevo.' }, { status: 500 })
  }
}
