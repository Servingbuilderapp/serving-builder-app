'use server'

import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { VERSION_CITA, fechaEnDias } from '@/lib/diagnosticoCita'
import { conMarca, esMarca } from '@/lib/avanceVenta'

/** Marca o desmarca «Agendó», «Asistió» o «Compró». Es un registro interno: no envía ni cobra nada. */
export async function marcarAvance(formulario: FormData) {
  if (!(await esEquipoServing())) return
  const id = String(formulario.get('id') || '')
  const marca = formulario.get('marca')
  if (!esMarca(marca)) return

  const { data } = await supabaseAdmin.from('diagnosticos').select('datos_formulario').eq('id', id).maybeSingle()
  const datos = data?.datos_formulario as Record<string, string> | null | undefined
  if (datos?.version !== VERSION_CITA) return

  const { error } = await supabaseAdmin
    .from('diagnosticos')
    .update({ datos_formulario: conMarca(datos, marca, formulario.get('poner') === 'si', fechaEnDias(0)) })
    .eq('id', id)
  if (error) throw new Error(`No se pudo guardar la marca: ${error.message}`)
  revalidatePath('/admin/diagnosticos')
  revalidatePath(`/admin/diagnosticos/${id}`)
}
