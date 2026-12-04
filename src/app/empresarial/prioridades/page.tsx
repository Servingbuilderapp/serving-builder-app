import React from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PrioridadesClient } from '@/components/empresarial/PrioridadesClient'
import { MAX_TAREAS, nuevoIdTarea, type Tarea } from '@/lib/empresarial/prioridades'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Matriz de Prioridades | Serving',
}

const mensaje = (titulo: string, texto: string) => (
  <main className="min-h-screen bg-gradient-to-b from-ca-tarjeta via-ca-fondo to-ca-suave text-ca-vino flex items-center justify-center px-5">
    <div className="max-w-md text-center">
      <h1 className="text-2xl font-extrabold">{titulo}</h1>
      <p className="mt-3 text-ca-vino/80">{texto}</p>
      <Link href="/empresarial" className="mt-6 inline-block underline">
        Volver a mis proyectos
      </Link>
    </div>
  </main>
)

const s = (x: unknown) => (x === null || x === undefined ? '' : String(x).trim())

/**
 * Matriz de Prioridades: qué hacer primero. Si todavía no hay nada guardado, copia (sin inventar)
 * los “qué haces primero” que la persona escribió en el Tablero de Metas.
 */
export default async function PrioridadesPage({ searchParams }: { searchParams: Promise<{ proyecto?: string }> }) {
  const { proyecto: proyectoId } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=/empresarial')
  if (!proyectoId) return mensaje('Falta el proyecto', 'Entra desde “Mis proyectos”, abre tu proyecto y luego este paso.')

  const { data: proyecto } = await supabase.from('sfpe_proyectos').select('id, nombre').eq('id', proyectoId).maybeSingle()
  if (!proyecto) return mensaje('No encontramos ese proyecto', 'Revisa que hayas entrado con tu cuenta.')

  const { data: it } = await supabase
    .from('sfpe_prioridades_items')
    .select('id, texto, impacto, esfuerzo, urgencia, responsable, fecha_limite, hecha')
    .eq('proyecto_id', proyecto.id)
    .order('orden', { ascending: true })

  let tareas: Tarea[] = (it ?? []).map((x) => ({
    id: x.id as string,
    texto: s(x.texto),
    impacto: String(x.impacto ?? 3),
    esfuerzo: String(x.esfuerzo ?? 3),
    urgencia: String(x.urgencia ?? 3),
    responsable: s(x.responsable),
    fecha: s(x.fecha_limite),
    hecha: Boolean(x.hecha),
  }))
  const yaGuardado = tareas.length > 0
  let precargado = false

  if (!yaGuardado) {
    const { data: pasos } = await supabase
      .from('sfpe_metas_items')
      .select('texto, grupo')
      .eq('proyecto_id', proyecto.id)
      .eq('parte', 'paso')
      .order('grupo', { ascending: true })
      .order('orden', { ascending: true })
    tareas = (pasos ?? [])
      .filter((p) => s(p.texto) !== '')
      .slice(0, MAX_TAREAS)
      .map((p) => ({ id: nuevoIdTarea(), texto: s(p.texto), impacto: '3', esfuerzo: '3', urgencia: '3', responsable: '', fecha: '', hecha: false }))
    precargado = tareas.length > 0
  }

  return <PrioridadesClient proyecto={{ id: proyecto.id as string, nombre: proyecto.nombre as string }} tareasIniciales={tareas} yaGuardado={yaGuardado} precargado={precargado} />
}
