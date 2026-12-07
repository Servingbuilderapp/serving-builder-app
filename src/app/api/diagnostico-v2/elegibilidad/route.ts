import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { ConvocatoriaParaPuntaje } from '@/lib/puntajeRapido'
import { armarVeredictoAntesDePagar, type DatosDiagnostico } from '@/lib/veredictoAntesDePagar'

/**
 * Veredicto de elegibilidad ANTES de pagar. El cliente manda el código de su
 * diagnóstico y su correo (igual que para volver a verlo). Solo se responde si el
 * correo coincide. No usa IA: compara su diagnóstico con la biblioteca abierta.
 */

const COLUMNAS_BASE =
  'id, nombre, entidad, sector, objetivo, linea_tematica, territorio, paises_elegibles, tipo_postulante, monto_maximo, moneda, contrapartida_exigida, contrapartida_detalle, requisitos_habilitantes, fecha_cierre'
const COLUMNAS_CON_CONDICIONES = `${COLUMNAS_BASE}, consorcio_obligatorio, madurez_financiable, verificada_en`

export async function POST(req: Request) {
  try {
    const { codigo, email } = await req.json()
    const codigoLimpio = String(codigo || '').trim()
    const correo = String(email || '').trim().toLowerCase()
    if (!codigoLimpio || !correo) {
      return NextResponse.json({ error: 'Falta el código o el correo del diagnóstico.' }, { status: 400 })
    }

    const { data } = await supabaseAdmin
      .from('diagnosticos')
      .select('email, datos_formulario')
      .eq('codigo_acceso', codigoLimpio)
      .maybeSingle()

    const correoGuardado = String(data?.email || '').trim().toLowerCase()
    if (!data || correoGuardado !== correo || !data.datos_formulario || typeof data.datos_formulario !== 'object') {
      return NextResponse.json({ error: 'No encontramos ese diagnóstico.' }, { status: 404 })
    }

    // La biblioteca abierta, con las condiciones si la base ya tiene esas columnas.
    const hoy = new Date().toISOString().slice(0, 10)
    let consulta = await supabaseAdmin
      .from('biblioteca_convocatorias')
      .select(COLUMNAS_CON_CONDICIONES)
      .or(`fecha_cierre.is.null,fecha_cierre.gte.${hoy}`)
      .limit(2000)
    if (consulta.error) {
      consulta = (await supabaseAdmin
        .from('biblioteca_convocatorias')
        .select(COLUMNAS_BASE)
        .or(`fecha_cierre.is.null,fecha_cierre.gte.${hoy}`)
        .limit(2000)) as unknown as typeof consulta
    }
    const biblioteca = ((consulta.data || []) as unknown as ConvocatoriaParaPuntaje[]).filter((c) => c.nombre)

    const veredicto = armarVeredictoAntesDePagar(data.datos_formulario as DatosDiagnostico, biblioteca)
    return NextResponse.json(veredicto)
  } catch (error) {
    console.error('Error en /api/diagnostico-v2/elegibilidad:', error)
    return NextResponse.json({ error: 'No pudimos revisar tu elegibilidad ahora.' }, { status: 500 })
  }
}
