/**
 * Matriz de Prioridades (Camino A) — qué hacer primero. Sin IA y sin datos inventados.
 * La persona escribe sus tareas y las califica de 1 a 5 en tres cosas: cuánto ayuda (impacto),
 * cuánto cuesta hacerla (esfuerzo) y qué tan urgente es. El sistema solo ordena y agrupa.
 *
 *   puntaje = impacto × 3 + urgencia × 2 − esfuerzo      (entre 4 y 29; más alto = antes)
 *   impacto y esfuerzo "altos" = 4 o 5
 *
 * Grupos: Hazlo primero (impacto alto, esfuerzo no alto) · Planéalo (impacto alto, esfuerzo alto)
 *         Hazlo si hay tiempo (impacto no alto, esfuerzo no alto) · Déjalo para después (impacto no alto, esfuerzo alto).
 * Una tarea con urgencia 5 que no sea de "Déjalo para después" se avisa aparte.
 */

export type Grupo = 'primero' | 'planear' | 'si_hay_tiempo' | 'despues'

export const GRUPOS: { clave: Grupo; titulo: string; ayuda: string }[] = [
  { clave: 'primero', titulo: 'Hazlo primero', ayuda: 'Ayuda mucho y cuesta poco. Empieza por aquí.' },
  { clave: 'planear', titulo: 'Planéalo', ayuda: 'Ayuda mucho pero cuesta mucho. Pártelo en pasos y ponle fecha.' },
  { clave: 'si_hay_tiempo', titulo: 'Hazlo si hay tiempo', ayuda: 'Ayuda poco y cuesta poco. Hazlo cuando termines lo importante.' },
  { clave: 'despues', titulo: 'Déjalo para después', ayuda: 'Ayuda poco y cuesta mucho. Pregúntate si de verdad lo necesitas.' },
]

export const MAX_TAREAS = 15

export interface Tarea {
  id: string
  texto: string
  impacto: string
  esfuerzo: string
  urgencia: string
  responsable: string
  fecha: string
  hecha: boolean
}

let contador = 0
export const nuevoIdTarea = () => `nuevo-${Date.now().toString(36)}-p${contador++}`

export const tareaVacia = (texto = ''): Tarea => ({ id: nuevoIdTarea(), texto, impacto: '3', esfuerzo: '3', urgencia: '3', responsable: '', fecha: '', hecha: false })

const t = (s: string) => s.replace(/\s+/g, ' ').trim()
const n15 = (s: string) => {
  const n = Number(s)
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 3
}
export const tareasLlenas = (ts: Tarea[]) => ts.filter((x) => t(x.texto).length > 0)

export interface TareaCalculada {
  id: string
  texto: string
  impacto: number
  esfuerzo: number
  urgencia: number
  puntaje: number
  grupo: Grupo
  hecha: boolean
  numero: number
}

export const grupoDe = (impacto: number, esfuerzo: number): Grupo => {
  const impAlto = impacto >= 4
  const esfAlto = esfuerzo >= 4
  if (impAlto) return esfAlto ? 'planear' : 'primero'
  return esfAlto ? 'despues' : 'si_hay_tiempo'
}

/** Ordena de mayor a menor puntaje; si empatan, queda primero la de menor esfuerzo y luego el orden en que se escribió. */
export function calcularPrioridades(ts: Tarea[]): TareaCalculada[] {
  const llenas = tareasLlenas(ts).map((x, k) => {
    const impacto = n15(x.impacto)
    const esfuerzo = n15(x.esfuerzo)
    const urgencia = n15(x.urgencia)
    return { id: x.id, texto: t(x.texto), impacto, esfuerzo, urgencia, puntaje: impacto * 3 + urgencia * 2 - esfuerzo, grupo: grupoDe(impacto, esfuerzo), hecha: x.hecha, numero: k + 1 }
  })
  return [...llenas].sort((a, b) => b.puntaje - a.puntaje || a.esfuerzo - b.esfuerzo || a.numero - b.numero)
}

export type NivelAlerta = 'Informativa' | 'Preventiva' | 'Importante'
export interface Alerta {
  nivel: NivelAlerta
  texto: string
}

