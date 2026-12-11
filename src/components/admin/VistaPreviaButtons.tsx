'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  proyectoId: string
  estado: string | null
  abonoHasta: string | null
  borrarEl: string | null
}

function fecha(valor: string | null): string {
  if (!valor) return ''
  return new Date(valor).toLocaleDateString('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

const ETIQUETAS: Record<string, string> = {
  por_pagar: 'Vista previa: falta pagar US$97',
  pagada: 'Vista previa pagada: estructurando',
  conservar: 'Vista previa: hay acuerdo, no se borra',
  contratada: 'Vista previa: ya firmó su plan',
}

/** «Ver mi proyecto antes de pagar» (US$97): estado, fechas y lo que puede hacer el equipo. */
export function VistaPreviaButtons({ proyectoId, estado, abonoHasta, borrarEl }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const enviar = async (accion: 'marcar_pagada' | 'conservar' | 'quitar_conservar', pregunta: string) => {
    if (!confirm(pregunta)) return
    setLoading(true)
    try {
      const res = await fetch('/api/proyectos/vista-previa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proyectoId, accion }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(d.error || 'Error')
      router.refresh()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Hubo un problema, intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  if (!estado) return null

  const boton = 'px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50 whitespace-nowrap'
  const etiqueta =
    estado === 'lista'
      ? `Abono hasta ${fecha(abonoHasta)} · se borra ${fecha(borrarEl)}`
      : ETIQUETAS[estado] || `Vista previa: ${estado}`

  return (
    <div className="flex flex-col items-end gap-1">
      <span className="text-[10px] font-black uppercase tracking-wide text-amber-700">{etiqueta}</span>
      <div className="flex gap-1.5">
        {estado === 'por_pagar' && (
          <button
            onClick={() =>
              enviar('marcar_pagada', '¿El cliente pagó los US$97 por fuera de Bold? Arranca la estructuración de su proyecto.')
            }
            disabled={loading}
            className={`${boton} bg-[#7A8B6F] text-[#1C2417] hover:bg-[#5F6E56]`}
          >
            Pagó los US$97
          </button>
        )}
        {(estado === 'pagada' || estado === 'lista') && (
          <button
            onClick={() =>
              enviar('conservar', '¿Hay un contrato verbal o escrito con el cliente? Su proyecto ya no se borrará al mes.')
            }
            disabled={loading}
            className={`${boton} bg-color-base-content/10 text-color-base-content/70 hover:bg-color-base-content/20`}
          >
            Hay acuerdo: no borrar
          </button>
        )}
        {estado === 'conservar' && (
          <button
            onClick={() => enviar('quitar_conservar', '¿Quitar el acuerdo? Vuelve a correr el mes de guardado.')}
            disabled={loading}
            className={`${boton} bg-color-base-content/10 text-color-base-content/70 hover:bg-color-base-content/20`}
          >
            Quitar acuerdo
          </button>
        )}
      </div>
    </div>
  )
}
