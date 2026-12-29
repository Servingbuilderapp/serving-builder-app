import { TEXTO_CONTRATO } from '@/lib/textoContrato'
import { TEXTO_COMPROMISO } from '@/lib/compromisoCliente'
import { TITULO_CLAUSULA_VISTA_PREVIA } from '@/lib/clausulaVistaPrevia'
import { desglosarPrecio } from '@/lib/mediosDePago'

/**
 * OFERTA DE LA CITA (dictada por el dueño el 28 dic 2026).
 *
 * Único sitio donde viven los planes que se ofrecen al final de la cita: nombre, valor, alcance y
 * lo que dice su contrato. `esencial` y `completo` conservan su identificador en la base de datos.
 *
 * Los proyectos firmados con esta oferta llevan `oferta: OFERTA_CITA` dentro de firma_digital. Los
 * que firmaron antes siguen con sus condiciones anteriores: por eso todo lo nuevo pregunta primero
 * con `firmoOfertaCita`.
 */
export const OFERTA_CITA = 'cita-2026-12'

export const DIAS_TERMINOS = 3
export const PLAN_VIP = 'vip'

export type PlanServing = {
  nombre: string
  /** Valor sin IVA. */
  montoCop: number
  grupo: 'estructuracion' | 'premium' | 'vip'
  resumen: string
  incluye: string[]
  /** Convocatorias a las que se postula en total. null = ilimitadas durante los meses del plan. */
  convocatorias: number | null
  /** Meses de búsqueda. null = sin duración: se mide por número de convocatorias. */
  meses: number | null
  /** Meses con la cortesía, si no aparecen convocatorias acordes. */
  mesesConCortesia: number | null
}

const COMUN = ['Tu proyecto estructurado', 'Las convocatorias vigentes para tu proyecto', 'Términos de referencia y aliados para tu proyecto']

function porConvocatorias(n: number, montoCop: number): PlanServing {
  const cuantas = `${n} ${n === 1 ? 'convocatoria' : 'convocatorias'}`
  return {
    nombre: `Estructuración para ${cuantas}`,
    montoCop,
    grupo: 'estructuracion',
    resumen: `Tu proyecto se postula a ${cuantas}.`,
    incluye: [...COMUN, `Postulación a ${cuantas}`, 'Acompañamiento hasta postular'],
    convocatorias: n,
    meses: null,
    mesesConCortesia: null,
  }
}

export const PLANES_SERVING: Record<string, PlanServing> = {
  convocatorias_1: porConvocatorias(1, 8_000_000),
  convocatorias_2: porConvocatorias(2, 9_000_000),
  convocatorias_4: porConvocatorias(4, 10_000_000),
  esencial: {
    nombre: 'Estructuración Estratégica',
    montoCop: 12_000_000,
    grupo: 'premium',
    resumen: 'De 2 a 3 meses contigo, con convocatorias ilimitadas.',
    incluye: [...COMUN, 'Postulación a convocatorias ilimitadas', 'Acompañamiento de 2 a 3 meses'],
    convocatorias: null,
    meses: 2,
    mesesConCortesia: 3,
  },
  completo: {
    nombre: 'Estructuración Élite',
    montoCop: 17_000_000,
    grupo: 'premium',
    resumen: 'De 3 a 4 meses contigo, con convocatorias ilimitadas.',
    incluye: [...COMUN, 'Postulación a convocatorias ilimitadas', 'Acompañamiento de 3 a 4 meses'],
    convocatorias: null,
    meses: 3,
    mesesConCortesia: 4,
  },
  [PLAN_VIP]: {
    nombre: 'Estructuración VIP',
    montoCop: 27_000_000,
    grupo: 'vip',
    resumen: 'Seis meses contigo, con convocatorias ilimitadas y la opción de abrir otro proyecto.',
    incluye: [...COMUN, 'Postulación a convocatorias ilimitadas', 'Acompañamiento de 6 meses', 'Puedes abrir otro proyecto'],
    convocatorias: null,
    meses: 6,
    mesesConCortesia: null,
  },
}

export function planServing(slug: string | null | undefined): PlanServing | null {
  return slug && Object.hasOwn(PLANES_SERVING, slug) ? PLANES_SERVING[slug] : null
}

/** La firma puede llegar como objeto o como texto. */
export function leerFirma(firma: unknown): Record<string, unknown> | null {
  let f = firma
  if (typeof f === 'string') {
    try {
      f = JSON.parse(f)
    } catch {
      return null
    }
  }
  return f && typeof f === 'object' ? (f as Record<string, unknown>) : null
}

/** ¿Este proyecto se firmó con la oferta de la cita? */
export const firmoOfertaCita = (firma: unknown): boolean => leerFirma(firma)?.oferta === OFERTA_CITA

