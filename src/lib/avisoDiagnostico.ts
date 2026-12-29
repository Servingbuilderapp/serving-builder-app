import { buildEmailTemplate, sendEmail } from '@/lib/email'
import { COLOMBIA, ETIQUETA_PASO, fechaLarga, posibleFondo, tieneCita, type RespuestasCita, type SiguientePaso } from '@/lib/diagnosticoCita'

/**
 * AVISO AL EQUIPO apenas entra un diagnóstico, para contestar en minutos.
 * Es interno: al cliente no se le manda nada. Lleva un botón que abre WhatsApp con el primer
 * mensaje ya escrito; la persona del equipo lo revisa y lo envía.
 */
const DESTINO = 'contacto@portalarquitecturadigital.com'

const limpiar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Número para wa.me. En Colombia la gente suele escribir solo los 10 dígitos. */
export function numeroWhatsapp(whatsapp: string, pais: string): string {
  const digitos = whatsapp.replace(/\D/g, '').replace(/^00/, '')
  return digitos.length === 10 && pais === COLOMBIA ? `57${digitos}` : digitos
}

export function primerMensaje(r: RespuestasCita, paso: SiguientePaso): string {
  const nombre = r.nombre.trim().split(/\s+/)[0]
  const pregunta = tieneCita(paso)
    ? '¿Ya escogiste el día de tu cita?'
    : paso === 'dinero' && posibleFondo(r)
      ? '¿Ya empezaste la Ruta Emprendedora del SENA?'
      : '¿Qué es lo que más te está frenando hoy?'
  return `Hola, ${nombre}. Soy Gonzalo, de Serving. Vi tu proyecto ${r.nombreProyecto.trim()}. ${pregunta}`
}

export async function avisarDiagnosticoNuevo(r: RespuestasCita, paso: SiguientePaso, seguimiento: string) {
  const { titulo, motivo } = ETIQUETA_PASO[paso]
  const numero = numeroWhatsapp(r.whatsapp, r.pais)
  const mensaje = primerMensaje(r, paso)
  const envio = await sendEmail({
    to: DESTINO,
    subject: `Escríbele ya: ${r.nombre} (${titulo})`.replace(/[\r\n]+/g, ' '),
    html: buildEmailTemplate({
      title: 'Llegó un diagnóstico',
      greeting: limpiar(`${r.nombre} · ${r.ciudadPais}`),
      bodyLines: [
        `Proyecto: ${limpiar(r.nombreProyecto)}`,
        `Lo que sigue: ${titulo}${motivo ? ` (${motivo.toLowerCase()})` : ''}${seguimiento ? `. Volver a escribirle el ${fechaLarga(seguimiento)}` : ''}`,
        ...(posibleFondo(r) ? [`Posible Fondo Emprender: ${r.perfilFondo}. Negocio registrado: ${r.registroNegocio}`] : []),
        `WhatsApp: ${limpiar(r.whatsapp)}`,
        `Mensaje sugerido: «${limpiar(mensaje)}»`,
        'No se envía solo: el botón abre WhatsApp con el mensaje escrito y tú lo mandas.',
      ],
      ctaText: 'Escribirle por WhatsApp',
      ctaUrl: `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`,
    }),
  })
  if (!envio.success) console.error('No salió el aviso del diagnóstico:', envio)
}
