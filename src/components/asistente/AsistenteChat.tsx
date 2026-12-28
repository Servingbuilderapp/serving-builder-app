'use client'

import React, { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Send, MessageCircle, Loader2 } from 'lucide-react'

/**
 * La conversación con el asistente del portal. Se usa dentro de la burbuja del
 * website (clientes) y en la página /asistente (corredores con su enlace).
 */

const TELEFONO_WHATSAPP = '573123335966'

type Mensaje = { rol: 'persona' | 'asistente'; texto: string; resumenParaGonzalo?: string | null }

function enlaceWhatsApp(resumen?: string | null) {
  const texto = resumen
    ? `Hola Gonzalo, vengo del asistente del portal. ${resumen}`
    : 'Hola Gonzalo, vengo del portal de Arquitectura Digital y tengo una pregunta.'
  return `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(texto)}`
}

const SUGERENCIAS_CLIENTE = ['¿Cómo funciona?', '¿Qué pasa en la cita?', '¿Y si no gano?', 'Lo quiero pensar']
const SUGERENCIAS_CORREDOR = ['¿Cómo refiero un cliente?', 'Mensaje para enviarle a un cliente', 'El cliente dice que lo va a pensar']

export function AsistenteChat({ clave, nombreCorredor }: { clave?: string; nombreCorredor?: string | null }) {
  const saludo = nombreCorredor
    ? `Hola, ${nombreCorredor}. Pregúntame lo que necesites para atender a tus clientes: cómo referirlos, qué responderles o qué mensaje enviarles.`
    : 'Hola. Soy el asistente de Arquitectura Digital. Pregúntame lo que quieras sobre la plataforma, los planes o cómo empezar.'

  const [mensajes, setMensajes] = useState<Mensaje[]>([{ rol: 'asistente', texto: saludo }])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const finRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [mensajes, enviando])

  async function enviar(contenido: string) {
    const pregunta = contenido.trim()
    if (!pregunta || enviando) return
    const nuevos: Mensaje[] = [...mensajes, { rol: 'persona', texto: pregunta }]
    setMensajes(nuevos)
    setTexto('')
    setEnviando(true)
    try {
      const res = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // El saludo inicial no se manda: lo escribe la pantalla, no la IA.
        body: JSON.stringify({
          clave,
          mensajes: nuevos.slice(1).map(({ rol, texto }) => ({ rol, texto })),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.texto) {
        setMensajes([
          ...nuevos,
          {
            rol: 'asistente',
            texto: data.error || 'En este momento no puedo responder. Escríbele a Gonzalo por WhatsApp y te atiende.',
            resumenParaGonzalo: 'Tenía una pregunta y el asistente no pudo responder.',
          },
        ])
      } else {
        setMensajes([...nuevos, { rol: 'asistente', texto: data.texto, resumenParaGonzalo: data.resumenParaGonzalo }])
      }
    } catch {
      setMensajes([
        ...nuevos,
        {
          rol: 'asistente',
          texto: 'Se cortó la conexión. Intenta de nuevo o escríbele a Gonzalo por WhatsApp.',
          resumenParaGonzalo: 'Tenía una pregunta y se cortó la conexión.',
        },
      ])
    } finally {
      setEnviando(false)
    }
  }

  const sugerencias = nombreCorredor ? SUGERENCIAS_CORREDOR : SUGERENCIAS_CLIENTE

  return (
    <div className="flex h-full min-h-0 flex-col bg-ca-fondo text-ca-vino">
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3">
        {mensajes.map((m, i) => (
          <div key={i} className={m.rol === 'persona' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={
                m.rol === 'persona'
                  ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-ca-vino px-4 py-2.5 text-sm text-ca-fondo'
                  : 'max-w-[90%] rounded-2xl rounded-bl-sm border border-ca-oro/40 bg-ca-tarjeta px-4 py-2.5 text-sm leading-relaxed'
              }
            >
              {m.rol === 'asistente' ? (
                <div className="space-y-2 [&_a]:font-semibold [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      a: ({ href, children }) => (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {children}
                        </a>
                      ),
                    }}
                  >
                    {m.texto}
                  </ReactMarkdown>
                </div>
              ) : (
                m.texto
              )}
              {m.resumenParaGonzalo && (
                <a
                  href={enlaceWhatsApp(m.resumenParaGonzalo)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white hover:brightness-95"
                >
                  <MessageCircle className="h-4 w-4" />
                  Hablar con Gonzalo por WhatsApp
                </a>
              )}
            </div>
          </div>
        ))}
        {enviando && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl border border-ca-oro/40 bg-ca-tarjeta px-4 py-2.5 text-sm text-ca-oro-texto">
              <Loader2 className="h-4 w-4 animate-spin" /> Escribiendo…
            </div>
          </div>
        )}
        {mensajes.length === 1 && !enviando && (
          <div className="flex flex-wrap gap-2 pt-1">
            {sugerencias.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => enviar(s)}
                className="rounded-full border border-ca-oro bg-ca-tarjeta px-3 py-1.5 text-xs font-semibold text-ca-oro-texto hover:bg-ca-suave"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={finRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          enviar(texto)
        }}
        className="border-t border-ca-oro/30 bg-ca-tarjeta px-3 pt-3 pb-2"
      >
        <div className="flex items-end gap-2">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                enviar(texto)
              }
            }}
            maxLength={800}
            rows={1}
            placeholder="Escribe tu pregunta…"
            className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-ca-oro/50 bg-white px-3 py-2.5 text-sm text-ca-vino outline-none focus:border-ca-vino"
          />
          <button
            type="submit"
            disabled={enviando || !texto.trim()}
            aria-label="Enviar"
            className="flex h-[42px] w-[42px] items-center justify-center rounded-xl bg-ca-oro-claro text-ca-vino-hondo disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <a
          href={enlaceWhatsApp()}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 block text-center text-[11px] text-ca-oro-texto underline"
        >
          Prefiero escribirle a una persona por WhatsApp
        </a>
      </form>
    </div>
  )
}