/**
 * BONO DE LA CITA (escogido por el dueño el 29 dic 2026): la presentación de su proyecto, solo para
 * quien paga el 100 % el mismo día. El enlace de la cita lleva la fecha (`?cita=AAAA-MM-DD`): al día
 * siguiente abre los planes, pero ya sin el bono.
 */
export const BONO_CITA = 'presentacion-proyecto'
export const LAMINAS_BONO = 10
export const DIAS_BONO = 5
export const TEXTO_BONO = 'La presentación de tu proyecto, lista para mostrar a aliados, inversionistas o jurados'
export const tieneBono = (firma: unknown): boolean => leerFirma(firma)?.bono === BONO_CITA
/** `hoy` es la fecha de Colombia: ver fechaEnDias(0). */
export const bonoVigente = (cita: unknown, hoy: string): boolean => typeof cita === 'string' && cita === hoy

const clausulaBono = (fecha: string) => `Bono por pagar completo el día de su cita (${fecha}). Si paga el 100% ese
mismo día, recibe además, sin costo, una presentación de su proyecto de unas
${LAMINAS_BONO} diapositivas, en PowerPoint y PDF, hecha a partir de su proyecto
estructurado. Es para que usted la muestre a aliados, inversionistas o jurados.
Se entrega en los ${DIAS_BONO} días hábiles siguientes a que su proyecto quede
estructurado. Este bono no se cambia por dinero ni se descuenta del valor del
plan, y no aplica si paga el 50% o si paga otro día.`

/** Lo que recibe según cuánto paga al firmar (solo Colombia; desde otro país se paga completo).
 * Los aliados van solo con el 100 % (corrección del dueño, 28 dic 2026). */
export const FORMAS_DE_PAGO = {
  una_vez: {
    titulo: 'Pago el 100 %',
    recibe: [
      'Tu proyecto estructurado',
      'Las convocatorias vigentes para tu proyecto',
      `Términos de referencia de las convocatorias que elijas, en ${DIAS_TERMINOS} días`,
      'Aliados para tu proyecto',
      'Postulación de tu proyecto',
      'Acompañamiento',
    ],
  },
  dos_cuotas: {
    titulo: 'Pago el 50 %',
    recibe: [
      'Tu proyecto estructurado',
      'Las convocatorias vigentes para tu proyecto',
      `Términos de referencia de las convocatorias que elijas, en ${DIAS_TERMINOS} días`,
      'Tienes un mes para pagar el resto. Con ese pago se liberan los aliados, la postulación y el acompañamiento',
    ],
  },
} as const

/** Los puntos del compromiso que cambian con esta oferta (los demás quedan igual). */
export function compromisoOferta(plan: PlanServing): string[] {
  return [
    'Después de hacer el diagnóstico, entrego mi documento en PDF o Word, o la información de mi proyecto en la cita. Sin ella la estructuración no arranca.',
    plan.convocatorias
      ? `Mi plan incluye postular a ${plan.convocatorias} ${plan.convocatorias === 1 ? 'convocatoria' : 'convocatorias'}. Yo escojo a cuáles entre las que encajan con mi proyecto.`
      : 'El tiempo contratado es para tener más oportunidades de postular, no me obliga a postular. Puedo parar cuando quiera.',
    'Si pago el 50 %, tengo un mes para pagar el resto. Los aliados, la postulación y el acompañamiento se liberan con ese segundo pago.',
    ...(plan.mesesConCortesia
      ? ['Si la plataforma me presentó convocatorias acordes y no quise postular, no tengo derecho al mes adicional. Ese mes solo se da si no se consiguieron convocatorias.']
      : []),
    'Debo responder las notificaciones de la plataforma: aceptar y escoger las convocatorias a las que quiero postular.',
  ]
}

const LETRAS: Record<number, string> = { 1: 'una', 2: 'dos', 3: 'tres', 4: 'cuatro', 6: 'seis' }

