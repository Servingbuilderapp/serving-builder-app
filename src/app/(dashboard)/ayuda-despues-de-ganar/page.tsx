import React from 'react'
import { HeartHandshake } from 'lucide-react'
import { resolverProyectoVisto } from '@/lib/proyectoVisto'
import { BannerProyectoVisto } from '@/components/panel/BannerProyectoVisto'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { AcompanamientoPostGane, PagoPostGane } from '@/lib/ofertaPostGane'
import { AyudaPostGaneCliente } from '@/components/panel/AyudaPostGaneCliente'

export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * AYUDA DESPUÉS DE GANAR — el cliente ve su oferta, la acepta y paga mes a mes.
 * El equipo la ve con ?proyecto=<id>, en solo lectura.
 */
export default async function AyudaDespuesDeGanarPage({
  searchParams,
}: {
  searchParams?: Promise<{ proyecto?: string }>
}) {
  const params = searchParams ? await searchParams : undefined
  const vista = await resolverProyectoVisto(params?.proyecto)

  let ofertas: AcompanamientoPostGane[] = []
  let pagos: PagoPostGane[] = []
  if (vista.proyectoId) {
    const { data } = await supabaseAdmin
      .from('acompanamientos_postgane')
      .select('*')
      .eq('proyecto_id', vista.proyectoId)
      .neq('estado', 'no_aplica')
      .order('ofrecida_en', { ascending: false })
    ofertas = (data || []) as AcompanamientoPostGane[]
    if (ofertas.length) {
      const { data: p } = await supabaseAdmin
        .from('pagos_postgane')
        .select('*')
        .in('acompanamiento_id', ofertas.map((o) => o.id))
        .order('mes', { ascending: true })
      pagos = (p || []) as PagoPostGane[]
    }
  }

  return (
    <>
      <BannerProyectoVisto vista={vista} />
      <div className="min-h-full bg-[#1A4D68] px-4 py-6 lg:px-6">
        <header className="mb-5">
          <h1 className="flex items-center gap-2 text-[19px] font-extrabold tracking-tight text-[#F3E7DC]">
            <HeartHandshake className="h-5 w-5 text-[#C9A46B]" />
            Ayuda después de ganar
          </h1>
          <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-[#F3E7DC]/60">
            Cuando tu proyecto gana USD 200.000 o más, te acompañamos 12 meses en la ejecución. Es un servicio aparte de la comisión de éxito.
          </p>
        </header>
        <AyudaPostGaneCliente ofertas={ofertas} pagos={pagos} soloLectura={vista.vistaEquipo} />
      </div>
    </>
  )
}
