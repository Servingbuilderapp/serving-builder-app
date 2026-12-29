import React from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { ETIQUETA_PASO, VERSION_CITA, fechaEnDias, fechaLarga, pasoGuardado, posibleFondo, tieneCita } from '@/lib/diagnosticoCita'
import { BotonesAvance, ResumenSemanal } from '@/components/admin/AvanceVenta'
import { revalidatePath } from 'next/cache'

export const dynamic = 'force-dynamic'

interface FilaDiagnostico {
  id: string
  created_at?: string | null
  nombre?: string | null
  empresa?: string | null
  email?: string | null
  whatsapp?: string | null
  tipo_proyecto?: string | null
  score_preparacion_convocatorias?: number | null
  plan_recomendado?: string | null
  resultado_completo?: unknown
  datos_formulario?: Record<string, string> | null
}

/** Siguiente paso, motivo y fecha: para saber a quién atender primero. */
function EtiquetaPaso({ datos }: { datos: Record<string, string> }) {
  const paso = pasoGuardado(datos)
  const { titulo, motivo } = ETIQUETA_PASO[paso]
  const color = paso === 'prioritaria' ? 'bg-[#B08D57] text-[#0E2B3B]' : tieneCita(paso) ? 'bg-[#153F55] text-white' : 'bg-[#0E2B3B]/10 text-[#0E2B3B]'
  return (
    <>
      <span className={`mb-1 inline-block whitespace-nowrap rounded-md px-2 py-1 ${color}`}>{titulo}</span>
      {motivo ? <span className="block font-medium text-[#0E2B3B]/70">{motivo}</span> : null}
      {posibleFondo(datos) ? <span className="block font-bold text-[#7A5A2E]">Posible Fondo Emprender</span> : null}
      {datos.seguimiento ? (
        <span className="block font-medium text-[#0E2B3B]/70">
          {datos.seguimientoHecho ? `Ya se le escribió el ${fechaLarga(datos.seguimientoHecho)}` : `Escribirle el ${fechaLarga(datos.seguimiento)}`}
        </span>
      ) : null}
    </>
  )
}

/** Quita a la persona de la lista de «Toca escribirles». No envía nada. */
async function yaLeEscribi(datos: FormData) {
  'use server'
  if (!(await esEquipoServing())) return
  const id = String(datos.get('id') || '')
  const { data } = await supabaseAdmin.from('diagnosticos').select('datos_formulario').eq('id', id).maybeSingle()
  if (!data) return
  await supabaseAdmin
    .from('diagnosticos')
    .update({ datos_formulario: { ...(data.datos_formulario as Record<string, string>), seguimientoHecho: fechaEnDias(0) } })
    .eq('id', id)
  revalidatePath('/admin/diagnosticos')
}

