import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { COMISION_CORTESIA_POR_DEFECTO, DIAS_CORTESIA_POR_DEFECTO } from '@/lib/cortesias'
import { crearCortesia, claveTemporal } from '@/lib/crearCortesia'
import { esLaboratorio } from '@/lib/laboratorio'

/**
 * Cortesías: el equipo invita a una persona a la que Serving le estructura el
 * proyecto sin cobrar la estructuración (solo comisión de éxito si gana).
 *
 * Acciones (POST, solo equipo Serving):
 *   crear   → crea la cuenta (si no existe), el proyecto y la cortesía
 *   iniciar → arranca el conteo de días hoy
 *   extender→ suma días al plazo
 *   estado  → cambia el estado (invitada | activa | ganada | cerrada)
 */

function numero(v: unknown, por_defecto: number, min: number, max: number) {
  const n = Number(v)
  if (!Number.isFinite(n)) return por_defecto
  return Math.min(max, Math.max(min, Math.round(n)))
}

export async function POST(req: Request) {
  try {
    if (!(await esEquipoServing())) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    const cuerpo = await req.json()
    const accion = String(cuerpo?.accion || '')

    if (accion === 'crear') {
      const nombre = String(cuerpo.nombre || '').trim().slice(0, 120)
      const correo = String(cuerpo.correo || '').trim().toLowerCase()
      const whatsapp = String(cuerpo.whatsapp || '').trim().slice(0, 40)
      const iniciativa = String(cuerpo.iniciativa || '').trim().slice(0, 200)
      const origen = String(cuerpo.origen || '').trim().slice(0, 80)
      const nota = String(cuerpo.nota || '').trim().slice(0, 500)
      const dias = numero(cuerpo.dias, DIAS_CORTESIA_POR_DEFECTO, 1, 366)
      const comision = numero(cuerpo.comisionPct, COMISION_CORTESIA_POR_DEFECTO, 1, 50)
      const iniciarYa = cuerpo.iniciarYa === true

      if (!nombre || !/^\S+@\S+\.\S+$/.test(correo)) {
        return NextResponse.json({ error: 'Escribe el nombre y un correo válido.' }, { status: 400 })
      }

      // Las cortesías del laboratorio se crean desde «Laboratorio», que revisa sus cupos y reglas.
      if (esLaboratorio(origen)) {
        return NextResponse.json({ error: 'Las invitaciones del laboratorio se hacen desde la pantalla «Laboratorio».' }, { status: 400 })
      }

      try {
        const { password, proyectoId } = await crearCortesia({ nombre, correo, whatsapp, iniciativa, origen, nota, dias, comision, iniciarYa })
        return NextResponse.json({ success: true, password, proyectoId })
      } catch (err) {
        return NextResponse.json({ error: err instanceof Error ? err.message : 'No se pudo crear.' }, { status: 500 })
      }
    }

    const id = String(cuerpo?.id || '')
    if (!id) return NextResponse.json({ error: 'Falta la cortesía.' }, { status: 400 })

    // Genera una clave temporal nueva para quien todavía no ha aceptado su
    // cortesía (por si el equipo perdió el mensaje de la invitación). Si la
    // persona ya aceptó, no se toca su clave.
    if (accion === 'nueva_clave') {
      const { data: c } = await supabaseAdmin
        .from('cortesias')
        .select('correo, nombre, acepto_en')
        .eq('id', id)
        .maybeSingle<{ correo: string; nombre: string | null; acepto_en: string | null }>()
      if (!c) return NextResponse.json({ error: 'No encontramos esa cortesía.' }, { status: 404 })
      if (c.acepto_en) {
        return NextResponse.json({ error: 'Esta persona ya aceptó su cortesía; si olvidó la clave, usa “Olvidé mi contraseña”.' }, { status: 409 })
      }
      const { data: lista } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 })
      const usuario = lista?.users?.find((u) => (u.email || '').toLowerCase() === c.correo.toLowerCase())
      if (!usuario) return NextResponse.json({ error: 'No encontramos la cuenta de esta persona.' }, { status: 404 })
      const nueva = claveTemporal()
      const { error: errClave } = await supabaseAdmin.auth.admin.updateUserById(usuario.id, { password: nueva })
      if (errClave) return NextResponse.json({ error: 'No se pudo cambiar la clave: ' + errClave.message }, { status: 500 })
      return NextResponse.json({ success: true, password: nueva, correo: c.correo, nombre: c.nombre || '' })
    }

    const { data: cort } = await supabaseAdmin
      .from('cortesias')
      .select('id, dias, vence_en, origen')
      .eq('id', id)
      .maybeSingle<{ id: string; dias: number; vence_en: string | null; origen: string | null }>()
    if (!cort) return NextResponse.json({ error: 'No encontramos esa cortesía.' }, { status: 404 })

    if (accion === 'iniciar') {
      const ahora = new Date()
      const { error } = await supabaseAdmin
        .from('cortesias')
        .update({ inicia_en: ahora.toISOString(), vence_en: new Date(ahora.getTime() + cort.dias * 86400000).toISOString(), estado: 'activa' })
        .eq('id', id)
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    if (accion === 'extender') {
      // Regla del laboratorio: 15 días, no más.
      if (esLaboratorio(cort.origen)) {
        return NextResponse.json({ error: 'Las cortesías del laboratorio duran 15 días y no se extienden.' }, { status: 400 })
      }
      const mas = numero(cuerpo.dias, 7, 1, 60)
      const base = cort.vence_en && new Date(cort.vence_en).getTime() > Date.now() ? new Date(cort.vence_en) : new Date()
      const { error } = await supabaseAdmin
        .from('cortesias')
        .update({ vence_en: new Date(base.getTime() + mas * 86400000).toISOString() })
        .eq('id', id)
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    if (accion === 'estado') {
      const estado = String(cuerpo.estado || '')
      if (!['invitada', 'activa', 'ganada', 'cerrada'].includes(estado)) {
        return NextResponse.json({ error: 'Estado no válido.' }, { status: 400 })
      }
      const { error } = await supabaseAdmin.from('cortesias').update({ estado }).eq('id', id)
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 })
  } catch (e) {
    console.error('Error en cortesías:', e)
    return NextResponse.json({ error: 'No se pudo completar. Intenta de nuevo.' }, { status: 500 })
  }
}
