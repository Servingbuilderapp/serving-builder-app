import { NextResponse, after } from 'next/server'
import { randomBytes } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { buscarAliado } from '@/lib/aliados'
import { avisarDiagnosticoNuevo } from '@/lib/avisoDiagnostico'
import {
  COLOMBIA,
  DIAS_SEGUIMIENTO,
  RESPUESTAS_VACIAS,
  SIN_RESPONDER,
  VERSION_CITA,
  faltantes,
  fechaEnDias,
  minimoInversion,
  preguntaFondo,
  siguientePaso,
  tieneCita,
  type CampoCita,
  type RespuestasCita,
} from '@/lib/diagnosticoCita'

const MAXIMO_LETRAS = 3000

/** Guarda el diagnóstico con cita. No usa la IA: el proyecto se estructura en vivo, en la cita. */
export async function POST(req: Request) {
  try {
    const cuerpo = (await req.json()) as Record<string, unknown>
    const r: RespuestasCita = { ...RESPUESTAS_VACIAS }
    for (const campo of Object.keys(RESPUESTAS_VACIAS) as CampoCita[]) {
      if (typeof cuerpo[campo] === 'string') r[campo] = (cuerpo[campo] as string).trim().slice(0, MAXIMO_LETRAS)
    }
    // Quien tenía la página abierta antes de que existieran estas preguntas no pierde su diagnóstico.
    if (cuerpo.decision === undefined) r.decision = SIN_RESPONDER
    const conPais = cuerpo.pais !== undefined
    if (!conPais) r.pais = SIN_RESPONDER
    if (cuerpo.perfilFondo === undefined) r.perfilFondo = r.registroNegocio = SIN_RESPONDER
    // Si cambió de país o de perfil a mitad de camino, esas dos respuestas ya no aplican.
    if (!preguntaFondo(r)) r.perfilFondo = r.registroNegocio = ''
    if ([1, 2, 3, 4].some((paso) => faltantes(paso, r).length > 0)) {
      return NextResponse.json({ error: 'Faltan respuestas por completar.' }, { status: 400 })
    }

    if (r.pais === COLOMBIA && !/colombia/i.test(r.ciudadPais)) r.ciudadPais = `${r.ciudadPais}, Colombia`
    const paso = siguientePaso(r)
    const dias = DIAS_SEGUIMIENTO[paso]
    const seguimiento = dias ? fechaEnDias(dias) : ''

    const aliado = await buscarAliado(cuerpo.aliado)
    const codigo = randomBytes(18).toString('base64url')
    const { error } = await supabaseAdmin.from('diagnosticos').insert({
      nombre: r.nombre,
      empresa: r.organizacion,
      email: r.email.toLowerCase(),
      whatsapp: r.whatsapp,
      tipo_proyecto: r.nombreProyecto,
      monto_objetivo: `${r.presupuesto} ${r.moneda}`,
      descripcion: r.descripcionGeneral,
      // Estas columnas las llenaba la IA. Van con un valor neutro por si la tabla las exige.
      estado_legal: '',
      tipo_financiamiento: 'no_definido',
      score_preparacion_convocatorias: 0,
      plan_recomendado: 'esencial',
      codigo_acceso: codigo,
      datos_formulario: {
        ...r,
        version: VERSION_CITA,
        siguientePaso: paso,
        ...(conPais ? { minimo: minimoInversion(r.pais) } : {}),
        ...(seguimiento ? { seguimiento } : {}),
        ...(aliado ? { aliado: aliado.nombre } : {}),
      },
    })
    if (error) throw error

    // Aviso interno al equipo. Va después de responder: si falla, el diagnóstico ya quedó guardado.
    after(() => avisarDiagnosticoNuevo(r, paso, seguimiento).catch((e) => console.error('Aviso del diagnóstico:', e)))

    return NextResponse.json({ codigo, paso, agenda: tieneCita(paso) })
  } catch (error) {
    console.error('Error en /api/diagnostico-cita:', error)
    return NextResponse.json({ error: 'No pudimos guardar tu diagnóstico. Intenta de nuevo.' }, { status: 500 })
  }
}
