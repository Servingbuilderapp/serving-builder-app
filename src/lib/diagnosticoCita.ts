/**
 * Diagnóstico con cita (28 dic 2026, decisión del dueño).
 *
 * Primero detecta si la persona es nuestro cliente (situación, dolor, urgencia e inversión) y
 * después recoge lo clave del proyecto. Según lo que responda sobre la inversión:
 *   - Puede invertir: sube su documento y programa la cita (estructuración en vivo, gratis).
 *   - Por ahora no: no ve la agenda; ve las membresías y recibe una guía de regalo.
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

export const PERFILES = ['Emprendedor', 'Empresa', 'Fundación u otra organización']
export const EQUIPOS = ['Solo yo', '2 a 10', '11 a 50', '51 a 200', 'Más de 200']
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
export const URGENCIAS = ['Este mes', 'En 1 a 3 meses', 'En 3 a 6 meses', 'Solo estoy explorando']
export const INVERSION_NO = 'Por ahora no'
export const INVERSIONES = ['Sí, ahora', 'Sí, en los próximos meses', INVERSION_NO]
export const DECIDE_SOLO = 'Yo solo'
/** Con quién decide. No le quita la cita a nadie: si no decide solo, se le sugiere invitar a esa persona. */
export const DECISIONES = [DECIDE_SOLO, 'Con mi socio o socios', 'Con mi pareja o familia', 'Con la junta o dirección', 'Otra persona']

export const RESPUESTAS_VACIAS = {
  perfil: '',
  equipo: '',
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
  ciudadPais: '',
}

export type RespuestasCita = typeof RESPUESTAS_VACIAS
export type CampoCita = keyof RespuestasCita

/** Campos sin los cuales no se puede pasar al siguiente paso. */
export function faltantes(paso: number, r: RespuestasCita): CampoCita[] {
  const porPaso: Record<number, CampoCita[]> = {
    1: ['perfil', 'situacionCritica'],
    2: ['freno', 'siNadaCambia', 'siSeResuelve', 'urgencia', 'inversion', 'decision'],
    3: ['nombreProyecto', 'descripcionGeneral', 'problema', 'beneficiarios', 'objetivoGeneral', 'presupuesto', 'tiempoEjecucion'],
    4: ['nombre', 'email', 'whatsapp', 'ciudadPais'],
  }
  const lista = [...(porPaso[paso] || [])]
  if (paso === 1 && r.perfil && r.perfil !== PERFILES[0]) lista.push('equipo')
  if (paso === 1 && r.situacionCritica && r.situacionCritica !== 'No') lista.push('situacionDetalle')
  if (paso === 2 && r.freno === 'Otro') lista.push('frenoDetalle')
  const vacios = lista.filter((c) => !r[c].trim())
  if (paso === 4 && r.email.trim() && !correoValido(r.email)) vacios.push('email')
  return vacios
}

export const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim())

export const puedeAgendar = (inversion: string) => inversion !== INVERSION_NO

/** Preguntas y respuestas para verlas en el panel del equipo. */
export const ETIQUETAS: [CampoCita, string][] = [
  ['perfil', 'Quién presenta el proyecto'],
  ['equipo', 'Personas que trabajan'],
  ['situacionCritica', 'Situación crítica en los últimos 3 meses'],
  ['situacionDetalle', 'Qué pasó'],
  ['freno', 'Lo que más le frena'],
  ['frenoDetalle', 'Detalle del freno'],
  ['siNadaCambia', 'Qué perdería si todo sigue igual'],
  ['siSeResuelve', 'Qué cambiaría si lo resuelve'],
  ['urgencia', 'Urgencia'],
  ['inversion', 'Puede invertir entre US$1.500 y US$4.000'],
  ['decision', 'Quién toma la decisión de invertir'],
  ['descripcionGeneral', 'De qué se trata'],
  ['usoDinero', 'En qué usaría el dinero'],
  ['obstaculos', 'Obstáculos que ve'],
]