export function alertasPrioridades(ts: Tarea[], calc: TareaCalculada[]): Alerta[] {
  const a: Alerta[] = []
  const pendientes = calc.filter((x) => !x.hecha)
  if (pendientes.length > 0 && pendientes.every((x) => x.impacto === pendientes[0].impacto && x.esfuerzo === pendientes[0].esfuerzo && x.urgencia === pendientes[0].urgencia) && pendientes.length > 1)
    a.push({ nivel: 'Preventiva', texto: 'Todas tus tareas tienen la misma calificación, así que no hay una más importante que otra. Califícalas con calma: no todo puede ser igual de importante.' })
  const urgentesDespues = pendientes.filter((x) => x.urgencia === 5 && x.grupo === 'despues')
  if (urgentesDespues.length > 0)
    a.push({ nivel: 'Informativa', texto: `${urgentesDespues.length === 1 ? 'Una tarea es urgente pero ayuda poco y cuesta mucho' : `${urgentesDespues.length} tareas son urgentes pero ayudan poco y cuestan mucho`}. Revisa si de verdad hay que hacerlas ya o si se puede pedir más plazo.`, })
  const primero = pendientes.filter((x) => x.grupo === 'primero')
  if (pendientes.length >= 3 && primero.length > Math.ceil(pendientes.length * 0.7))
    a.push({ nivel: 'Informativa', texto: 'Casi todo quedó en “Hazlo primero”. Eso suele pasar cuando se califica alto por costumbre. Compara las tareas entre sí y baja las que no ayudan tanto.' })
  const sinResp = ts.filter((x) => t(x.texto) && !x.hecha && !t(x.responsable))
  if (sinResp.length > 0)
    a.push({ nivel: 'Preventiva', texto: `${sinResp.length === 1 ? 'Una tarea no tiene' : `${sinResp.length} tareas no tienen`} responsable. Una tarea sin nombre al lado casi nunca se hace.` })
  if (pendientes.length > 8)
    a.push({ nivel: 'Informativa', texto: 'Tienes más de 8 tareas pendientes. Escoge máximo 3 para esta semana y deja el resto para después.' })
  return a
}

export interface Revision {
  clave: string
  texto: string
  cumple: boolean
  obligatorio: boolean
  ayuda: string
}

export function revisarPrioridades(ts: Tarea[], calc: TareaCalculada[], alertas: Alerta[]): Revision[] {
  const llenas = tareasLlenas(ts)
  const dif = new Set(calc.map((x) => `${x.impacto}-${x.esfuerzo}-${x.urgencia}`)).size
  return [
    { clave: 'tareas', texto: 'Tiene al menos 3 tareas.', cumple: llenas.length >= 3, obligatorio: true, ayuda: 'Escribe lo que tienes que hacer para sacar adelante tu proyecto.' },
    { clave: 'distintas', texto: 'Las tareas no tienen todas la misma calificación.', cumple: llenas.length > 1 && dif > 1, obligatorio: true, ayuda: 'Si todo vale igual, no se puede ordenar.' },
    { clave: 'primero', texto: 'Hay al menos una tarea para hacer primero.', cumple: calc.some((x) => !x.hecha && x.grupo === 'primero'), obligatorio: false, ayuda: 'Busca algo que ayude mucho y cueste poco.' },
    { clave: 'responsable', texto: 'Cada tarea pendiente tiene responsable.', cumple: llenas.filter((x) => !x.hecha).every((x) => t(x.responsable)) && llenas.length > 0, obligatorio: false, ayuda: 'Quién la hace.' },
    { clave: 'fechas', texto: 'Las tareas de “Hazlo primero” tienen fecha.', cumple: calc.filter((x) => !x.hecha && x.grupo === 'primero').every((x) => ts.find((y) => y.id === x.id)?.fecha), obligatorio: false, ayuda: 'Sin fecha, queda para “algún día”.' },
    { clave: 'alertas', texto: 'No hay avisos importantes por revisar.', cumple: alertas.every((x) => x.nivel !== 'Importante'), obligatorio: false, ayuda: 'Revisa los avisos.' },
  ]
}

/** Texto fijo para el Documento final: qué es este tema y por qué importa. */
export const INTRO_PRIORIDADES = {
  que: 'La matriz de prioridades ordena las tareas del proyecto según cuánto ayudan, cuánto esfuerzo cuestan y qué tan urgentes son, y las agrupa en lo que conviene hacer primero, planear, hacer si hay tiempo o dejar para después.',
  porque:
    'Con poco tiempo y poca plata no se puede hacer todo a la vez. Decidir el orden con criterios claros evita gastar energía en lo que ayuda poco y asegura que lo más valioso se haga primero.',
}
