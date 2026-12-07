import {
  tiposDelSolicitante,
  nombreTipoPostulante,
  type EstadoElegibilidad,
  type PerfilProyecto,
  type VeredictoElegibilidad,
} from '@/lib/elegibilidad'
import { palabrasDelProyecto, puntuarConvocatoria, type ConvocatoriaParaPuntaje } from '@/lib/puntajeRapido'
import { convertirUsdACop } from '@/lib/conversionMoneda'

/**
 * VEREDICTO DE ELEGIBILIDAD ANTES DE PAGAR (mejora de confianza aprobada el 6 dic 2026)
 *
 * Con lo que el cliente contó en el diagnóstico gratuito, se buscan en la biblioteca las
 * convocatorias abiertas que más le encajan y se le dice, ANTES de pagar:
 *   1. si hoy puede postular (sí / sí con soportes / le falta algo / falta confirmar), y
 *   2. qué puede hacer para subir su elegibilidad, convocatoria por convocatoria.
 *
 * No usa IA (no gasta saldo de Gemini): reutiliza el puntaje rápido y el veredicto de
 * `elegibilidad.ts`. Para cambiar un texto de las sugerencias, se edita solo este archivo.
 */

/** Cuántas convocatorias se le muestran al cliente. */
export const CONVOCATORIAS_EN_EL_VEREDICTO = 3
/** Puntaje mínimo de encaje para mostrar una convocatoria. */
export const PUNTAJE_MINIMO_VEREDICTO = 35

export type ConvocatoriaConVeredicto = {
  id: string
  nombre: string
  entidad: string | null
  fechaCierre: string | null
  puntaje: number
  veredicto: VeredictoElegibilidad
  /** Qué hacer para subir la elegibilidad frente a esta convocatoria. */
  sugerencias: string[]
}

export type VeredictoAntesDePagar = {
  /** null cuando no hay convocatorias abiertas que encajen. */
  estado: EstadoElegibilidad | null
  titular: string
  explicacion: string
  convocatorias: ConvocatoriaConVeredicto[]
  /** Sugerencias que sirven para cualquier convocatoria (etapa, capacidad, datos). */
  sugerenciasGenerales: string[]
  totalAbiertas: number
}

/** Lo que se usa del formulario del diagnóstico (todo puede venir vacío en diagnósticos viejos). */
export type DatosDiagnostico = Record<string, unknown> & {
  tipoOrganizacion?: string
  presupuesto?: string
  moneda?: string
  etapaMadurez?: string
  capacidadInstalada?: string
}

/** Campos que nunca se usan para buscar (datos personales). */
const CLAVE_PERSONAL = /documento|identidad|correo|email|tel[eé]fono|whats|contrase|password|representante/i

export function textoDelDiagnostico(datos: DatosDiagnostico): string {
  return Object.entries(datos)
    .filter(([clave, valor]) => !CLAVE_PERSONAL.test(clave) && typeof valor === 'string')
    .map(([, valor]) => String(valor))
    .join(' ')
    .slice(0, 6000)
}

export function perfilDelDiagnostico(datos: DatosDiagnostico): PerfilProyecto {
  const cifra = Number(String(datos.presupuesto || '').replace(/\D/g, '')) || 0
  const moneda = String(datos.moneda || 'COP').trim().toUpperCase()
  let montoSolicitadoCop: number | null = null
  if (cifra > 0 && moneda === 'COP') montoSolicitadoCop = cifra
  if (cifra > 0 && moneda === 'USD') montoSolicitadoCop = convertirUsdACop(cifra)
  return {
    tipoSolicitante: String(datos.tipoOrganizacion || '').trim() || null,
    montoSolicitadoCop,
  }
}

function pesos(valor: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(valor)
}

function tieneTexto(valor: string | null | undefined): boolean {
  return typeof valor === 'string' && valor.trim().length > 0
}

/** Qué puede hacer el cliente para subir su elegibilidad frente a UNA convocatoria. */
export function sugerenciasParaConvocatoria(
  c: ConvocatoriaParaPuntaje,
  perfil: PerfilProyecto,
  datos: DatosDiagnostico,
): string[] {
  const sugerencias: string[] = []

  // Quién puede postular
  const exigidos = (c.tipo_postulante || []).filter(Boolean)
  const propios = tiposDelSolicitante(perfil.tipoSolicitante)
  if (exigidos.length > 0 && propios.length > 0 && !exigidos.some((t) => propios.includes(t))) {
    const quienes = exigidos.map(nombreTipoPostulante).join(' o ')
    sugerencias.push(
      `Postula de la mano de una ${quienes}: puede presentar el proyecto como entidad principal y tú participas como aliado o ejecutor.`,
    )
  } else if (exigidos.length > 0 && propios.length === 0) {
    sugerencias.push('Confírmanos cómo se presenta legalmente tu proyecto (persona natural, empresa, fundación…) para darte un sí o un no seguro.')
  }

  // Monto
  const esPesos = !c.moneda || c.moneda.trim().toUpperCase() === 'COP'
  if (c.monto_maximo && c.monto_maximo > 0 && esPesos && perfil.montoSolicitadoCop && perfil.montoSolicitadoCop > c.monto_maximo) {
    sugerencias.push(
      `Divide el proyecto en etapas: pide aquí una primera fase de hasta ${pesos(c.monto_maximo)} y busca el resto con otra convocatoria o como aporte propio.`,
    )
  }

  // Lo que hay que demostrar
  if (c.consorcio_obligatorio === true) {
    sugerencias.push('Consigue desde ya una carta de intención de un aliado (universidad, fundación, empresa o alcaldía). Sin aliado no te reciben.')
  }
  if (c.contrapartida_exigida === true) {
    sugerencias.push(
      'Calcula tu contrapartida: puede ser dinero o aportes en especie (horas de trabajo, espacios, equipos, transporte). Déjala por escrito con su valor.',
    )
  }
  if (tieneTexto(c.requisitos_habilitantes)) {
    sugerencias.push('Reúne con tiempo los documentos habilitantes (RUT, certificado de existencia, estados financieros, según pida). Son los que más dejan proyectos por fuera.')
  }
  if (tieneTexto(c.madurez_financiable) && /idea/i.test(String(datos.etapaMadurez || ''))) {
    sugerencias.push('Esta convocatoria pide un proyecto más avanzado: haz una prueba pequeña y guarda evidencia (fotos, cifras, cartas de usuarios).')
  }

  return sugerencias
}

