'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SITIO_PUBLICO } from '@/lib/sitio'
import { diasRestantes } from '@/lib/cortesias'
import { DIAS_LABORATORIO } from '@/lib/laboratorio'
import type { EstadoLaboratorio } from '@/lib/candidatosLaboratorio'

const SOMBRA = 'shadow-[0_1px_2px_rgba(20,5,10,0.28),0_8px_24px_-14px_rgba(20,5,10,0.55)]'
const TARJETA = `rounded-2xl border border-[#B08D57]/35 bg-[#1E5A7A] ${SOMBRA}`

function fecha(f: string | null) {
  return f ? new Date(f).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}

export function LaboratorioClient({ estado }: { estado: EstadoLaboratorio }) {
  const router = useRouter()
  const [enviando, setEnviando] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [entrega, setEntrega] = useState<{ correo: string; nombre: string; password: string | null } | null>(null)
  const sinCupo = estado.usadosQuincena >= estado.cupos

  async function invitar(diagnosticoId: string) {
    setEnviando(diagnosticoId)
    setMensaje('')
    setEntrega(null)
    try {
      const res = await fetch('/api/admin/laboratorio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagnosticoId }),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(datos?.error || 'No se pudo invitar.')
      setEntrega({ correo: datos.correo, nombre: datos.nombre || '', password: datos.password || null })
      window.scrollTo({ top: 0, behavior: 'smooth' })
      router.refresh()
    } catch (err) {
      setMensaje(err instanceof Error ? err.message : 'No se pudo invitar.')
    } finally {
      setEnviando(null)
    }
  }

  const textoWhatsapp = entrega
    ? `Hola ${entrega.nombre.split(' ')[0]}, tu proyecto fue elegido para el Laboratorio de Serving: lo estructuramos sin costo. Son ${DIAS_LABORATORIO} días de búsqueda de convocatorias y postulamos tu proyecto a una convocatoria. Entra aquí: ${SITIO_PUBLICO}/login\nCorreo: ${entrega.correo}\n${entrega.password ? 'Clave temporal: ' + entrega.password : 'Entra con la clave que ya tienes (si no la recuerdas, usa "Olvidé mi contraseña").'}\nAl entrar lee y acepta las condiciones.`
    : ''

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <span className={`rounded-full border px-3 py-1 text-[12.5px] font-semibold ${sinCupo ? 'border-[#E08A72]/60 text-[#F6CFC4]' : 'border-[#B08D57]/40 text-[#F3E7DC]'} bg-[#1E5A7A]`}>
          Quincena {estado.quincena}: {estado.usadosQuincena} de {estado.cupos} cupos usados
        </span>
        <span className="rounded-full border border-[#B08D57]/40 bg-[#1E5A7A] px-3 py-1 text-[12.5px] font-semibold text-[#F3E7DC]">
          {estado.participantes.length} participantes en total
        </span>
      </div>

      {mensaje && <p className="rounded-xl bg-[#7A2B2B]/40 p-3 text-[13px] font-semibold text-[#F3E7DC]">{mensaje}</p>}

      {entrega && (
        <div className={`rounded-2xl border border-[#C9A46B]/50 bg-[#153F55] p-4 ${SOMBRA}`}>
          <p className="text-[14px] font-extrabold text-[#E0B868]">Copia este mensaje y mándalo por WhatsApp:</p>
          <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/25 p-3 text-[13px] text-[#F3E7DC]">{textoWhatsapp}</pre>
          <p className="mt-2 text-[12px] text-[#F3E7DC]/55">La clave solo se muestra ahora. Si se pierde, genera una nueva desde «Cortesías».</p>
        </div>
      )}

      <section className={`overflow-x-auto ${TARJETA}`}>
        <h2 className="px-4 pt-4 text-[15px] font-extrabold text-[#F3E7DC]">Candidatos</h2>
        <p className="px-4 pt-1 text-[12.5px] text-[#F3E7DC]/55">
          Ordenados por viabilidad. Tú escoges a quién invitar.
        </p>
        <table className="mt-2 w-full text-left text-[13px] text-[#F3E7DC]">
          <thead className="text-[11px] uppercase tracking-wider text-[#F3E7DC]/50">
            <tr>
              <th className="p-3">Persona y proyecto</th><th className="p-3">Viabilidad</th><th className="p-3">Sector</th><th className="p-3">Convocatoria que le encaja</th><th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {estado.candidatos.length === 0 && (
              <tr><td colSpan={5} className="p-4 text-[#F3E7DC]/55">Por ahora no hay diagnósticos que cumplan las condiciones.</td></tr>
            )}
            {estado.candidatos.map((c) => (
              <tr key={c.diagnosticoId} className="border-t border-white/10 align-top">
                <td className="p-3">
                  <div className="font-bold">{c.proyecto}</div>
                  <div className="text-[12px] text-[#F3E7DC]/55">{c.nombre} · {c.correo} · diagnóstico del {fecha(c.fecha)}</div>
                </td>
                <td className="p-3 font-bold text-[#C9A46B]">{c.viabilidad} %</td>
                <td className="p-3">{c.sector}{c.sectorLleno && <div className="text-[11.5px] font-bold text-[#F6CFC4]">Ya hay 2 de este sector</div>}</td>
                <td className="p-3"><div>{c.convocatoria}</div><div className="text-[12px] text-[#F3E7DC]/55">{c.estadoVeredicto}</div></td>
                <td className="p-3 whitespace-nowrap">
                  <button
                    type="button"
                    disabled={sinCupo || c.sectorLleno || enviando !== null}
                    onClick={() => invitar(c.diagnosticoId)}
                    className="rounded-lg bg-[#C9A46B] px-3 py-1.5 text-[12.5px] font-bold text-[#153F55] disabled:opacity-40"
                  >
                    {enviando === c.diagnosticoId ? 'Invitando…' : 'Invitar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`overflow-x-auto ${TARJETA}`}>
        <h2 className="px-4 pt-4 text-[15px] font-extrabold text-[#F3E7DC]">Participantes</h2>
        <table className="mt-2 w-full text-left text-[13px] text-[#F3E7DC]">
          <thead className="text-[11px] uppercase tracking-wider text-[#F3E7DC]/50">
            <tr><th className="p-3">Persona</th><th className="p-3">Sector</th><th className="p-3">Invitada</th><th className="p-3">Aceptó</th><th className="p-3">Días</th><th className="p-3">Estado</th></tr>
          </thead>
          <tbody>
            {estado.participantes.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-[#F3E7DC]/55">Todavía no hay participantes.</td></tr>
            )}
            {estado.participantes.map((p) => {
              const restan = diasRestantes(p.vence_en)
              return (
                <tr key={p.id} className="border-t border-white/10 align-top">
                  <td className="p-3"><div className="font-bold">{p.iniciativa || p.nombre}</div><div className="text-[12px] text-[#F3E7DC]/55">{p.nombre} · {p.correo}</div></td>
                  <td className="p-3">{p.sector}</td>
                  <td className="p-3">{fecha(p.created_at)}</td>
                  <td className="p-3">{p.acepto_en ? fecha(p.acepto_en) : 'Falta'}</td>
                  <td className="p-3">{p.inicia_en ? (restan === 0 ? 'Terminó' : `${restan} restantes`) : `Sin iniciar (${p.dias})`}</td>
                  <td className="p-3">{p.estado}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="px-4 pb-4 text-[12px] text-[#F3E7DC]/50">El estado y la clave se manejan desde «Cortesías», como cualquier cortesía.</p>
      </section>
    </div>
  )
}
