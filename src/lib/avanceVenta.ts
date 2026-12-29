import { VERSION_CITA, pasoGuardado, tieneCita } from '@/lib/diagnosticoCita'

/**
 * AVANCE DE CADA PERSONA Y RESUMEN SEMANAL (láminas del dueño, 29 dic 2026).
 *
 * Cada marca guarda su fecha (AAAA-MM-DD, hora de Colombia) dentro de datos_formulario. El resumen
 * compara los últimos 7 días con los 7 anteriores: así siempre son dos semanas completas.
 */
export const MARCAS = [
  { clave: 'agendo', nombre: 'Agendó' },
  { clave: 'asistio', nombre: 'Asistió' },
  { clave: 'compro', nombre: 'Compró' },
] as const

export type Marca = (typeof MARCAS)[number]['clave']
export const esMarca = (v: unknown): v is Marca => MARCAS.some((m) => m.clave === v)

type Datos = Record<string, string>

/** Pone o quita una marca. Quien asistió también había agendado; si no agendó, tampoco asistió. */
export function conMarca(datos: Datos, marca: Marca, poner: boolean, hoy: string): Datos {
  const d = { ...datos }
  if (poner) {
    d[marca] ||= hoy
    if (marca === 'asistio') d.agendo ||= hoy
  } else {
    delete d[marca]
    if (marca === 'agendo') delete d.asistio
  }
  return d
}

type Fila = { created_at?: string | null; nombre?: string | null; datos_formulario?: Datos | null }
type Semana = {
  terminados: number
  califican: number
  agendaron: number
  asistieron: number
  seguimientos: number
  compraron: number
  asistentesQueCompraron: number
}

const diaColombia = (fecha: string) => new Date(fecha).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

const masDias = (dia: string, n: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

export function resumenSemanal(filas: Fila[], hoy: string): { actual: Semana; anterior: Semana } {
  // Los diagnósticos de prueba del equipo se llaman «PRUEBA…» y no cuentan.
  const personas = filas.flatMap((f) =>
    f.datos_formulario?.version === VERSION_CITA && !/^prueba\b/i.test((f.nombre || '').trim())
      ? [{ datos: f.datos_formulario, dia: f.created_at ? diaColombia(f.created_at) : '' }]
      : [],
  )

  const semana = (hasta: string): Semana => {
    const desde = masDias(hasta, -6)
    const dentro = (dia?: string) => !!dia && dia >= desde && dia <= hasta
    const cuantos = (si: (p: (typeof personas)[number]) => boolean) => personas.filter(si).length
    return {
      terminados: cuantos((p) => dentro(p.dia)),
      califican: cuantos((p) => dentro(p.dia) && tieneCita(pasoGuardado(p.datos))),
      agendaron: cuantos((p) => dentro(p.datos.agendo)),
      asistieron: cuantos((p) => dentro(p.datos.asistio)),
      seguimientos: cuantos((p) => dentro(p.datos.seguimientoHecho)),
      compraron: cuantos((p) => dentro(p.datos.compro)),
      asistentesQueCompraron: cuantos((p) => dentro(p.datos.asistio) && !!p.datos.compro),
    }
  }

  return { actual: semana(hoy), anterior: semana(masDias(hoy, -7)) }
}
