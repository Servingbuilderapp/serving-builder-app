'use client'

import React, { useEffect, useState } from 'react'
import { CheckCircle2, AlertTriangle, HelpCircle, ShieldCheck, Lightbulb, Loader2, Search } from 'lucide-react'
import type { EstadoElegibilidad } from '@/lib/elegibilidad'
import type { VeredictoAntesDePagar as Veredicto } from '@/lib/veredictoAntesDePagar'

/**
 * «¿Puedes postular?» — el veredicto de elegibilidad que el cliente ve en su diagnóstico,
 * ANTES de pagar, con sugerencias para subir su elegibilidad. Lo calcula
 * /api/diagnostico-v2/elegibilidad (sin IA). Si algo falla, el bloque no se muestra:
 * el diagnóstico sigue completo.
 */

const SELLO: Record<EstadoElegibilidad, { clase: string; Icono: typeof CheckCircle2 }> = {
  elegible: { clase: 'bg-[#2F7D5B]/20 border-[#5FBF8F]/60 text-[#BFEBD3]', Icono: CheckCircle2 },
  con_evidencia: { clase: 'bg-[#C9A46B]/20 border-[#C9A46B]/70 text-[#F3E0BE]', Icono: ShieldCheck },
  por_confirmar: { clase: 'bg-[#F3E7DC]/10 border-[#F3E7DC]/40 text-[#F3E7DC]', Icono: HelpCircle },
  falta: { clase: 'bg-[#B5523B]/20 border-[#E08A72]/60 text-[#F6CFC4]', Icono: AlertTriangle },
}

function fechaCorta(fecha: string | null): string | null {
  if (!fecha) return null
  const f = new Date(fecha)
  if (Number.isNaN(f.getTime())) return null
  return f.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function VeredictoAntesDePagar({
  codigo,
  email,
  veredictoInicial,
}: {
  codigo?: string
  email?: string
  /** Solo para mostrar un ejemplo sin llamar al servidor. */
  veredictoInicial?: Veredicto
}) {
  const [veredicto, setVeredicto] = useState<Veredicto | null>(veredictoInicial || null)
  const [cargando, setCargando] = useState(!veredictoInicial && Boolean(codigo && email))

  useEffect(() => {
    if (veredictoInicial || !codigo || !email) return
    let vigente = true
    fetch('/api/diagnostico-v2/elegibilidad', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo, email }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Veredicto | null) => {
        if (vigente) setVeredicto(d)
      })
      .catch(() => {
        if (vigente) setVeredicto(null)
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })
    return () => {
      vigente = false
    }
  }, [codigo, email, veredictoInicial])

  if (cargando) {
    return (
      <div className="p-6 rounded-3xl bg-[#153F55] border-2 border-[#B08D57]/70 flex items-center gap-3 text-sm text-[#F3E7DC]/80">
        <Loader2 className="h-5 w-5 animate-spin text-[#C9A46B]" />
        Revisando si tu proyecto puede postular a las convocatorias abiertas…
      </div>
    )
  }
  if (!veredicto) return null

  const sello = veredicto.estado ? SELLO[veredicto.estado] : null

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#153F55] border-2 border-[#B08D57]/70 space-y-6">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C9A46B] mb-2">
          ¿Puedes postular? · Antes de pagar
        </div>
        <div className="flex items-start gap-3">
          {sello ? (
            <sello.Icono className="h-7 w-7 shrink-0 text-[#C9A46B] mt-0.5" />
          ) : (
            <Search className="h-7 w-7 shrink-0 text-[#C9A46B] mt-0.5" />
          )}
          <div>
            <h5 className="text-xl md:text-2xl font-black text-[#F3E7DC]">{veredicto.titular}</h5>
            <p className="mt-2 text-sm text-[#F3E7DC]/80 leading-relaxed">{veredicto.explicacion}</p>
          </div>
        </div>
      </div>

      {veredicto.convocatorias.length > 0 && (
        <div className="space-y-4">
          {veredicto.convocatorias.map((c) => {
            const s = SELLO[c.veredicto.estado]
            const cierre = fechaCorta(c.fechaCierre)
            return (
              <div key={c.id} className="rounded-2xl border border-[#B08D57]/35 bg-[#1E5A7A] p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#F3E7DC] leading-snug">{c.nombre}</div>
                    <div className="text-xs text-[#F3E7DC]/65 mt-0.5">
                      {c.entidad || 'Entidad por confirmar'}
                      {cierre ? ` · Cierra el ${cierre}` : ''}
                      {` · Encaje ${c.puntaje} %`}
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${s.clase}`}
                  >
                    <s.Icono className="h-3.5 w-3.5" />
                    {c.veredicto.etiqueta}
                  </span>
                </div>

                {c.veredicto.razones.length > 0 && (
                  <ul className="space-y-1 text-xs text-[#F3E7DC]/80 leading-relaxed">
                    {c.veredicto.razones.map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                )}

                {c.sugerencias.length > 0 && (
                  <div className="rounded-xl bg-[#153F55]/70 border border-[#C9A46B]/30 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C9A46B]">
                      <Lightbulb className="h-3.5 w-3.5" /> Cómo subir tu elegibilidad aquí
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-[#F3E7DC] leading-relaxed">
                      {c.sugerencias.map((sg, i) => (
                        <li key={i}>• {sg}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {veredicto.sugerenciasGenerales.length > 0 && (
        <div className="rounded-2xl border border-[#C9A46B]/40 bg-[#0E2B3B]/60 p-5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#F3E7DC]">
            <Lightbulb className="h-4 w-4 text-[#C9A46B]" /> Para subir tu elegibilidad en cualquier convocatoria
          </div>
          <ul className="mt-2 space-y-1.5 text-sm text-[#F3E7DC]/85 leading-relaxed">
            {veredicto.sugerenciasGenerales.map((sg, i) => (
              <li key={i}>• {sg}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-xs text-[#F3E7DC]/60 leading-relaxed">
        Es una primera revisión automática con lo que nos contaste en el diagnóstico, frente a {veredicto.totalAbiertas}{' '}
        convocatorias abiertas de nuestra biblioteca. Si eliges un plan, la revisamos contigo, convocatoria por convocatoria,
        antes de postular.
      </p>
    </div>
  )
}
