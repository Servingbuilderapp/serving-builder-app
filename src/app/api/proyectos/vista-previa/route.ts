import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { calcularLimiteParaAgendar, limiteParaDecidir } from '@/lib/vistaPrevia'

/**
 * El equipo de Serving maneja la vista previa de un cliente.
 * - iniciar:       el cliente dijo que sí → empieza a correr el plazo para agendar.
 * - reunion_hecha: terminó la reunión → empiezan las 48 horas para decidir.
 * - cancelar:      se detiene el reloj (por ejemplo, porque el cliente ya decidió).
 */
export async function POST(req: Request) {
  try {
    if (!(await esEquipoServing())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    }
    const { proyectoId, accion } = await req.json()
    if (!proyectoId || !['iniciar', 'reunion_hecha', 'cancelar'].includes(accion)) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }

    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
    const tabla = supabase.from('proyectos_clientes_serving')

    if (accion === 'iniciar') {
      const limite = calcularLimiteParaAgendar()
      const { data, error } = await tabla
        .update({
          vista_previa_estado: 'esperando_cita',
          vista_previa_agendar_hasta: limite.toISOString(),
          vista_previa_decidir_hasta: null,
          vista_previa_recordatorio_enviado: false,
        })
        .eq('id', proyectoId)
        .eq('estado_actual', 'pendiente_pago')
        .is('vista_previa_estado', null)
        .select('id')
      if (error) throw error
      if (!data || data.length === 0) {
        return NextResponse.json({ error: 'Solo se puede iniciar en un proyecto pendiente de pago y sin vista previa.' }, { status: 409 })
      }
      return NextResponse.json({ success: true, limite: limite.toISOString() })
    }

    if (accion === 'reunion_hecha') {
      const limite = limiteParaDecidir()
      const { data, error } = await tabla
        .update({ vista_previa_estado: 'reunion_hecha', vista_previa_decidir_hasta: limite.toISOString() })
        .eq('id', proyectoId)
        .eq('vista_previa_estado', 'esperando_cita')
        .select('id')
      if (error) throw error
      if (!data || data.length === 0) {
        return NextResponse.json({ error: 'Este proyecto no está esperando la reunión.' }, { status: 409 })
      }
      return NextResponse.json({ success: true, limite: limite.toISOString() })
    }

    const { error } = await tabla
      .update({
        vista_previa_estado: null,
        vista_previa_agendar_hasta: null,
        vista_previa_decidir_hasta: null,
        vista_previa_recordatorio_enviado: false,
      })
      .eq('id', proyectoId)
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    const mensaje = error instanceof Error ? error.message : 'Error al actualizar la vista previa'
    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}
