import { NextResponse } from 'next/server'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { crearCortesia } from '@/lib/crearCortesia'
import { estadoDelLaboratorio } from '@/lib/candidatosLaboratorio'
import {
  CANAL_LABORATORIO,
  COMISION_LABORATORIO,
  DIAS_LABORATORIO,
  ORIGEN_LABORATORIO,
  LABORATORIO_ACTIVO,
} from '@/lib/laboratorio'

// Revisar a los candidatos compara cada diagnóstico con toda la biblioteca.
export const maxDuration = 60

/**
 * El equipo invita a un candidato al laboratorio. Antes de crear la invitación se
 * vuelve a revisar que haya cupo en la quincena, que la persona siga siendo
 * candidata y que su sector no tenga ya 2 participantes.
 */
export async function POST(req: Request) {
  try {
    if (!(await esEquipoServing())) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    if (!LABORATORIO_ACTIVO) {
      return NextResponse.json(
        { error: 'El laboratorio de proyectos gratis se cerró: ya no hay cupos gratis. Ver el proyecto antes de pagar cuesta US$97.' },
        { status: 410 },
      )
    }
    const { diagnosticoId } = await req.json()
    const id = String(diagnosticoId || '')
    if (!id) return NextResponse.json({ error: 'Falta el diagnóstico.' }, { status: 400 })

    const estado = await estadoDelLaboratorio()
    if (estado.usadosQuincena >= estado.cupos) {
      return NextResponse.json(
        { error: `Ya se usaron los ${estado.cupos} cupos de esta quincena (${estado.quincena}). Los siguientes se abren la próxima quincena.` },
        { status: 409 },
      )
    }
    const candidato = estado.candidatos.find((c) => c.diagnosticoId === id)
    if (!candidato) {
      return NextResponse.json({ error: 'Esta persona ya no cumple las condiciones o ya tiene una invitación.' }, { status: 409 })
    }
    if (candidato.sectorLleno) {
      return NextResponse.json({ error: `Ya hay 2 participantes del sector «${candidato.sector}».` }, { status: 409 })
    }

    const { password, proyectoId } = await crearCortesia({
      nombre: candidato.nombre.slice(0, 120),
      correo: candidato.correo,
      whatsapp: (candidato.whatsapp || '').slice(0, 40),
      iniciativa: candidato.proyecto.slice(0, 200),
      origen: ORIGEN_LABORATORIO,
      nota: `Sector: ${candidato.sector} | Viabilidad: ${candidato.viabilidad} % | Diagnóstico: ${candidato.diagnosticoId}`,
      dias: DIAS_LABORATORIO,
      comision: COMISION_LABORATORIO,
      iniciarYa: false,
      canal: CANAL_LABORATORIO,
    })
    return NextResponse.json({ success: true, password, proyectoId, correo: candidato.correo, nombre: candidato.nombre })
  } catch (e) {
    console.error('Error invitando al laboratorio:', e)
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo completar.' }, { status: 500 })
  }
}
