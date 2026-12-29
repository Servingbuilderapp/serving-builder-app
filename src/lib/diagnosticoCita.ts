/**
 * Diagnóstico con cita (28 dic 2026, decisión del dueño).
 *
 * Primero detecta si la persona es nuestro cliente (situación, dolor, urgencia e inversión) y
 * después recoge lo clave del proyecto. Cada persona termina en su propio siguiente paso: ver
 * `siguientePaso` (29 dic 2026).
 */

/** Marca que se guarda en datos_formulario para distinguir estos diagnósticos de los anteriores. */
export const VERSION_CITA = 'cita-1'

export const WHATSAPP_SERVING = '573123335966'

export const BUCKET_DOCUMENTOS = 'documentos-proyectos'
export const EXTENSIONES_DOCUMENTO = ['pdf', 'doc', 'docx']
export const MAXIMO_DOCUMENTO_MB = 20
export const MAXIMO_DOCUMENTOS = 3

/** Carpeta donde queda lo que sube cada persona. */
export const carpetaDocumentos = (codigo: string) => `diagnosticos/${codigo}`

export const COLOMBIA = 'Colombia'
export const PAISES = [COLOMBIA, 'Otro país']

/** Mínimo para invertir: por el valor del plan más económico de la cita. En pesos en Colombia y en dólares afuera. */
export const minimoInversion = (pais: string) => (pais === COLOMBIA ? '$8 millones de pesos' : 'US$2.500')

export const PERFILES = ['Emprendedor', 'Empresa', 'Fundación u otra organización']
export const EQUIPOS = ['Solo yo', '2 a 10', '11 a 50', '51 a 200', 'Más de 200']
/**
 * Fondo Emprender (29 dic 2026): dos preguntas que solo salen en Colombia, a emprendedores y empresas
 * pequeñas. Sirven para mostrar un camino posible, nunca para decirle a alguien que cumple los requisitos.
 */
const SIN_PERFIL_FONDO = 'Ninguna de estas'
export const PERFILES_FONDO = [
  'Aprendiz o egresado del SENA',
  'Estudiante de últimos semestres',
  'Técnico, tecnólogo o profesional',
  'Campesino o economía popular',
  SIN_PERFIL_FONDO,
]
export const REGISTROS_NEGOCIO = ['Todavía no', 'Sí, hace menos de 1 año', 'Sí, hace 1 año o más']
export const SIN_RESPONDER = 'Sin responder'
export const ENLACE_FONDO_EMPRENDER = '/contratar?plan=fondo_emprender'

export const SITUACIONES = [
  'No',
  'Desastre natural, como terremoto o inundación',
  'Incendio',
  'Pérdida fuerte de ingresos',
  'Otra',
]
export const FRENOS = [
  'Falta de dinero',
  'No sé cómo estructurarlo',
  'No encuentro convocatorias',
  'Ya postulé y no pasé',
  'Otro',
]
const SOLO_EXPLORA = 'Solo estoy explorando'
export const URGENCIAS = ['Este mes', 'En 1 a 3 meses', 'En 3 a 6 meses', SOLO_EXPLORA]
export const INVERSION_NO = 'Por ahora no'
const INVERSION_DESPUES = 'Sí, en los próximos meses'
export const INVERSIONES = ['Sí, ahora', INVERSION_DESPUES, INVERSION_NO]
export const DECIDE_SOLO = 'Yo solo'
/** Con quién decide. No le quita la cita a nadie: si no decide solo, se le sugiere invitar a esa persona. */
export const DECISIONES = [DECIDE_SOLO, 'Con mi socio o socios', 'Con mi pareja o familia', 'Con la junta o dirección', 'Otra persona']

export const RESPUESTAS_VACIAS = {
  pais: '',
  ciudadPais: '',
  perfil: '',
  equipo: '',
  perfilFondo: '',
  registroNegocio: '',
  situacionCritica: '',
  situacionDetalle: '',
  freno: '',
  frenoDetalle: '',
  siNadaCambia: '',
  siSeResuelve: '',
  urgencia: '',
  inversion: '',
  decision: '',
  nombreProyecto: '',
  descripcionGeneral: '',
  problema: '',
  beneficiarios: '',
  objetivoGeneral: '',
  presupuesto: '',
  moneda: 'COP',
  usoDinero: '',
  tiempoEjecucion: '',
  obstaculos: '',
  nombre: '',
  organizacion: '',
  email: '',
  whatsapp: '',
}

export type RespuestasCita = typeof RESPUESTAS_VACIAS
export type CampoCita = keyof RespuestasCita

type DatosFondo = { pais?: string; perfil?: string; equipo?: string; perfilFondo?: string }

/** A quién se le hacen las dos preguntas de Fondo Emprender. */
export function preguntaFondo(r: DatosFondo): boolean {
  if (r.pais !== COLOMBIA) return false
  if (r.perfil === PERFILES[0]) return true
  return r.perfil === PERFILES[1] && EQUIPOS.slice(0, 3).includes(r.equipo || '')
}

