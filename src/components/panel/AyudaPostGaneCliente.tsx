'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BotonPagoBold } from '@/components/pagos/BotonPagoBold'
import {
  ACOMPANAMIENTO_POSTGANE,
  NOMBRE_ESTADO_POSTGANE,
  condicionesPostGane,
  formatoUsd,
} from '@/lib/acompanamientoPostGane'
import type { AcompanamientoPostGane, PagoPostGane } from '@/lib/ofertaPostGane'

const pesos = (v: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v)
const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' }) : '—'

function Oferta({ o, pagos, soloLectura }: { o: AcompanamientoPostGane; pagos: PagoPostGane[]; soloLectura: boolean }) {
  const router = useRouter()
  const [acepto, setAcepto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const meses = ACOMPANAMIENTO_POSTGANE.mesesDuracion
  const mensual = Number(o.mensual_usd || 0)
  const pendiente = pagos.find((p) => p.mes === o.meses_pagados + 1 && p.estado === 'pendiente')
  const puedePagar = !soloLectura && (o.estado === 'aceptada' || o.estado === 'activa') && !!pendiente

  async function aceptar() {
    setEnviando(true)
    setError('')
    try {
      const r = await fetch('/api/postgane/aceptar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acompanamientoId: o.id, acepta: true }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'No se pudo aceptar')
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo aceptar')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="max-w-3xl rounded-2xl border border-[#B08D57]/35 bg-[#1E5A7A] p-5 text-[#F3E7DC] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-black uppercase tracking-wider text-[#B08D57]">
            {o.convocatoria_nombre || 'Convocatoria ganada'}
          </div>
          <div className="mt-1 text-[13.5px] text-[#F3E7DC]/75">
            Ganaste {pesos(Number(o.monto_ganado_cop))}, unos {formatoUsd(Number(o.usd_ganados))} con la TRM del {fecha(o.ofrecida_en)}.
          </div>
        </div>
        <span className="rounded-full border border-[#C9A46B]/50 px-3 py-1 text-xs font-bold text-[#C9A46B]">
          {NOMBRE_ESTADO_POSTGANE[o.estado]}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[#153F55] p-3">
          <div className="text-[11px] uppercase tracking-wider text-[#F3E7DC]/50">Valor al mes</div>
          <div className="text-xl font-extrabold text-[#C9A46B]">{formatoUsd(mensual)}</div>
        </div>
        <div className="rounded-xl bg-[#153F55] p-3">
          <div className="text-[11px] uppercase tracking-wider text-[#F3E7DC]/50">Duración</div>
          <div className="text-xl font-extrabold">{meses} meses</div>
        </div>
        <div className="rounded-xl bg-[#153F55] p-3">
          <div className="text-[11px] uppercase tracking-wider text-[#F3E7DC]/50">
            {o.estado === 'ofrecida' ? 'Aceptar hasta' : 'Meses pagados'}
          </div>
          <div className="text-xl font-extrabold">
            {o.estado === 'ofrecida' ? fecha(o.vence_oferta_en) : `${o.meses_pagados} de ${meses}`}
          </div>
        </div>
      </div>

      {o.estado === 'ofrecida' && (
        <>
          <ul className="space-y-2 text-[13.5px] text-[#F3E7DC]/80">
            {condicionesPostGane({ mensualUsd: mensual, exterior: o.exterior }).map((t) => (
              <li key={t}>• {t}</li>
            ))}
          </ul>
          {soloLectura ? (
            <p className="text-xs text-[#F3E7DC]/60">Vista del equipo: solo el cliente puede aceptar.</p>
          ) : (
            <div className="space-y-3">
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
                He leído y acepto estas condiciones.
              </label>
              <button
                onClick={aceptar}
                disabled={!acepto || enviando}
                className="rounded-xl bg-[#C9A46B] px-5 py-2.5 text-sm font-bold text-[#153F55] disabled:opacity-40"
              >
                {enviando ? 'Guardando…' : 'Aceptar y pasar al primer pago'}
              </button>
            </div>
          )}
        </>
      )}

      {(o.estado === 'aceptada' || o.estado === 'activa') && (
        <div className="rounded-xl bg-[#153F55] p-4 space-y-2 text-[13.5px]">
          {pendiente ? (
            <>
              <p>
                <strong>Pago del mes {pendiente.mes} de {meses}.</strong> Págalo antes del {fecha(pendiente.vence_en)}.
                {o.exterior
                  ? ` Valor: ${formatoUsd(mensual)}, sin IVA.`
                  : ' El valor en pesos sale con la TRM de hoy, más IVA; lo ves al abrir el pago.'}
              </p>
              {puedePagar ? (
                <BotonPagoBold endpoint="/api/postgane/pagar" campoId="acompanamientoId" id={o.id} texto="Pagar este mes" />
              ) : (
                <p className="text-xs text-[#F3E7DC]/60">Vista del equipo: el pago lo hace el cliente.</p>
              )}
            </>
          ) : (
            <p>
              Estás al día. Próximo pago: <strong>{fecha(o.proximo_pago_en)}</strong>. Cinco días antes te llega el enlace por correo y
              aparece aquí.
            </p>
          )}
        </div>
      )}

      {o.estado === 'detenida' && (
        <p className="text-[13.5px] text-[#F3E7DC]/80">
          El acompañamiento se detuvo porque un pago no llegó a tiempo. Si quieres retomarlo, escríbenos.
        </p>
      )}
      {o.estado === 'vencida' && (
        <p className="text-[13.5px] text-[#F3E7DC]/80">El plazo de 30 días para empezar esta oferta ya pasó.</p>
      )}

      {pagos.some((p) => p.estado === 'pagado') && (
        <div className="text-xs text-[#F3E7DC]/60">
          Pagos recibidos:{' '}
          {pagos
            .filter((p) => p.estado === 'pagado')
            .map((p) => `mes ${p.mes} (${fecha(p.pagado_en)})`)
            .join(' · ')}
        </div>
      )}
      {error && <p className="text-sm text-red-300">{error}</p>}
    </section>
  )
}

export function AyudaPostGaneCliente({
  ofertas,
  pagos,
  soloLectura,
}: {
  ofertas: AcompanamientoPostGane[]
  pagos: PagoPostGane[]
  soloLectura: boolean
}) {
  if (!ofertas.length) {
    return (
      <section className="max-w-3xl rounded-2xl border border-[#B08D57]/35 bg-[#1E5A7A] p-5 text-[13.5px] text-[#F3E7DC]/80">
        Todavía no hay una oferta para ti. Aparece aquí sola, y te llega por correo, cuando registramos que tu proyecto ganó USD
        200.000 o más.
      </section>
    )
  }
  return (
    <div className="space-y-5">
      {ofertas.map((o) => (
        <Oferta key={o.id} o={o} pagos={pagos.filter((p) => p.acompanamiento_id === o.id)} soloLectura={soloLectura} />
      ))}
    </div>
  )
}
