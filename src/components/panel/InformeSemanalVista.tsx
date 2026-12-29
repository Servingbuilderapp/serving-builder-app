'use client'

import React from 'react'
import Link from 'next/link'
import { CalendarClock, Download, ListChecks, Target, Send, Hourglass } from 'lucide-react'
import { guardarComoPdf } from '@/lib/descargarDocumento'
import { informeSemanalAMarkdown, TEXTO_ELECCION, type InformeSemanal } from '@/lib/informeSemanalEstructuracion'

/**
 * El informe semanal de la estructuración, en una página: avance, convocatorias,
 * postulaciones frente al cupo, días de plan y qué le falta hacer. Con botón de PDF.
 */

const TARJETA =
  'rounded-2xl border border-[#B08D57]/35 bg-[#1E5A7A] p-5 shadow-[0_1px_2px_rgba(20,5,10,0.28),0_8px_24px_-14px_rgba(20,5,10,0.55)]'

const COLOR_ELECCION: Record<string, string> = {
  elegida: 'bg-[#5FBF8F]/20 text-[#BFEBD3]',
  en_espera: 'bg-[#C9A46B]/20 text-[#F3E0BE]',
  descartada: 'bg-[#F3E7DC]/10 text-[#F3E7DC]/60',
  sin_decidir: 'bg-[#E08A72]/20 text-[#F6CFC4]',
}

function fechaCorta(fecha: string, conAnio = false): string {
  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(fecha)
  return new Date(fecha).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
    ...(conAnio ? { year: 'numeric' } : {}),
    timeZone: soloFecha ? 'UTC' : 'America/Bogota',
  })
}

function Dato({ valor, texto }: { valor: number | string; texto: string }) {
  return (
    <div className="rounded-xl bg-[#153F55]/70 px-3 py-2 text-center">
      <div className="text-[18px] font-extrabold text-[#C9A46B]">{valor}</div>
      <div className="text-[11px] text-[#F3E7DC]/60">{texto}</div>
    </div>
  )
}

export function InformeSemanalVista({ informe, proyectoParam }: { informe: InformeSemanal; proyectoParam?: string }) {
  const titulo = `Informe de la semana · ${informe.nombreProyecto}`
  const q = proyectoParam ? `?proyecto=${proyectoParam}` : ''
  const { estructuracion: e, convocatorias: c, postulaciones: p, plan } = informe

  return (
    <div className="space-y-4">
      <section className={TARJETA}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C9A46B]/15 text-[#C9A46B]">
              <CalendarClock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#F3E7DC]/45">
                {informe.nombrePlan} · semana del {fechaCorta(informe.desde)} al {fechaCorta(informe.hasta)}
              </p>
              <h2 className="text-[17px] font-extrabold text-[#F3E7DC]">{informe.nombreProyecto}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => guardarComoPdf(titulo, informeSemanalAMarkdown(informe))}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C9A46B] px-4 py-2 text-[13px] font-bold text-[#153F55] hover:brightness-110"
          >
            <Download className="h-4 w-4" /> Guardar en PDF
          </button>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={TARJETA}>
          <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#F3E7DC]">
            <ListChecks className="h-4 w-4 text-[#C9A46B]" /> Tu estructuración
          </h3>
          <div className="mt-3 flex items-baseline justify-between gap-3">
            <p className="text-[13.5px] text-[#F3E7DC]/80">
              {e.terminada ? 'Terminada.' : <>Vamos en: <strong className="text-[#F3E7DC]">{e.pasoActual || 'por iniciar'}</strong></>}
            </p>
            <span className="shrink-0 text-[13px] font-bold text-[#C9A46B]">{e.porcentaje} %</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#153F55]">
            <div className="h-full rounded-full bg-gradient-to-r from-[#B08D57] to-[#C9A46B]" style={{ width: `${e.porcentaje}%` }} />
          </div>
          {e.pasosTotales > 0 && (
            <p className="mt-1.5 text-[12px] text-[#F3E7DC]/55">
              {e.pasosHechos} de {e.pasosTotales} pasos hechos ·{' '}
              <Link href={`/mi-proyecto${q}`} className="underline">Ver el detalle</Link>
            </p>
          )}
        </section>

        <section className={TARJETA}>
          <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#F3E7DC]">
            <Hourglass className="h-4 w-4 text-[#C9A46B]" /> Postulaciones y plan
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Dato valor={p.cupoSemanal === null ? p.estaSemana : `${p.estaSemana} de ${p.cupoSemanal}`} texto="postulaciones esta semana" />
            <Dato valor={p.limiteTotal === null ? p.total : `${p.total} de ${p.limiteTotal}`} texto="postulaciones en total" />
            {!plan.sinDuracion && (
              <Dato valor={plan.diasRestantes} texto={plan.diasRestantes === 1 ? 'día de plan' : 'días de plan'} />
            )}
          </div>
          <p className="mt-2 text-[12px] text-[#F3E7DC]/55">{plan.sinDuracion ? 'Tu plan termina cuando se completan tus postulaciones.' : `Tu plan termina el ${fechaCorta(plan.fin, true)}.`}</p>
        </section>
      </div>

      <section className={TARJETA}>
        <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#F3E7DC]">
          <Target className="h-4 w-4 text-[#C9A46B]" /> Convocatorias
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Dato valor={c.aceptadas} texto="aceptadas" />
          <Dato valor={c.enEspera} texto="en espera" />
          <Dato valor={c.descartadas} texto="descartadas" />
          <Dato valor={c.sinDecidir} texto="por decidir" />
        </div>
        <p className="mt-4 text-[13px] font-bold text-[#F3E7DC]">
          {c.totalNuevasEstaSemana === 0
            ? 'Esta semana no te llegaron convocatorias nuevas.'
            : c.totalNuevasEstaSemana === 1
              ? 'Esta semana te llegó 1 convocatoria:'
              : `Esta semana te llegaron ${c.totalNuevasEstaSemana} convocatorias${c.totalNuevasEstaSemana > c.nuevasEstaSemana.length ? `. Estas son ${c.nuevasEstaSemana.length}:` : ':'}`}
        </p>
        {c.nuevasEstaSemana.length > 0 && (
          <ul className="mt-2 divide-y divide-[#B08D57]/20">
            {c.nuevasEstaSemana.map((x) => (
              <li key={x.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#F3E7DC]">{x.nombre}</p>
                  <p className="text-[12px] text-[#F3E7DC]/55">
                    {x.entidad || 'Entidad por confirmar'}
                    {x.fechaCierre ? ` · Cierra el ${fechaCorta(x.fechaCierre, true)}` : ''}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${COLOR_ELECCION[x.eleccion]}`}>
                  {TEXTO_ELECCION[x.eleccion]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={TARJETA}>
        <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#F3E7DC]">
          <Send className="h-4 w-4 text-[#C9A46B]" /> Qué te falta hacer
        </h3>
        <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-[#F3E7DC]/80">
          {informe.queLeFalta.map((f, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-[#C9A46B]">•</span>
              {f}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
