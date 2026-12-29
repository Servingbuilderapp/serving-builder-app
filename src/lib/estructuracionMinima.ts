/**
 * ESTRUCTURACIÓN MÍNIMA VIABLE — US$97 (dictada por el dueño el 28 y 29 dic 2026).
 *
 * Un documento de unas 30 páginas con lo esencial del proyecto, que SE QUEDA CON EL CLIENTE.
 * Es para quien quiere sacarlo adelante por su cuenta. No es la estructuración completa.
 *
 * Usa el mismo cobro y el mismo identificador en la base (`vista_previa`) que «Ver mi proyecto
 * antes de pagar». Quien compró aquello no recibía el documento: por eso los nuevos llevan
 * `producto: PRODUCTO_MINIMA` dentro de firma_digital y todo pregunta primero con `esMinima`.
 */
import { seccionContrato } from '@/lib/textoContrato'
import { DIAS_GUARDADO, DIAS_PARA_ABONAR, PRECIO_VISTA_PREVIA_USD } from '@/lib/vistaPrevia'

export const PRODUCTO_MINIMA = 'minima-2026-12'
export const NOMBRE_MINIMA = 'Estructuración mínima viable'
export const PAGINAS_MINIMA = 30

export function esMinima(firma: unknown): boolean {
  return typeof firma === 'object' && firma !== null && (firma as { producto?: unknown }).producto === PRODUCTO_MINIMA
}

export const INCLUYE_MINIMA = [
  `Un documento de unas ${PAGINAS_MINIMA} páginas con lo esencial de tu proyecto`,
  'El problema, sus causas y a quién le pasa',
  'Los objetivos y tu solución',
  'Las actividades, el presupuesto y el cronograma',
  'Lo descargas en Word o PDF y se queda contigo',
]

export const NO_INCLUYE_MINIMA = [
  'La estructuración completa de tu proyecto',
  'La lista de convocatorias y sus términos de referencia',
  'Los aliados, la postulación y el acompañamiento',
]

export const COMPROMISO_MINIMA = [
  'Envío mi documento en PDF o Word. Sin él no se puede empezar.',
  'Respondo las preguntas que me haga la plataforma, para que el documento quede mejor.',
  `Descargo mi documento antes de que pasen ${DIAS_GUARDADO} días desde que quede listo.`,
  'Sé que es lo esencial de mi proyecto y no la estructuración completa.',
]

export const CONTRATO_MINIMA = `CONTRATO DE ESTRUCTURACIÓN MÍNIMA VIABLE
Y AUTORIZACIÓN PARA EL TRATAMIENTO DE DATOS PERSONALES

${seccionContrato(1)}

2. FINALIDAD DEL TRATAMIENTO
Los datos que usted suministra se usan para elaborar su documento, contactarlo
por correo electrónico o WhatsApp sobre este servicio, y para los fines
administrativos, contables y de facturación. No se venden ni se ceden a
terceros con fines distintos.

${seccionContrato(3)}

4. DERECHOS DEL TITULAR (Ley 1581 de 2012)
${seccionContrato(5).split('\n').slice(1).join('\n')}

5. QUÉ CONTRATA
Un documento de unas ${PAGINAS_MINIMA} páginas con lo esencial de su proyecto: el problema y sus
causas, la población, los objetivos, la solución, las actividades, el
presupuesto y el cronograma. La extensión puede variar según la información
que usted entregue.

6. QUÉ NO INCLUYE
Este documento NO es la estructuración completa de su proyecto. Tampoco
incluye la lista de convocatorias, los términos de referencia, los aliados, la
adaptación a una convocatoria, la postulación ni el acompañamiento. Todo eso
hace parte de los planes de estructuración, que se contratan aparte.

7. EL DOCUMENTO ES SUYO
Una vez entregado, el documento se queda con usted. Puede usarlo, cambiarlo y
presentarlo por su cuenta donde quiera, sin pedir permiso a SERVING y sin
pagarle comisión de éxito.

8. ENTREGA
SERVING empieza cuando se confirma el pago y usted envía su documento en PDF o
Word. El plazo estimado es de cinco (5) días hábiles desde ese momento. Si
hacen falta datos, se le preguntan en su panel. Cuando el documento está listo
se le avisa por correo y lo descarga desde su panel, en Word o PDF.

9. VALOR Y FORMA DE PAGO
El valor único es de US$${PRECIO_VISTA_PREVIA_USD}. En Colombia se paga su equivalente en pesos con la
TRM del día del pago, más IVA. Desde otro país se paga en dólares, sin IVA. Se
paga una sola vez.

10. SI DESPUÉS CONTRATA UN PLAN
Si contrata la estructuración completa (para 1, 2 o 4 convocatorias, Estratégica,
Élite o VIP) o el plan de un mes que SERVING le ofrezca directamente, dentro de los ${DIAS_PARA_ABONAR} días calendario
siguientes a que su documento quede listo, los US$${PRECIO_VISTA_PREVIA_USD} se descuentan del valor del
plan. Pasado ese plazo, o en otros planes, no se descuentan.

11. CUÁNTO TIEMPO SE GUARDA
SERVING guarda una copia durante ${DIAS_GUARDADO} días desde que el documento queda listo.
Descárguelo antes. Pasado ese tiempo, SERVING borra de sus archivos su
proyecto y lo que usted envió, salvo que exista un acuerdo verbal o escrito
con usted. Lo que ya descargó sigue siendo suyo. Su cuenta no se borra.

12. SIN GARANTÍA DE RESULTADO Y SIN DEVOLUCIÓN
SERVING no garantiza la aprobación de ninguna subvención, convocatoria o
financiamiento: esa decisión depende de cada entidad. Confirmado el pago, el
valor no se devuelve en dinero, sin perjuicio de los derechos que la ley le
reconoce como consumidor.

13. VERACIDAD DE LA INFORMACIÓN
Usted declara que la información suministrada es veraz y de su autoría o
representación legítima. Las cifras del documento parten de lo que usted
entrega: revíselas antes de presentarlo.

Al marcar la casilla de aceptación, usted confirma que ha leído y acepta este
documento en su totalidad, y que dicha aceptación, junto con la fecha, hora e
IP de la sesión, quedará registrada como constancia de firma electrónica.`

