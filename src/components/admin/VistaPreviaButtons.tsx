'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  proyectoId: string
  estado: string | null
  agendarHasta: string | null
  decidirHasta: string | null
}

function fecha(valor: string | null): string {
  if (!valor) return ''
  return new Date(valor).toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Reloj de la vista previa: iniciar, marcar la reunión hecha o detener el reloj. */
export function VistaPreviaButtons({ proyectoId, estado, agendarHasta, decidirHasta }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const enviar = async (accion: 'iniciar' | 'reunion_hecha' | 'cancelar', pregunta: string) => {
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

  const boton = 'px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50 whitespace-nowrap'

  if (!estado) {
    return (
      <button
        onClick={() =>
          enviar(
            'iniciar',
            '¿Iniciar la vista previa? Empieza a correr el plazo para agendar la reunión. Si no se agenda a tiempo, se borra todo lo que envió el cliente.',
          )
        }
        disabled={loading}
        className={`${boton} bg-color-primary/15 border border-color-primary/25 text-color-primary hover:bg-color-primary/25`}
      >
        Iniciar vista previa
      </button>
    )
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <span className="text-[10px] font-black uppercase tracking-wide text-amber-700">
        {estado === 'esperando_cita' ? `Agendar antes del ${fecha(agendarHasta)}` : `Decide antes del ${fecha(decidirHasta)}`}
      </span>
      <div className="flex gap-1.5">
        {estado === 'esperando_cita' && (
          <button
            onClick={() =>
              enviar('reunion_hecha', '¿Terminó la reunión? Empiezan a contar las 48 horas para que el cliente decida.')
            }
            disabled={loading}
            className={`${boton} bg-[#7A8B6F] text-[#1C2417] hover:bg-[#5F6E56]`}
          >
            Reunión hecha
          </button>
        )}
        <button
          onClick={() => enviar('cancelar', '¿Detener el reloj de la vista previa? No se borra nada.')}
          disabled={loading}
          className={`${boton} bg-color-base-content/10 text-color-base-content/70 hover:bg-color-base-content/20`}
        >
          Detener reloj
        </button>
      </div>
    </div>
  )
}
