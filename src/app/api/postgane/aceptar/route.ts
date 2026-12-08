import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { leerAcompanamientoPropio } from '@/lib/duenoPostGane'
import { asegurarPagoDelMes } from '@/lib/ofertaPostGane'
import { condicionesPostGane } from '@/lib/acompanamientoPostGane'

/** El cliente acepta la oferta de ayuda después de ganar. Solo el dueño del proyecto. */
export async function POST(req: Request) {
  try {
    const { acompanamientoId, acepta } = await req.json()
    if (!acompanamientoId || acepta !== true) {
      return NextResponse.json({ error: 'Debes marcar que aceptas las condiciones.' }, { status: 400 })
    }
    const { a, correoUsuario, esDueno } = await leerAcompanamientoPropio(String(acompanamientoId))
    if (!a) return NextResponse.json({ error: 'No se encontró la oferta' }, { status: 404 })
    if (!esDueno) return NextResponse.json({ error: 'Solo el dueño del proyecto puede aceptar esta oferta' }, { status: 403 })
    if (a.estado !== 'ofrecida') {
      return NextResponse.json({ error: 'Esta oferta ya no está abierta.' }, { status: 409 })
    }
    const ahora = new Date()
    if (new Date(a.vence_oferta_en).getTime() < ahora.getTime()) {
      return NextResponse.json({ error: 'El plazo para aceptar esta oferta ya venció.' }, { status: 409 })
    }

    const firma = {
      tipo: 'acompanamiento_postgane',
      correo: correoUsuario,
      fecha: ahora.toISOString(),
      ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
      navegador: req.headers.get('user-agent') || null,
      mensual_usd: a.mensual_usd,
      condiciones: condicionesPostGane({ mensualUsd: Number(a.mensual_usd), exterior: a.exterior }),
    }
    const { data: hecho, error } = await supabaseAdmin
      .from('acompanamientos_postgane')
      .update({ estado: 'aceptada', aceptada_en: ahora.toISOString(), firma, actualizado_en: ahora.toISOString() })
      .eq('id', a.id)
      .eq('estado', 'ofrecida')
      .select('id')
    if (error) throw error
    if (!hecho?.length) return NextResponse.json({ error: 'Esta oferta ya no está abierta.' }, { status: 409 })

    // El primer pago queda listo para pagar ya, con el mismo plazo de la oferta.
    await asegurarPagoDelMes(supabaseAdmin, { ...a, estado: 'aceptada' }, 1, a.vence_oferta_en)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[postgane/aceptar]', e)
    return NextResponse.json({ error: 'No se pudo registrar la aceptación' }, { status: 500 })
  }
}
