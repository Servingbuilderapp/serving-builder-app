'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { BOTON_ORO, BarraConWhatsapp } from '@/components/landing/MarcoClaro'

/**
 * Los planes de la cita no se compran en frío (criterio del dueño, 29 dic 2026): quien llega solo
 * pasa primero por el diagnóstico. No estorba a quien ya habló con Serving: abre directo con el
 * enlace de la cita (`?cita=1`), con la sesión iniciada o con el botón «Ya tuve mi cita».
 * Es una guía, no un candado de seguridad.
 */
export function usePuertaPlanes(aplica: boolean, conEnlaceDeCita: boolean) {
  const [estado, setEstado] = useState<'revisando' | 'cerrada' | 'abierta'>(conEnlaceDeCita ? 'abierta' : 'revisando')

  useEffect(() => {
    if (!aplica || estado !== 'revisando') return
    let vivo = true
    createClient()
      .auth.getSession()
      .then(({ data }) => vivo && setEstado(data.session ? 'abierta' : 'cerrada'))
      .catch(() => vivo && setEstado('cerrada'))
    return () => {
      vivo = false
    }
  }, [aplica, estado])

  return { estado, abrir: () => setEstado('abierta') }
}

export function PrimeroDiagnostico({ aliado, onYaTuveCita }: { aliado: string; onYaTuveCita: () => void }) {
  return (
    <div className="min-h-screen bg-[#F3E7DC] text-[#12394D]">
      <BarraConWhatsapp mensaje="Hola, quiero saber qué plan le sirve a mi proyecto." />
      <main className="mx-auto max-w-3xl px-5 py-12 md:py-20">
        <h1 className="text-balance text-4xl font-extrabold tracking-tight md:text-5xl">Primero veamos tu proyecto</h1>
        <p className="mt-5 max-w-2xl text-xl leading-relaxed">
          El plan depende de tu proyecto y de las convocatorias que haya para él. Haz tu diagnóstico gratis y, si es tu momento,
          lo estructuramos en vivo en una cita antes de que decidas.
        </p>
        <Link href={`/diagnostico${aliado ? `?aliado=${encodeURIComponent(aliado)}` : ''}`} className={`${BOTON_ORO} mt-8 w-full sm:w-auto`}>
          Hacer mi diagnóstico <ArrowRight aria-hidden className="h-5 w-5 shrink-0" />
        </Link>
        <p className="mt-10 border-t border-[#12394D]/20 pt-6 text-lg">
          ¿Ya hablaste con nosotros?{' '}
          <button type="button" onClick={onYaTuveCita} className="min-h-11 font-bold underline decoration-[#B08D57] decoration-2 underline-offset-4">
            Ya tuve mi cita, quiero ver los planes
          </button>
        </p>
      </main>
    </div>
  )
}
