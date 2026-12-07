'use client'

import React from 'react'
import Link from 'next/link'
import { CalendarCheck, Download, FolderKanban, Radar, ListChecks } from 'lucide-react'
import { guardarComoPdf } from '@/lib/descargarDocumento'
import { informeAMarkdown, type InformeMensual } from '@/lib/informeMensualMembresia'

/**
 * El entregable mensual de la membresía, en una página: avance de proyectos,
 * postulaciones, convocatorias que encajan y qué le falta. Con botón para guardarlo en PDF.
 */

const TARJETA =
  'rounded-2xl border border-[#B08D57]/35 bg-[#1E5A7A] p-5 shadow-[0_1px_2px_rgba(20,5,10,0.28),0_8px_24px_-14px_rgba(20,5,10,0.55)]'

function fechaCorta(fecha: string): string {
  // Una fecha sola ("2027-02-28") se lee tal cual; una fecha con hora, en hora de Colombia.
  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(fecha)
  return new Date(fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: soloFecha ? 'UTC' : 'America/Bogota' })
}

export function InformeMensualVista({ informe }: { informe: InformeMensual }) {
  const titulo = `Informe del mes · ${fechaCorta(informe.desde)} al ${fechaCorta(informe.hasta)}`

  return (
    <div className="space-y-4">
      <section className={TARJETA}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C9A46B]/15 text-[#C9A46B]">
              <CalendarCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#F3E7DC]/45">
                Membresía {informe.nombreNivel} · {informe.cerrado ? 'mes cerrado' : 'al día de hoy'}
              </p>
              <h2 className="text-[17px] font-extrabold text-[#F3E7DC]">
                Del {fechaCorta(informe.desde)} al {fechaCorta(informe.hasta)}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => guardarComoPdf(titulo, informeAMarkdown(informe))}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C9A46B] px-4 py-2 text-[13px] font-bold text-[#153F55] hover:brightness-110"
          >
            <Download className="h-4 w-4" /> Guardar en PDF
          </button>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={TARJETA}>
          <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#F3E7DC]">
            <FolderKanban className="h-4 w-4 text-[#C9A46B]" /> Tus proyectos
          </h3>
          {informe.proyectos.length === 0 ? (
            <p className="mt-2 text-[13.5px] text-[#F3E7DC]/65">Todavía no has abierto un proyecto este mes.</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {informe.proyectos.map((p) => (
                <li key={p.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <Link href={`/mis-proyectos/${p.id}`} className="text-[14px] font-bold text-[#F3E7DC] hover:underline">
                      {p.nombre}
                    </Link>
                    <span className="shrink-0 text-[12.5px] font-bold text-[#C9A46B]">{p.porcentaje} %</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#153F55]">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#B08D57] to-[#C9A46B]" style={{ width: `${p.porcentaje}%` }} />
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-[#F3E7DC]/65">
                    {p.traido ? 'Proyecto traído ya hecho · ' : ''}
                    Postulaciones: {p.postulaciones} de {p.maxPostulaciones}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={TARJETA}>
          <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#F3E7DC]">
            <ListChecks className="h-4 w-4 text-[#C9A46B]" /> Qué te falta para postular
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

      <section className={TARJETA}>
        <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#F3E7DC]">
          <Radar className="h-4 w-4 text-[#C9A46B]" /> Convocatorias de Centinela que mejor encajan
        </h3>
        {informe.convocatorias.length === 0 ? (
          <p className="mt-2 text-[13.5px] text-[#F3E7DC]/65">
            {informe.proyectos.length === 0
              ? 'Cuando abras tu primer proyecto, aquí verás las convocatorias que mejor le encajan.'
              : 'Este mes no encontramos convocatorias abiertas que encajen con tus proyectos.'}
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#B08D57]/20">
            {informe.convocatorias.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#F3E7DC]">{c.nombre}</p>
                  <p className="text-[12px] text-[#F3E7DC]/55">
                    {c.entidad || 'Entidad por confirmar'}
                    {c.fechaCierre ? ` · Cierra el ${fechaCorta(c.fechaCierre)}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {c.nueva && (
                    <span className="rounded-full bg-[#C9A46B]/20 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#E0C08A]">
                      Nueva
                    </span>
                  )}
                  <span className="text-[13px] font-extrabold text-[#C9A46B]">{c.puntaje} %</span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[12px] text-[#F3E7DC]/50">
          El porcentaje es qué tanto encaja cada convocatoria con tus proyectos. Ábrelas en «Buscador de fondos» o «Ventajas del mes».
        </p>
      </section>
    </div>
  )
}
