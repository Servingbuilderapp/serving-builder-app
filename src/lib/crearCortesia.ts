import { supabaseAdmin } from '@/lib/supabase/admin'
import { ESTADO_PROYECTO_CORTESIA_PENDIENTE } from '@/lib/cortesias'

/**
 * Crea una cortesía completa: la cuenta (si no existe), el proyecto y la fila de
 * la cortesía. La usan «Cortesías» y «Laboratorio» del equipo, para que las dos
 * creen exactamente lo mismo.
 */

function clave() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let p = ''
  for (let i = 0; i < 10; i++) p += chars.charAt(Math.floor(Math.random() * chars.length))
  return p
}

export function claveTemporal(): string {
  return clave()
}

export type DatosNuevaCortesia = {
  nombre: string
  correo: string
  whatsapp: string
  iniciativa: string
  origen: string
  nota: string
  dias: number
  comision: number
  iniciarYa: boolean
  /** canal_origen del proyecto: 'cortesia' o 'laboratorio'. */
  canal?: string
}

/** Devuelve la clave temporal (null si la cuenta ya existía) y el id del proyecto. Lanza un Error con un mensaje claro si algo falla. */
export async function crearCortesia(d: DatosNuevaCortesia): Promise<{ password: string | null; proyectoId: string }> {
  // Cuenta de acceso: si ya existe (por ejemplo porque hizo el diagnóstico) no se toca.
  let password: string | null = null
  const intento = clave()
  const { error: errAuth } = await supabaseAdmin.auth.admin.createUser({
    email: d.correo,
    password: intento,
    email_confirm: true,
    user_metadata: { first_name: d.nombre.split(' ')[0] },
  })
  if (!errAuth) {
    password = intento
  } else if (!/already|registered|exists/i.test(errAuth.message || '')) {
    throw new Error('No se pudo crear la cuenta: ' + errAuth.message)
  }

  const { data: proyecto, error: errProy } = await supabaseAdmin
    .from('proyectos_clientes_serving')
    .insert({
      nombre_cliente: d.nombre,
      correo_cliente: d.correo,
      telefono_whatsapp: d.whatsapp || 'sin dato',
      nombre_iniciativa: d.iniciativa || 'Proyecto de ' + d.nombre,
      estado_actual: ESTADO_PROYECTO_CORTESIA_PENDIENTE,
      estado_comercial: 'nuevo',
      contrato_firmado: false,
      plan_pago: 'cortesia',
      canal_origen: d.canal || 'cortesia',
      vertical_asignada: 'General',
      pasarela_pago: 'Ninguno',
    })
    .select('id')
    .single()
  if (errProy) throw new Error('No se pudo crear el proyecto: ' + errProy.message)

  const ahora = new Date()
  const vence = new Date(ahora.getTime() + d.dias * 86400000)
  const { error: errCort } = await supabaseAdmin.from('cortesias').insert({
    proyecto_id: String(proyecto.id),
    correo: d.correo,
    nombre: d.nombre,
    whatsapp: d.whatsapp || null,
    iniciativa: d.iniciativa || null,
    origen: d.origen || null,
    comision_pct: d.comision,
    dias: d.dias,
    inicia_en: d.iniciarYa ? ahora.toISOString() : null,
    vence_en: d.iniciarYa ? vence.toISOString() : null,
    estado: 'invitada',
    nota: d.nota || null,
  })
  if (errCort) throw new Error('No se pudo guardar la cortesía: ' + errCort.message)

  return { password, proyectoId: String(proyecto.id) }
}