/** Vale la pena mostrarle Fondo Emprender. Es solo «posible»: los requisitos los revisa el SENA. */
export const posibleFondo = (r: DatosFondo) =>
  preguntaFondo(r) && PERFILES_FONDO.includes(r.perfilFondo || '') && r.perfilFondo !== SIN_PERFIL_FONDO

/** Campos sin los cuales no se puede pasar al siguiente paso. */
export function faltantes(paso: number, r: RespuestasCita): CampoCita[] {
  const porPaso: Record<number, CampoCita[]> = {
    1: ['pais', 'ciudadPais', 'perfil', 'situacionCritica'],
    2: ['freno', 'siNadaCambia', 'siSeResuelve', 'urgencia', 'inversion', 'decision'],
    3: ['nombreProyecto', 'descripcionGeneral', 'problema', 'beneficiarios', 'objetivoGeneral', 'presupuesto', 'tiempoEjecucion'],
    4: ['nombre', 'email', 'whatsapp'],
  }
  const lista = [...(porPaso[paso] || [])]
  if (paso === 1 && r.perfil && r.perfil !== PERFILES[0]) lista.push('equipo')
  if (paso === 1 && preguntaFondo(r)) lista.push('perfilFondo', 'registroNegocio')
  if (paso === 1 && r.situacionCritica && r.situacionCritica !== 'No') lista.push('situacionDetalle')
  if (paso === 2 && r.freno === 'Otro') lista.push('frenoDetalle')
  const vacios = lista.filter((c) => !r[c].trim())
  if (paso === 4 && r.email.trim() && !correoValido(r.email)) vacios.push('email')
  return vacios
}

export const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim())

/**
 * SIGUIENTE PASO DE CADA PERSONA (láminas del dueño, 29 dic 2026).
 * Los tres últimos no califican hoy: se guarda el motivo y una fecha para volver a escribirles.
 */
export type SiguientePaso = 'prioritaria' | 'cita' | 'momento' | 'dinero' | 'necesidad'

export function siguientePaso(r: { perfil?: string; equipo?: string; urgencia?: string; inversion?: string }): SiguientePaso {
  if (r.urgencia === SOLO_EXPLORA) return 'necesidad'
  if (r.inversion === INVERSION_NO) return 'dinero'
  const esGrande = r.perfil !== PERFILES[0] && ['51 a 200', 'Más de 200'].includes(r.equipo || '')
  if (esGrande) return 'prioritaria'
  return r.inversion === INVERSION_DESPUES ? 'momento' : 'cita'
}

export const tieneCita = (paso: SiguientePaso) => paso === 'prioritaria' || paso === 'cita'

/** El paso guardado. Los diagnósticos del 28 y 29 dic no lo traen: ahí solo «Por ahora no» quedaba sin cita. */
export function pasoGuardado(datos: Record<string, string>): SiguientePaso {
  return (datos.siguientePaso as SiguientePaso) || (datos.inversion === INVERSION_NO ? 'dinero' : 'cita')
}

/** Cómo se lee en el panel del equipo. */
export const ETIQUETA_PASO: Record<SiguientePaso, { titulo: string; motivo?: string }> = {
  prioritaria: { titulo: 'Cita prioritaria', motivo: 'Empresa u organización grande' },
  cita: { titulo: 'Cita' },
  momento: { titulo: 'Seguimiento con fecha', motivo: 'Todavía no es su momento' },
  dinero: { titulo: 'Membresía o Academia', motivo: 'No tiene el dinero hoy' },
  necesidad: { titulo: 'Contenido', motivo: 'Solo está explorando' },
}

/** Días para volver a escribirle. En `momento` la persona puede escoger otra fecha. */
export const DIAS_SEGUIMIENTO: Partial<Record<SiguientePaso, number>> = { momento: 30, dinero: 30, necesidad: 90 }

/** Fecha de Colombia (AAAA-MM-DD) dentro de tantos días. */
export function fechaEnDias(dias: number): string {
  return new Date(Date.now() + dias * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
}

export const fechaLarga = (fecha: string) =>
  new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Preguntas y respuestas para verlas en el panel del equipo. */
export const ETIQUETAS: [CampoCita, string][] = [
  ['perfil', 'Quién presenta el proyecto'],
  ['equipo', 'Personas que trabajan'],
  ['perfilFondo', 'Para Fondo Emprender: cómo se describe'],
  ['registroNegocio', 'Para Fondo Emprender: negocio registrado'],
  ['situacionCritica', 'Situación crítica en los últimos 3 meses'],
  ['situacionDetalle', 'Qué pasó'],
  ['freno', 'Lo que más le frena'],
  ['frenoDetalle', 'Detalle del freno'],
  ['siNadaCambia', 'Qué perdería si todo sigue igual'],
  ['siSeResuelve', 'Qué cambiaría si lo resuelve'],
  ['urgencia', 'Urgencia'],
  ['inversion', 'Puede invertir'],
  ['decision', 'Quién toma la decisión de invertir'],
  ['descripcionGeneral', 'De qué se trata'],
  ['usoDinero', 'En qué usaría el dinero'],
  ['obstaculos', 'Obstáculos que ve'],
]
