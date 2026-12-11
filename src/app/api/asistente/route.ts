import { NextResponse } from 'next/server'
import { callGemini } from '@/lib/gemini'
import { armarPrompt, limpiarMensajes, separarRespuesta } from '@/lib/segundoCerebro/asistente'
import { corredorDeClave } from '@/lib/segundoCerebro/corredores'

/**
 * Chat del asistente del portal. Publico: no pide sesion.
 *
 * Para que nadie gaste la IA sin control: maximo de mensajes por persona
 * (por direccion de internet) cada 10 minutos, mensajes cortos y solo los
 * ultimos mensajes de la conversacion. El limite vive en la memoria del
 * servidor, asi que es aproximado, pero frena el abuso sencillo.
 */

const VENTANA_MS = 10 * 60 * 1000
const MAX_POR_VENTANA = 25
const usos = new Map<string, number[]>()

function pasaElLimite(ip: string): boolean {
  const ahora = Date.now()
  const recientes = (usos.get(ip) || []).filter((t) => ahora - t < VENTANA_MS)
  if (recientes.length >= MAX_POR_VENTANA) {
    usos.set(ip, recientes)
    return false
  }
  recientes.push(ahora)
  usos.set(ip, recientes)
  if (usos.size > 5000) usos.clear()
  return true
}

export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'sin-ip'
  if (!pasaElLimite(ip)) {
    return NextResponse.json(
      { error: 'Has enviado muchos mensajes seguidos. Espera unos minutos o escríbele a Gonzalo por WhatsApp.' },
      { status: 429 },
    )
  }

  let cuerpo: { mensajes?: unknown; clave?: unknown }
  try {
    cuerpo = await req.json()
  } catch {
    return NextResponse.json({ error: 'El mensaje no llegó bien.' }, { status: 400 })
  }

  const mensajes = limpiarMensajes(cuerpo.mensajes)
  if (!mensajes) {
    return NextResponse.json({ error: 'El mensaje no llegó bien.' }, { status: 400 })
  }

  const corredor = corredorDeClave(cuerpo.clave)

  try {
    const crudo = await callGemini(armarPrompt(mensajes, corredor), 40000)
    const { texto, resumenParaGonzalo } = separarRespuesta(crudo)
    return NextResponse.json({
      texto: texto || 'Déjame pasarle tu pregunta a Gonzalo para que te responda directamente.',
      resumenParaGonzalo: texto ? resumenParaGonzalo : resumenParaGonzalo || 'Tiene una pregunta.',
    })
  } catch (err) {
    console.error('[asistente] error de la IA', err)
    return NextResponse.json(
      { error: 'En este momento no puedo responder. Escríbele a Gonzalo por WhatsApp y te atiende.' },
      { status: 503 },
    )
  }
}
