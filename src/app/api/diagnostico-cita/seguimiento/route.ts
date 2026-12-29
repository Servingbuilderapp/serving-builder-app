import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { VERSION_CITA, fechaEnDias, pasoGuardado } from '@/lib/diagnosticoCita'

/** Guarda la fecha en que la persona quiere que le escribamos. Se reconoce por el código de su diagnóstico. */
export async function POST(req: Request) {
  try {
    const { codigo, fecha } = await req.json()
    const codigoLimpio = String(codigo || '').trim()
    if (!/^[\w-]{20,40}$/.test(codigoLimpio)) {
      return NextResponse.json({ error: 'No encontramos tu diagnóstico.' }, { status: 404 })
    }
    // Comparar como texto sirve porque las fechas van en formato AAAA-MM-DD.
    const valida = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(Date.parse(fecha))
    if (!valida || fecha < fechaEnDias(1) || fecha > fechaEnDias(366)) {
      return NextResponse.json({ error: 'Escoge un día entre mañana y un año.' }, { status: 400 })
    }

    const { data: fila } = await supabaseAdmin
      .from('diagnosticos')
      .select('id, datos_formulario')
      .eq('codigo_acceso', codigoLimpio)
      .maybeSingle()
    const datos = (fila?.datos_formulario || {}) as Record<string, string>
    if (!fila || datos.version !== VERSION_CITA || pasoGuardado(datos) !== 'momento') {
      return NextResponse.json({ error: 'No encontramos tu diagnóstico.' }, { status: 404 })
    }

    const { error } = await supabaseAdmin
      .from('diagnosticos')
      .update({ datos_formulario: { ...datos, seguimiento: fecha, seguimientoElegido: 'si' } })
      .eq('id', fila.id)
    if (error) throw error
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error en /api/diagnostico-cita/seguimiento:', error)
    return NextResponse.json({ error: 'No pudimos guardar la fecha. Intenta de nuevo.' }, { status: 500 })
  }
}
