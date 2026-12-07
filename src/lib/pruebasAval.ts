import { createClient as createAdminClient } from '@supabase/supabase-js'
import { CARPETA_PRUEBAS } from '@/lib/pruebasAvalRuta'

/**
 * Pruebas de los planes avalados (Emprendedor y Reconstruir).
 * Viven en la carpeta `<id del proyecto>/pruebas/` del almacenamiento
 * `documentos-proyectos`. Son datos sensibles: se borran apenas se decide.
 */
const BUCKET = 'documentos-proyectos'

function admin() {
  return createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

/** Borra todas las pruebas de un proyecto. Devuelve cuántos archivos borró. */
export async function borrarPruebasAval(proyectoId: string): Promise<number> {
  const supabase = admin()
  const carpeta = `${proyectoId}/${CARPETA_PRUEBAS}`
  const { data: archivos, error } = await supabase.storage.from(BUCKET).list(carpeta)
  if (error) throw error
  const rutas = (archivos || []).filter((a) => a.name).map((a) => `${carpeta}/${a.name}`)
  if (rutas.length === 0) return 0
  const { error: errorBorrar } = await supabase.storage.from(BUCKET).remove(rutas)
  if (errorBorrar) throw errorBorrar
  return rutas.length
}

/** Enlaces temporales (10 minutos) para que el equipo vea las pruebas antes de decidir. */
export async function enlacesPruebasAval(proyectoId: string): Promise<{ nombre: string; url: string }[]> {
  const supabase = admin()
  const carpeta = `${proyectoId}/${CARPETA_PRUEBAS}`
  const { data: archivos, error } = await supabase.storage.from(BUCKET).list(carpeta)
  if (error) throw error
  const salida: { nombre: string; url: string }[] = []
  for (const a of archivos || []) {
    if (!a.name) continue
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(`${carpeta}/${a.name}`, 600)
    if (data?.signedUrl) salida.push({ nombre: a.name.replace(/^\d+-/, ''), url: data.signedUrl })
  }
  return salida
}
