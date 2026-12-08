import React from 'react'
import { HeartHandshake } from 'lucide-react'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { NOMBRE_ESTADO_POSTGANE, formatoUsd, ACOMPANAMIENTO_POSTGANE } from '@/lib/acompanamientoPostGane'
import type { AcompanamientoPostGane } from '@/lib/ofertaPostGane'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const pesos = (v: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v)
const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Bogota' }) : '—'

/** AYUDA DESPUÉS DE GANAR — el equipo ve todas las ofertas y acompañamientos. Todo corre solo. */
export default async function AdminAyudaPostGanePage() {
  const { data, error } = await supabaseAdmin
    .from('acompanamientos_postgane')
    .select('*')
    .order('ofrecida_en', { ascending: false })
    .limit(500)
  const filas = (data || []) as AcompanamientoPostGane[]
  const meses = ACOMPANAMIENTO_POSTGANE.mesesDuracion

  return (
    <div className="min-h-full bg-[#1A4D68] px-4 py-6 lg:px-6 text-[#F3E7DC]">
      <header className="mb-5">
        <h1 className="flex items-center gap-2 text-[19px] font-extrabold tracking-tight">
          <HeartHandshake className="h-5 w-5 text-[#C9A46B]" />
          Ayuda después de ganar
        </h1>
        <p className="mt-1 max-w-3xl text-[13.5px] leading-relaxed text-[#F3E7DC]/60">
          Funciona solo: cuando registras una postulación como adjudicada con su monto, la oferta le llega al cliente. Él la acepta y
          paga cada mes con Bold. Si un mes no paga, se detiene. A ti te llega un correo en cada paso.
        </p>
      </header>
      {error ? (
        <p className="rounded-xl bg-[#153F55] p-4 text-sm">
          Falta crear las tablas en Supabase (archivo supabase_migration_acompanamiento_postgane.sql).
        </p>
      ) : filas.length === 0 ? (
        <p className="rounded-xl bg-[#153F55] p-4 text-sm text-[#F3E7DC]/70">Todavía no hay ofertas.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#B08D57]/35 bg-[#1E5A7A]">
          <table className="w-full text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-wider text-[#F3E7DC]/50">
              <tr>
                <th className="px-4 py-3">Cliente y convocatoria</th>
                <th className="px-4 py-3">Ganó</th>
                <th className="px-4 py-3">Al mes</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Pagados</th>
                <th className="px-4 py-3">Próxima fecha</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id} className="border-t border-[#F3E7DC]/10">
                  <td className="px-4 py-3">
                    <a href={`/ayuda-despues-de-ganar?proyecto=${f.proyecto_id}`} className="font-bold hover:underline">
                      {f.nombre || f.correo || 'Cliente'}
                    </a>
                    <div className="text-xs text-[#F3E7DC]/60">
                      {f.convocatoria_nombre || 'Convocatoria'} · {f.exterior ? 'exterior (USD)' : 'Colombia (pesos + IVA)'}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {pesos(Number(f.monto_ganado_cop))}
                    <div className="text-xs text-[#F3E7DC]/60">{formatoUsd(Number(f.usd_ganados))}</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-[#C9A46B]">{f.mensual_usd ? formatoUsd(Number(f.mensual_usd)) : '—'}</td>
                  <td className="px-4 py-3">{NOMBRE_ESTADO_POSTGANE[f.estado] || f.estado}</td>
                  <td className="px-4 py-3">{f.meses_pagados} de {meses}</td>
                  <td className="px-4 py-3">
                    {f.estado === 'ofrecida' || f.estado === 'aceptada'
                      ? `aceptar/pagar antes del ${fecha(f.vence_oferta_en)}`
                      : f.estado === 'activa'
                        ? fecha(f.proximo_pago_en)
                        : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
