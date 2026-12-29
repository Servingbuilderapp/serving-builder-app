import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import {
  BUCKET_DOCUMENTOS,
  EXTENSIONES_DOCUMENTO,
  MAXIMO_DOCUMENTOS,
  VERSION_CITA,
  carpetaDocumentos,
  pasoGuardado,
  tieneCita,
} from '@/lib/diagnosticoCita'

/**
 * Da un permiso de subida de un solo uso para el documento del diagnóstico.
 * La persona todavía no tiene cuenta: se reconoce por el código que recibió al terminar.
 */
export async function POST(req: Request) {
  try {
    const { codigo, nombre } = await req.json()
    const codigoLimpio = String(codigo || '').trim()
    const extension = String(nombre || '').split('.').pop()?.toLowerCase() || ''
    if (!/^[\w-]{20,40}$/.test(codigoLimpio)) {
      return NextResponse.json({ error: 'No encontramos tu diagnóstico.' }, { status: 404 })
    }
    if (!EXTENSIONES_DOCUMENTO.includes(extension)) {
      return NextResponse.json({ error: 'Sube tu documento en PDF o Word.' }, { status: 400 })
    }

    const { data: fila } = await supabaseAdmin
      .from('diagnosticos')
      .select('datos_formulario')
      .eq('codigo_acceso', codigoLimpio)
      .maybeSingle()
    const datos = (fila?.datos_formulario || {}) as Record<string, string>
    if (datos.version !== VERSION_CITA || !tieneCita(pasoGuardado(datos))) {
      return NextResponse.json({ error: 'No encontramos tu diagnóstico.' }, { status: 404 })
    }

    const carpeta = carpetaDocumentos(codigoLimpio)
    const almacen = supabaseAdmin.storage.from(BUCKET_DOCUMENTOS)
    const { data: subidos } = await almacen.list(carpeta)
    if ((subidos || []).length >= MAXIMO_DOCUMENTOS) {
      return NextResponse.json({ error: `Ya subiste ${MAXIMO_DOCUMENTOS} documentos. Los demás los vemos en la cita.` }, { status: 400 })
    }

    // El nombre original puede traer tildes que el almacén no acepta: se guarda uno limpio.
    const base =
      String(nombre)
        .replace(/\.[^.]+$/, '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) || 'documento'
    const { data, error } = await almacen.createSignedUploadUrl(`${carpeta}/${Date.now()}-${base}.${extension}`)
    if (error || !data) throw error

    return NextResponse.json({ ruta: data.path, token: data.token })
  } catch (error) {
    console.error('Error en /api/diagnostico-cita/documento:', error)
    return NextResponse.json({ error: 'No pudimos recibir el documento. Intenta de nuevo.' }, { status: 500 })
  }
}