/** Sugerencias que sirven para cualquier convocatoria, según lo que contó en el diagnóstico. */
export function sugerenciasGenerales(perfil: PerfilProyecto, datos: DatosDiagnostico): string[] {
  const sugerencias: string[] = []
  const etapa = String(datos.etapaMadurez || '')
  const capacidad = String(datos.capacidadInstalada || '')

  if (/idea/i.test(etapa)) {
    sugerencias.push('Tu proyecto está en etapa de idea. Una prueba piloto, aunque sea pequeña, te abre muchas más convocatorias.')
  } else if (/validaci/i.test(etapa)) {
    sugerencias.push('Guarda los resultados de tu piloto con cifras (personas atendidas, ventas, ahorros): es la evidencia que más puntos da.')
  }
  if (/baja/i.test(capacidad) && /no tengo aliado/i.test(capacidad)) {
    sugerencias.push('Busca un aliado que te ayude con los requisitos y los reportes. Muchas convocatorias lo exigen y otras le dan puntos extra.')
  } else if (/baja/i.test(capacidad)) {
    sugerencias.push('Deja por escrito el compromiso de tu aliado desde ahora (una carta de intención basta para empezar).')
  }
  if (!perfil.montoSolicitadoCop) {
    sugerencias.push('Ten claro cuánto dinero necesitas y en qué lo vas a usar: sin ese dato no podemos comparar tu proyecto con el tope de cada convocatoria.')
  }
  if (!perfil.tipoSolicitante) {
    sugerencias.push('Define cómo se presenta tu proyecto (persona natural, empresa, fundación…): de eso depende a qué convocatorias puedes entrar.')
  }
  return sugerencias
}

const ORDEN_ESTADO: EstadoElegibilidad[] = ['elegible', 'con_evidencia', 'por_confirmar', 'falta']

const TITULARES: Record<EstadoElegibilidad, { titular: string; explicacion: string }> = {
  elegible: {
    titular: 'Sí, tu proyecto puede postular',
    explicacion: 'Encontramos convocatorias abiertas que encajan con tu proyecto y cumples lo que pudimos comprobar.',
  },
  con_evidencia: {
    titular: 'Sí puedes postular, preparando algunos soportes',
    explicacion: 'Hay convocatorias abiertas para tu proyecto. Para entrar, tienes que demostrar algunas cosas: abajo te decimos cuáles y cómo.',
  },
  por_confirmar: {
    titular: 'Hay convocatorias para ti; falta confirmar algunos datos',
    explicacion: 'Encontramos convocatorias que encajan con tu tema. Con unos datos más te decimos con seguridad si puedes postular.',
  },
  falta: {
    titular: 'Hoy te falta algo para postular, y tiene arreglo',
    explicacion: 'Las convocatorias que más encajan piden algo que tu proyecto todavía no cumple. Abajo te decimos qué cambiar para entrar.',
  },
}

/** Arma el veredicto completo a partir del diagnóstico y de la biblioteca abierta. */
export function armarVeredictoAntesDePagar(
  datos: DatosDiagnostico,
  biblioteca: ConvocatoriaParaPuntaje[],
): VeredictoAntesDePagar {
  const perfil = perfilDelDiagnostico(datos)
  const generales = sugerenciasGenerales(perfil, datos)
  const claves = palabrasDelProyecto(textoDelDiagnostico(datos), biblioteca)

  const mejores = biblioteca
    .map((c) => ({ c, r: puntuarConvocatoria(c, claves, perfil) }))
    .filter(({ r }) => r.puntaje >= PUNTAJE_MINIMO_VEREDICTO)
    .sort((a, b) => b.r.puntaje - a.r.puntaje)
    .slice(0, CONVOCATORIAS_EN_EL_VEREDICTO)

  if (mejores.length === 0) {
    return {
      estado: null,
      titular: 'Todavía no vemos una convocatoria abierta para tu proyecto',
      explicacion:
        'Hoy no hay en nuestra biblioteca una convocatoria abierta que encaje bien con tu tema. Cada semana se abren nuevas: con tu proyecto estructurado estarás listo cuando salga la tuya.',
      convocatorias: [],
      sugerenciasGenerales: generales,
      totalAbiertas: biblioteca.length,
    }
  }

  const convocatorias: ConvocatoriaConVeredicto[] = mejores.map(({ c, r }) => ({
    id: c.id,
    nombre: c.nombre || 'Convocatoria',
    entidad: c.entidad,
    fechaCierre: c.fecha_cierre || null,
    puntaje: r.puntaje,
    veredicto: r.elegibilidad,
    sugerencias: sugerenciasParaConvocatoria(c, perfil, datos),
  }))

  // El veredicto general es el mejor que tenga alguna de las convocatorias.
  const estado = ORDEN_ESTADO.find((e) => convocatorias.some((c) => c.veredicto.estado === e)) || 'por_confirmar'

  return {
    estado,
    ...TITULARES[estado],
    convocatorias,
    sugerenciasGenerales: generales,
    totalAbiertas: biblioteca.length,
  }
}
