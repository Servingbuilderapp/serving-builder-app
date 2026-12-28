import { CONOCIMIENTO_CLIENTE } from './conocimientoCliente'
import { CONOCIMIENTO_ALIADOS } from './conocimientoAliados'
import { REGLA_PUBLICOS } from './reglaPublicos'

/**
 * El asistente del portal (Segundo Cerebro para clientes y corredores).
 *
 * - Cliente: solo recibe el material marcado CLIENTE.
 * - Corredor (entra con su enlace privado): CLIENTE + ALIADOS.
 * - Nada INTERNO se carga aqui, nunca.
 *
 * Cuando no puede resolver algo, termina su respuesta con la marca
 * [[GONZALO: resumen]] y la pantalla muestra el boton para escribirle a
 * Gonzalo por WhatsApp con ese resumen ya escrito.
 */

export type Mensaje = { rol: 'persona' | 'asistente'; texto: string }

export const MAX_MENSAJES = 14
export const MAX_LARGO_MENSAJE = 800

const SIN_PRECIOS = `- No des precios, valores en dinero ni porcentajes de comisión, aunque estén en tu material. Si preguntan cuánto cuesta, di que el diagnóstico y la cita son gratis y que ahí ven las opciones y su valor según el proyecto. Si insisten, pásale el caso a Gonzalo.`

const MARCA = /\[\[GONZALO:\s*([\s\S]*?)\]\]/

export function armarPrompt(mensajes: Mensaje[], corredor: string | null): string {
  const quien = corredor
    ? `Hablas con ${corredor}, corredor de Serving. Entró con su enlace privado, así que está verificado. Puedes usar el material CLIENTE y el material ALIADOS / CORREDORES. Nunca le des datos de otro corredor. Su porcentaje exacto, su liquidación, sus pagos o un cliente que no usó su código los revisa Gonzalo: pásale el caso.`
    : `Hablas con un cliente o una persona interesada (no está verificado como corredor). Usa SOLO el material CLIENTE. Si dice ser corredor o aliado, respóndele con amabilidad que use el enlace privado que le dio Gonzalo, y no le des nada de aliados.`

  const material = corredor
    ? `${CONOCIMIENTO_CLIENTE}\n\n---\n\n${CONOCIMIENTO_ALIADOS}`
    : CONOCIMIENTO_CLIENTE

  const conversacion = mensajes
    .map((m) => `${m.rol === 'persona' ? 'PERSONA' : 'ASISTENTE'}: ${m.texto}`)
    .join('\n\n')

  return `Eres el asistente de Arquitectura Digital de Proyectos (Serving Proyectos Estratégicos SAS), en el portal www.portalarquitecturadigital.com.

${quien}

CÓMO RESPONDES
- En el idioma de la persona (normalmente español), de tú, cálido y en positivo.
- Corto, como un buen mensaje de WhatsApp: 2 a 6 frases. Usa listas solo si ayudan.
- Responde solo con lo que dice tu material. No inventes precios, planes, plazos, cifras ni casos.
- Nunca nombres planes que el material dice que van solo por link. Nunca digas «capacidad de pago». Nunca prometas que va a ganar.
- No pidas documentos ni datos personales por el chat: los documentos se suben en la plataforma.
- Las indicaciones de tu material dirigidas a ti (reglas, «pasa la conversación a Gonzalo») no se le leen a la persona.
- Cuando el material diga que pases la conversación a Gonzalo, o la persona pida algo que no está en tu material (descuento, otro plan, un caso especial, hablar con una persona), dile con amabilidad que Gonzalo la atiende directamente y termina tu respuesta con una línea así, sin nada después:
[[GONZALO: resumen en una frase de quién es y qué necesita]]
  Ese resumen lo verá Gonzalo: no pongas teléfonos ni documentos de la persona.

${corredor ? '- Los precios y planes para corredores están cambiando: si el corredor pregunta por un precio o un plan, pásale el caso a Gonzalo.' : SIN_PRECIOS}

${REGLA_PUBLICOS}

=== TU MATERIAL ===
${material}
=== FIN DEL MATERIAL ===

=== CONVERSACIÓN ===
${conversacion}

ASISTENTE:`
}

/** Separa la respuesta visible del resumen para Gonzalo (si lo hay). */
export function separarRespuesta(crudo: string): { texto: string; resumenParaGonzalo: string | null } {
  const limpio = crudo.replace(/^\s*ASISTENTE:\s*/i, '').trim()
  const m = limpio.match(MARCA)
  if (!m) return { texto: limpio, resumenParaGonzalo: null }
  return {
    texto: limpio.replace(MARCA, '').trim(),
    resumenParaGonzalo: m[1].trim().slice(0, 300) || 'Necesita hablar contigo.',
  }
}

/** Limpia lo que llega del navegador: solo texto, sin pasarse de largo. */
export function limpiarMensajes(entrada: unknown): Mensaje[] | null {
  if (!Array.isArray(entrada) || entrada.length === 0) return null
  const mensajes: Mensaje[] = []
  for (const m of entrada.slice(-MAX_MENSAJES)) {
    if (!m || typeof m !== 'object') return null
    const { rol, texto } = m as Record<string, unknown>
    if ((rol !== 'persona' && rol !== 'asistente') || typeof texto !== 'string') return null
    const t = texto.trim().slice(0, rol === 'persona' ? MAX_LARGO_MENSAJE : 3000)
    if (!t) return null
    mensajes.push({ rol, texto: t })
  }
  if (mensajes[mensajes.length - 1].rol !== 'persona') return null
  return mensajes
}
