import React from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { FileText } from 'lucide-react'
import { resolverProyectoVisto } from '@/lib/proyectoVisto'
import { BannerProyectoVisto } from '@/components/panel/BannerProyectoVisto'
import { AvanceSinProyecto, AvancePendienteDePago } from '@/components/panel/AvanceProyecto'
import { InformeSemanalVista } from '@/components/panel/InformeSemanalVista'
import {
  armarInformeSemanal,
  COLUMNAS_PROYECTO_INFORME,
  ESTADOS_CON_PAGO_CONFIRMADO,
} from '@/lib/informeSemanalEstructuracion'

export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * MI INFORME DE LA SEMANA — para los clientes de estructuración.
 * Cubre los últimos 7 días. Cada lunes le llega también por correo.
 * El equipo lo ve con ?proyecto=<id>, en solo lectura.
 */
export default async function MiInformeSemanalPage({
  searchParams,
}: {
  searchParams?: Promise<{ proyecto?: string }>
}) {
  const params = searchParams ? await searchParams : undefined
  const vista = await resolverProyectoVisto(params?.proyecto)
  const db = vista.db as unknown as SupabaseClient

  const { data: proyecto } = vista.proyectoId
    ? await db.from('proyectos_clientes_serving').select(COLUMNAS_PROYECTO_INFORME).eq('id', vista.proyectoId).maybeSingle()
    : { data: null }

  if (!proyecto) return <AvanceSinProyecto />
  const fila = proyecto as unknown as Parameters<typeof armarInformeSemanal>[1]
  if (!ESTADOS_CON_PAGO_CONFIRMADO.includes(String(fila.estado_actual || '').toLowerCase())) {
    return <AvancePendienteDePago nombreProyecto={String(fila.nombre_iniciativa || 'Tu proyecto')} />
  }

  const informe = await armarInformeSemanal(db, fila)

  return (
    <>
      <BannerProyectoVisto vista={vista} />
      <div className="min-h-full bg-[#1A4D68] px-4 py-6 lg:px-6">
        <header className="mb-5">
          <h1 className="flex items-center gap-2 text-[19px] font-extrabold tracking-tight text-[#F3E7DC]">
            <FileText className="h-5 w-5 text-[#C9A46B]" />
            Mi informe de la semana
          </h1>
          <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-[#F3E7DC]/60">
            Cómo va tu proyecto en los últimos 7 días. Cada lunes te llega también por correo.
          </p>
        </header>
        <InformeSemanalVista informe={informe} proyectoParam={vista.vistaEquipo ? vista.proyectoId || undefined : undefined} />
      </div>
    </>
  )
}
