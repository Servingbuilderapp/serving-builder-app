import React from 'react'
import { FlaskConical } from 'lucide-react'
import { estadoDelLaboratorio } from '@/lib/candidatosLaboratorio'
import { LaboratorioClient } from '@/components/admin/LaboratorioClient'
import {
  DIAS_LABORATORIO,
  COMISION_LABORATORIO,
  MAXIMO_POR_SECTOR,
  VIABILIDAD_MINIMA_LABORATORIO,
} from '@/lib/laboratorio'

export const dynamic = 'force-dynamic'
export const revalidate = 0
export const maxDuration = 60

/** LABORATORIO — el equipo ve los cupos de la quincena, los participantes y la lista de candidatos. */
export default async function AdminLaboratorioPage() {
  const estado = await estadoDelLaboratorio()

  return (
    <div className="min-h-full bg-[#1A4D68] px-4 py-6 lg:px-6">
      <header className="mb-5">
        <h1 className="flex items-center gap-2 text-[19px] font-extrabold tracking-tight text-[#F3E7DC]">
          <FlaskConical className="h-5 w-5 text-[#C9A46B]" />
          Laboratorio de proyectos gratis
        </h1>
        <p className="mt-1 max-w-3xl text-[13.5px] leading-relaxed text-[#F3E7DC]/60">
          Proyectos que estructuramos sin costo para tener casos reales. {estado.cupos} cupos cada quincena, {DIAS_LABORATORIO} días de
          búsqueda y una sola postulación por participante, con {COMISION_LABORATORIO} % de comisión de éxito si gana. Los candidatos son
          diagnósticos con {VIABILIDAD_MINIMA_LABORATORIO} % o más y al menos una convocatoria abierta que les encaja; máximo {MAXIMO_POR_SECTOR} por sector.
        </p>
      </header>
      <LaboratorioClient estado={estado} />
    </div>
  )
}