function clausula7(plan: PlanServing): string {
  const precio = desglosarPrecio(plan.montoCop)
  const alcance = plan.convocatorias
    ? `El plan incluye la postulación a ${LETRAS[plan.convocatorias]} (${plan.convocatorias}) ${plan.convocatorias === 1 ? 'convocatoria escogida' : 'convocatorias escogidas'} por el cliente
entre las que encajen con su proyecto. Este plan no se mide por meses: termina
cuando se completan esas postulaciones.`
    : `El plan incluye ${plan.meses} meses de búsqueda, encaje y acompañamiento, con
postulaciones ilimitadas a convocatorias que encajen con el proyecto. Los
meses son un derecho del cliente, no una obligación: puede parar cuando quiera.${
        plan.mesesConCortesia
          ? `
Solo si no se consiguieron convocatorias acordes hay un (1) mes adicional, para
un total de ${plan.mesesConCortesia} meses. Si se le presentaron convocatorias acordes y el
cliente no quiso postular, no hay mes adicional.`
          : ''
      }${
        plan.grupo === 'vip'
          ? `
Durante esos ${plan.meses} meses el cliente puede abrir un segundo proyecto dentro del
mismo plan.`
          : ''
      }`

  return `7. CONDICIONES DEL SERVICIO CONTRATADO
Al firmar y proceder con el pago, usted contrata el plan ${plan.nombre},
que incluye la estructuración de su proyecto, las convocatorias vigentes que
encajen con él, los términos de referencia de las que escoja, la búsqueda de aliados, la postulación y el
acompañamiento, sujeto a lo establecido en la Cláusula 9.

${alcance}

Valor del plan: ${precio.baseTexto} COP + IVA (19%), es decir ${precio.totalTexto} COP
en total. Desde otros países se paga completo, en dólares y sin IVA, por el
valor que se muestra en esta página antes de firmar.

En Colombia el cliente escoge cómo pagar. Con cualquiera de las dos formas de
pago recibe la estructuración de su proyecto y las convocatorias vigentes que
encajen con él. Además:
  a) El 100% al firmar. Recibe los términos de referencia de las convocatorias
     que elija en un plazo de tres (3) días, los aliados, la postulación y el
     acompañamiento.
  b) El 50% al firmar. Recibe los términos de referencia de las convocatorias
     que elija en un plazo de tres (3) días. Tiene un (1) mes, contado desde el
     primer pago, para pagar el 50% restante. Con ese segundo pago se liberan
     los aliados, la postulación y el acompañamiento.

Los tres (3) días para entregar los términos de referencia se cuentan desde que
el cliente informa qué convocatorias eligió y su pago está confirmado.

Si no paga el 50% restante dentro de ese mes, conserva su proyecto
estructurado, las convocatorias y los términos de referencia que ya recibió, y Serving no queda
obligado a buscarle aliados ni a postular el proyecto.`
}

function reemplazar(texto: string, busca: string | RegExp, por: string): string {
  const nuevo = texto.replace(busca, () => por)
  // Si alguien cambia el contrato general y una pieza deja de coincidir, es mejor enterarse que firmar otra cosa.
  if (nuevo === texto) throw new Error('El contrato general cambió y ya no encaja con src/lib/ofertaServing.ts')
  return nuevo
}

/** El contrato general con las condiciones del plan escogido. Se le puede aplicar después textoContratoConAliado. */
export function contratoDeOferta(plan: PlanServing, fechaBono?: string): string {
  let t = reemplazar(TEXTO_CONTRATO, /^7\. CONDICIONES DEL SERVICIO CONTRATADO[\s\S]*?(?=\n\n8\. )/m, clausula7(plan) + (fechaBono ? `\n\n${clausulaBono(fechaBono)}` : ''))
  t = reemplazar(
    t,
    /La plataforma prepara 1 postulación por semana[\s\S]*?puede pedir permiso\. /,
    plan.convocatorias
      ? 'El número de postulaciones es el que indica la Cláusula 7. '
      : 'Durante los meses contratados no hay un límite de postulaciones. ',
  )
  t = reemplazar(t, TEXTO_COMPROMISO, compromisoOferta(plan).map((p, i) => `${i + 1}. ${p}`).join('\n'))
  // La vista previa pagada ya no se ofrece: su cláusula sale de estos contratos.
  const inicio = t.indexOf(`15. ${TITULO_CLAUSULA_VISTA_PREVIA.toUpperCase()}`)
  const fin = t.indexOf('Al marcar la casilla de aceptación')
  if (inicio < 0 || fin < inicio) throw new Error('No se encontró la cláusula de vista previa en el contrato general')
  return t.slice(0, inicio) + t.slice(fin)
}

/** Los puntos del resumen en palabras simples que cambian con esta oferta. */
export function resumenOferta(plan: PlanServing): Record<number, string> {
  return {
    1: plan.convocatorias
      ? `Tu proyecto estructurado, las convocatorias vigentes, los términos de referencia, los aliados y la postulación a ${plan.convocatorias} ${plan.convocatorias === 1 ? 'convocatoria' : 'convocatorias'}.`
      : 'Tu proyecto estructurado, las convocatorias vigentes, los términos de referencia, los aliados y la postulación a convocatorias ilimitadas mientras dure tu plan.',
    3: 'En Colombia pagas el 100 %, o el 50 % al firmar y el resto en un mes. Con las dos formas recibes tu proyecto estructurado, las convocatorias vigentes y los términos de referencia. Los aliados, la postulación y el acompañamiento se liberan cuando completas el pago. Desde otros países pagas completo.',
    8: plan.convocatorias
      ? 'Este plan no tiene duración: termina cuando se completan tus postulaciones.'
      : plan.mesesConCortesia
        ? `Tu plan dura ${plan.meses} meses. Hay un mes adicional solo si no encontramos convocatorias acordes.`
        : `Tu plan dura ${plan.meses} meses${plan.grupo === 'vip' ? ' y puedes abrir otro proyecto' : ''}.`,
  }
}
