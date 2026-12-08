import { NextRequest, NextResponse } from 'next/server'
import { motorAutorizado } from '@/lib/candadoMotores'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { revisarAcompanamientosPostGane } from '@/lib/ofertaPostGane'

/**
 * REVISIÓN DIARIA de la ayuda después de ganar (programada en vercel.json):
 * crea ofertas nuevas, vence las que pasaron 30 días, manda el enlace de pago
 * 5 días antes, detiene si una fecha pasa sin pago y termina a los 12 meses.
 */
export const maxDuration = 300

export async function GET(req: NextRequest) {
  if (!(await motorAutorizado(req, null))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const resumen = await revisarAcompanamientosPostGane(supabaseAdmin)
    return NextResponse.json({ ok: true, ...resumen })
  } catch (e) {
    console.error('[postgane/revisar]', e)
    return NextResponse.json({ error: 'Error revisando los acompañamientos' }, { status: 500 })
  }
}
