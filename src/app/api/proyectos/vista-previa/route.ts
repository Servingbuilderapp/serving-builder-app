import { NextResponse, after } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { arrancarEstructuracion } from '@/lib/arrancarEstructuracion'

/**
 * El equipo de Serving maneja «ver mi proyecto antes de pagar» (US$97) de un cliente.
 * - marcar_pagada: el cliente pagó los US$97 por fuera de Bold (Global66, Bre-B…) →
 *                  arranca la estructuración, igual que si hubiera pagado con Bold.
 * - conservar:     hay un contrato verbal o escrito → el proyecto NO se borra al mes.
 * - quitar_conservar: vuelve a correr el mes de guardado.
 */
export async function POST(req: Request) {
  try {
    if (!(await esEquipoServing())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    }
    const { proyectoId, accion } = await req.json()
    if (!proyectoId || !['marcar_pagada', 'conservar', 'quitar_conservar'].includes(accion)) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }

    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
    const tabla = supabase.from('proyectos_clientes_serving')

    if (accion === 'marcar_pagada') {
      const { data, error } = await tabla
        .update({ vista_previa_estado: 'pagada', vista_previa_pagada_en: new Date().toISOString() })
        .eq('id', proyectoId)
        .eq('vista_previa_estado', 'por_pagar')
        .select('id')
      if (error) throw error
      if (!data || data.length === 0) {
        return NextResponse.json({ error: 'Este proyecto no está esperando el pago de los US$97.' }, { status: 409 })
      }
      const origen = new URL(req.url).origin
      after(async () => {
        await arrancarEstructuracion(String(proyectoId), origen)
      })
      return NextResponse.json({ success: true })
    }

    if (accion === 'conservar') {
      const { data, error } = await tabla
        .update({ vista_previa_estado: 'conservar' })
        .eq('id', proyectoId)
        .in('vista_previa_estado', ['pagada', 'lista'])
        .select('id')
      if (error) throw error
      if (!data || data.length === 0) {
        return NextResponse.json({ error: 'Este proyecto no tiene una vista previa pagada.' }, { status: 409 })
      }
      return NextResponse.json({ success: true })
    }

    // quitar_conservar: vuelve a 'lista' si ya tenía fechas; si no, a 'pagada' (sigue estructurándose).
    const { data: fila } = await tabla.select('vista_previa_borrar_el').eq('id', proyectoId).maybeSingle()
    const { error } = await supabase
      .from('proyectos_clientes_serving')
      .update({ vista_previa_estado: fila?.vista_previa_borrar_el ? 'lista' : 'pagada' })
      .eq('id', proyectoId)
      .eq('vista_previa_estado', 'conservar')
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    const mensaje = error instanceof Error ? error.message : 'Error al actualizar la vista previa'
    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}
