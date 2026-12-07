import { NextResponse } from 'next/server'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { enlacesPruebasAval } from '@/lib/pruebasAval'

/** El equipo de Serving pide los enlaces de las pruebas de una solicitud avalada. */
export async function GET(req: Request) {
  try {
    if (!(await esEquipoServing())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    }
    const proyectoId = new URL(req.url).searchParams.get('proyectoId')
    if (!proyectoId) return NextResponse.json({ error: 'Falta el proyecto' }, { status: 400 })
    return NextResponse.json({ archivos: await enlacesPruebasAval(proyectoId) })
  } catch (error: unknown) {
    const mensaje = error instanceof Error ? error.message : 'Error al leer las pruebas'
    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}