/* ------------------------------ el documento ------------------------------ */

/**
 * Pasos (orden_secuencia) que van en el documento, del más al menos importante: problema, causas,
 * población objetivo, objetivo, solución, actividades, presupuesto, cronograma y sus apoyos.
 */
const PASOS_ESENCIALES = [13, 14, 21, 23, 33, 7, 6, 24, 31, 25, 20, 15]
/** Los que nunca pueden faltar, aunque el documento quede más largo. */
const IMPRESCINDIBLES = 9
const MAX_PALABRAS = 14000
const MIN_PALABRAS = 11000

export type PasoEscrito = { orden: number; nombre: string; contenido: string }

const palabras = (texto: string) => texto.split(/\s+/).filter(Boolean).length

/** Escoge secciones ENTERAS (nunca corta una) hasta llegar a unas 30 páginas, y las deja en orden. */
export function escogerPasos(todos: PasoEscrito[]): PasoEscrito[] {
  const escritos = todos.filter((p) => p.contenido.trim())
  const elegidos: PasoEscrito[] = []
  let total = 0
  const agregar = (p: PasoEscrito) => {
    elegidos.push(p)
    total += palabras(p.contenido)
  }
  PASOS_ESENCIALES.forEach((orden, i) => {
    const paso = escritos.find((p) => p.orden === orden)
    if (paso && (i < IMPRESCINDIBLES || total + palabras(paso.contenido) <= MAX_PALABRAS)) agregar(paso)
  })
  for (const paso of [...escritos].sort((a, b) => a.orden - b.orden)) {
    if (total >= MIN_PALABRAS) break
    if (!elegidos.includes(paso) && total + palabras(paso.contenido) <= MAX_PALABRAS) agregar(paso)
  }
  return elegidos.sort((a, b) => a.orden - b.orden)
}

/** Baja los títulos internos para que cuelguen del título de su sección. */
const bajarTitulos = (texto: string) => texto.replace(/^(#{1,4})\s+/gm, (_, n: string) => `${'#'.repeat(Math.min(4, n.length + 2))} `)

export function armarDocumentoMinima(todos: PasoEscrito[]): string {
  const pasos = escogerPasos(todos)
  if (pasos.length === 0) return ''
  return [
    'Este documento reúne lo esencial de tu proyecto. Es tuyo: puedes usarlo, cambiarlo y presentarlo por tu cuenta. No es la estructuración completa.',
    '## Contenido',
    pasos.map((p, i) => `${i + 1}. ${p.nombre}`).join('\n'),
    ...pasos.map((p, i) => `## ${i + 1}. ${p.nombre}\n\n${bajarTitulos(p.contenido.trim())}`),
    '## Qué sigue',
    [
      '1. Revisa las cifras y los nombres. Cambia lo que haga falta.',
      '2. Completa lo que todavía sea una estimación, sobre todo en el presupuesto.',
      '3. Busca una convocatoria y lee sus términos de referencia antes de postular.',
      '4. Ajusta el documento a lo que pide esa convocatoria.',
    ].join('\n'),
  ].join('\n\n')
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function documentoMinima(db: any, proyectoId: string): Promise<string> {
  const [{ data: pasos }, { data: contenidos }] = await Promise.all([
    db.from('pasos_estructuracion').select('id, orden_secuencia, nombre_paso'),
    db.from('contenido_pasos_proyecto').select('id_paso, contenido').eq('id_proyecto', proyectoId),
  ])
  const porPaso = new Map(((contenidos || []) as { id_paso: number; contenido: string | null }[]).map((c) => [Number(c.id_paso), c.contenido || '']))
  return armarDocumentoMinima(
    ((pasos || []) as { id: number; orden_secuencia: number; nombre_paso: string }[]).map((p) => ({
      orden: Number(p.orden_secuencia),
      nombre: String(p.nombre_paso),
      contenido: porPaso.get(Number(p.id)) || '',
    })),
  )
}