/** Diagnósticos gratuitos: quién lo hizo y qué le salió. Solo el equipo de Serving. */
export default async function AdminDiagnosticosPage() {
  if (!(await esEquipoServing())) redirect('/dashboard')

  const { data, error } = await supabaseAdmin.from('diagnosticos').select('*').order('created_at', { ascending: false }).limit(1000)

  const filas = ((data || []) as FilaDiagnostico[]).sort((a, b) =>
    String(b.created_at || '').localeCompare(String(a.created_at || '')),
  )

  const hoy = fechaEnDias(0)
  const porEscribir = filas
    .filter((f) => {
      const d = f.datos_formulario
      return d?.version === VERSION_CITA && d.seguimiento && d.seguimiento <= hoy && !d.seguimientoHecho
    })
    .sort((a, b) => a.datos_formulario!.seguimiento.localeCompare(b.datos_formulario!.seguimiento))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-color-base-content">Diagnósticos</h1>
        <p className="text-sm text-color-base-content/70 mt-1">
          Cada persona que hizo el diagnóstico gratuito, con su puntaje. Abre uno para ver el resultado completo.
        </p>
      </div>

      {error && (
        <p className="text-sm font-bold text-red-600">No se pudo cargar la lista: {error.message}</p>
      )}

      {!error && <ResumenSemanal filas={filas} hoy={hoy} />}

      {porEscribir.length > 0 && (
        <section className="rounded-2xl border border-[#B08D57] bg-[#FBF5EE] p-5 text-[#0E2B3B]">
          <h2 className="text-lg font-black">Toca escribirles</h2>
          <ul className="mt-2 divide-y divide-[#0E2B3B]/10">
            {porEscribir.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <Link href={`/admin/diagnosticos/${f.id}`} className="font-bold underline underline-offset-2">
                    {f.nombre}
                  </Link>{' '}
                  · {f.whatsapp} · {ETIQUETA_PASO[pasoGuardado(f.datos_formulario!)].motivo} · desde el{' '}
                  {fechaLarga(f.datos_formulario!.seguimiento)}
                </span>
                <form action={yaLeEscribi}>
                  <input type="hidden" name="id" value={f.id} />
                  <button type="submit" className="rounded-lg border border-[#0E2B3B]/30 bg-white px-4 py-2 font-bold">
                    Ya le escribí
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="overflow-x-auto rounded-2xl border border-color-base-200 bg-white text-[#0E2B3B]">
        <table className="w-full text-sm">
          <thead className="bg-color-base-200/60 text-left text-[11px] uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Quién</th>
              <th className="px-4 py-3">Correo / WhatsApp</th>
              <th className="px-4 py-3">Proyecto</th>
              <th className="px-4 py-3">Puntaje o siguiente paso</th>
              <th className="px-4 py-3">Avance</th>
              <th className="px-4 py-3">Resultado</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-[#0E2B3B]/60">
                  Todavía no hay diagnósticos.
                </td>
              </tr>
            )}
            {filas.map((f) => (
              <tr key={f.id} className="border-t border-color-base-200 align-top">
                <td className="px-4 py-3 whitespace-nowrap">
                  {f.created_at ? new Date(f.created_at).toLocaleDateString('es-CO') : '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="font-bold">{f.nombre || '—'}</div>
                  <div className="text-xs text-[#0E2B3B]/60">{f.empresa || ''}</div>
                </td>
                <td className="px-4 py-3 text-xs">
                  <div>{f.email || '—'}</div>
                  <div className="text-[#0E2B3B]/60">{f.whatsapp || ''}</div>
                </td>
                <td className="px-4 py-3">{f.tipo_proyecto || '—'}</td>
                <td className="px-4 py-3 font-black text-color-primary">
                  {f.datos_formulario?.version === VERSION_CITA ? (
                    <span className="text-xs">
                      <EtiquetaPaso datos={f.datos_formulario} />
                      <span className="block font-medium text-[#0E2B3B]/70">Urgencia: {f.datos_formulario.urgencia}</span>
                      {f.datos_formulario.decision ? (
                        <span className="block font-medium text-[#0E2B3B]/70">Decide: {f.datos_formulario.decision}</span>
                      ) : null}
                    </span>
                  ) : (
                    <>
                      {f.score_preparacion_convocatorias ?? '—'}
                      {f.score_preparacion_convocatorias != null ? '%' : ''}
                    </>
                  )}
                </td>
                <td className="px-4 py-3">
                  {f.datos_formulario?.version === VERSION_CITA ? <BotonesAvance id={f.id} datos={f.datos_formulario} /> : '—'}
                </td>
                <td className="px-4 py-3">
                  {f.resultado_completo || f.datos_formulario?.version === VERSION_CITA ? (
                    <Link href={`/admin/diagnosticos/${f.id}`} className="text-xs font-black uppercase text-color-primary hover:underline">
                      Ver completo
                    </Link>
                  ) : (
                    <span className="text-xs text-[#0E2B3B]/50">No guardado (anterior)</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
