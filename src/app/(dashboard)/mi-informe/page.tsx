import React from 'react'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { FileText } from 'lucide-react'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { armarInformeMensual, type MembresiaParaInforme } from '@/lib/informeMensualMembresia'
import { InformeMensualVista } from '@/components/panel/InformeMensualVista'
import { AvisoMiembros } from '@/components/panel/AvisoMiembros'

export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * MI INFORME DEL MES — el entregable mensual de la membresía.
 * Se abre también con la membresía ya vencida: así el miembro ve el cierre de su
 * último mes (el correo de cierre trae este enlace).
 * El equipo ve el de un miembro con ?correo=<correo>.
 */
export default async function MiInformePage({
  searchParams,
}: {
  searchParams?: Promise<{ correo?: string }>
}) {
  const params = searchParams ? await searchParams : undefined
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const esEquipo = await esEquipoServing()

  const correoPedido = esEquipo && params?.correo ? params.correo.trim().toLowerCase() : ''
  const correo = correoPedido || (user?.email || '').toLowerCase()

  // Llave de servicio: las tablas tienen el candado activado. Se filtra por el correo del propio usuario.
  const servicio = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

  const { data: filas } = correo
    ? await servicio
        .from('membresias_clientes')
        .select('id, nivel, ciclo, estado, fecha_inicio, fecha_proximo_pago')
        .ilike('correo_cliente', correo)
        .not('fecha_inicio', 'is', null)
        .order('fecha_inicio', { ascending: false })
        .limit(1)
    : { data: null }
  const membresia = (filas || [])[0] as (MembresiaParaInforme & { estado: string }) | undefined

  if (!membresia) {
    return (
      <AvisoMiembros
        titulo="Mi informe del mes"
        texto={
          esEquipo
            ? 'Vista de administrador: para ver el informe de un miembro, agrega ?correo=correo@del.miembro a la dirección.'
            : 'Con una membresía activa recibes cada mes un informe de tus proyectos, tus postulaciones y las convocatorias que mejor te encajan.'
        }
      />
    )
  }

  const informe = await armarInformeMensual(servicio, correo, membresia)

  return (
    <div className="min-h-full bg-[#1A4D68] px-4 py-6 lg:px-6">
      <header className="mb-5">
        <h1 className="flex items-center gap-2 text-[19px] font-extrabold tracking-tight text-[#F3E7DC]">
          <FileText className="h-5 w-5 text-[#C9A46B]" />
          Mi informe del mes
        </h1>
        <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-[#F3E7DC]/60">
          {correoPedido
            ? `Vista de administrador: informe de ${correoPedido}.`
            : 'Cómo van tus proyectos, cuántas postulaciones llevas y qué convocatorias te encajan. Al cerrar cada mes te llega también por correo.'}
        </p>
      </header>
      <InformeMensualVista informe={informe} />
    </div>
  )
}
