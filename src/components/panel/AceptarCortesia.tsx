'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { TEXTO_LEGAL_CORTESIA } from '@/lib/textoContrato'
import { TEXTO_USO_DEL_CASO, type UsoDelCaso } from '@/lib/laboratorio'

export function AceptarCortesia({ laboratorio = false }: { laboratorio?: boolean }) {
  const router = useRouter()
  const [marcado, setMarcado] = useState(false)
  const [autorizaDatos, setAutorizaDatos] = useState(false)
  const [textoLeido, setTextoLeido] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  // Solo en el laboratorio: cómo quiere aparecer cuando mostremos su caso.
  const [usoCaso, setUsoCaso] = useState<UsoDelCaso | ''>('')

  async function aceptar() {
    setEnviando(true)
    setError('')
    try {
      const res = await fetch('/api/cortesia/aceptar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autorizaDatos, usoCaso: laboratorio ? usoCaso : undefined }),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(datos?.error || 'No se pudo guardar.')
      router.push('/pendientes')
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.')
      setEnviando(false)
    }
  }

  return (
    <div className="mt-5 space-y-3">
      <div className="space-y-2 rounded-xl border border-[#B08D57]/35 bg-[#153F55] p-3">
        <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#E0B868]">
          Autorización de datos personales y términos del servicio
        </p>
        <div
          ref={(el) => {
            // Si el texto cabe sin necesidad de bajar, no hay nada que desplazar: se habilita solo.
            if (el && el.scrollHeight <= el.clientHeight + 4) setTextoLeido(true)
          }}
          onScroll={(e) => {
            const el = e.currentTarget
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) setTextoLeido(true)
          }}
          className="max-h-56 overflow-y-scroll whitespace-pre-line pr-2 text-[12px] leading-relaxed text-[#F3E7DC]/80 [scrollbar-color:#C9A46B_#0C2735] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-track]:rounded [&::-webkit-scrollbar-track]:bg-[#0C2735] [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-[#C9A46B]"
        >
          {TEXTO_LEGAL_CORTESIA}
        </div>
        {!textoLeido && (
          <p className="text-[11.5px] font-bold text-[#E0B868]">
            Pon el cursor sobre el texto y baja con la rueda del mouse (o arrastra la barra dorada) hasta el final. Así se activa la casilla de abajo.
          </p>
        )}
      </div>
      <label className={`flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#F3E7DC] ${textoLeido ? '' : 'opacity-50'}`}>
        <input
          type="checkbox"
          disabled={!textoLeido}
          checked={autorizaDatos}
          onChange={(e) => setAutorizaDatos(e.target.checked)}
          className="mt-1 h-4 w-4 accent-[#C9A46B]"
        />
        Autorizo el tratamiento de mis datos personales, como se explica arriba.
      </label>
      {laboratorio && (
        <fieldset className="space-y-2 rounded-xl border border-[#B08D57]/35 bg-[#153F55] p-3">
          <legend className="px-1 text-[12px] font-extrabold uppercase tracking-wider text-[#E0B868]">Cómo quieres aparecer en tu caso</legend>
          {(Object.keys(TEXTO_USO_DEL_CASO) as UsoDelCaso[]).map((op) => (
            <label key={op} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#F3E7DC]">
              <input
                type="radio"
                name="uso-caso"
                checked={usoCaso === op}
                onChange={() => setUsoCaso(op)}
                className="mt-1 h-4 w-4 accent-[#C9A46B]"
              />
              {TEXTO_USO_DEL_CASO[op]}
            </label>
          ))}
        </fieldset>
      )}
      <label className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#F3E7DC]">
        <input type="checkbox" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} className="mt-1 h-4 w-4 accent-[#C9A46B]" />
        He leído y acepto estas condiciones.
      </label>
      {error && <p className="text-[13px] font-semibold text-[#F0A8A8]">{error}</p>}
      <button
        type="button"
        disabled={!marcado || !autorizaDatos || (laboratorio && !usoCaso) || enviando}
        title={!autorizaDatos ? 'Primero baja el texto hasta el final y marca la casilla de autorización.' : undefined}
        onClick={aceptar}
        className="rounded-xl bg-[#C9A46B] px-5 py-2.5 text-[14px] font-bold text-[#153F55] shadow-[0_1px_2px_rgba(20,5,10,0.4)] disabled:opacity-50"
      >
        {enviando ? 'Guardando…' : 'Aceptar y empezar'}
      </button>
    </div>
  )
}
