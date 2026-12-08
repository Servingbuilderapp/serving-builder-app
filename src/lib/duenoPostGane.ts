import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import type { AcompanamientoPostGane } from '@/lib/ofertaPostGane'

/**
 * Lee un acompañamiento y dice si quien llama es su dueño (el correo del proyecto)
 * o del equipo. Las tablas solo se leen con la llave de servicio.
 */
export async function leerAcompanamientoPropio(id: string): Promise<{
  a: AcompanamientoPostGane | null
  correoUsuario: string | null
  esDueno: boolean
  esEquipo: boolean
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const correoUsuario = user?.email?.toLowerCase().trim() || null
  const { data } = await supabaseAdmin.from('acompanamientos_postgane').select('*').eq('id', id).maybeSingle()
  const a = (data as AcompanamientoPostGane) || null
  if (!a || !user) return { a, correoUsuario, esDueno: false, esEquipo: false }
  const esEquipo = await esEquipoServing()
  let esDueno = !!correoUsuario && (a.correo || '').toLowerCase().trim() === correoUsuario
  if (!esDueno && correoUsuario) {
    const { data: p } = await supabaseAdmin.from('proyectos_clientes_serving').select('correo_cliente').eq('id', a.proyecto_id).maybeSingle()
    esDueno = (p?.correo_cliente || '').toLowerCase().trim() === correoUsuario
  }
  return { a, correoUsuario, esDueno, esEquipo }
}
