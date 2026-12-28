'use client'

import React, { useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { MapaGeneral, PreguntasPortada, ServiciosPortada } from '@/components/landing/MapaYPreguntas'
import { recordarAliadoDelEnlace } from '@/lib/aliadoRecordado'

/**
 * Portada centrada en la oferta (aprobada por el dueño el 28 dic 2026).
 * Formato de toda oferta: ayudamos a (cliente) a conseguir (resultado) en (plazo) gracias a (razón para creer).
 * Un solo camino: hacer el diagnóstico.
 */

const RELIEVE_BOTON =
  'shadow-lg shadow-black/30 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:shadow-md transition-all duration-200'

const FICHA = [
  ['Problema', 'Las familias de la vereda pierden parte de su cosecha por falta de energía para conservarla.'],
  ['Objetivo general', 'Instalar un centro de acopio con refrigeración solar para 60 familias.'],
  ['Presupuesto', 'Detallado por actividad, para 12 meses.'],
]

const CONVOCATORIAS = [
  ['Energía para comunidades rurales', 'Cooperación internacional'],
  ['Innovación en el campo', 'Fondo público'],
  ['Alimentación sostenible', 'Fundación privada'],
]

const PASOS = [
  ['Haces tu diagnóstico', 'Nos cuentas qué te está frenando y lo esencial de tu proyecto.'],
  ['Eliges tu cita', 'Subes el documento que tengas y escoges el día. La reunión es virtual.'],
  ['Lo ves en vivo', 'Estructuramos tu proyecto frente a ti y revisamos las convocatorias abiertas que pueden servirte.'],
]

function BotonDiagnostico() {
  return (
    <Link
      href="/diagnostico"
      className={`inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-b from-[#D8B67E] to-[#B08D57] px-8 text-lg font-extrabold text-[#0E2B3B] sm:w-auto ${RELIEVE_BOTON}`}
    >
      Hacer mi diagnóstico
      <ArrowRight className="h-5 w-5 shrink-0" />
    </Link>
  )
}

/** Muestra de lo que la persona ve en la cita. Es un ejemplo y así lo dice. */
function EjemploCita() {
  return (
    <figure className="mx-auto w-full max-w-md lg:max-w-none">
      <div className="rounded-2xl bg-[#FBF5EE] p-6 text-[#12394D] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] md:p-7">
        <p className="text-sm font-semibold text-[#7A5A2E]">Tu proyecto estructurado</p>
        <p className="mt-1 text-xl font-extrabold leading-snug">Centro de acopio solar</p>
        <dl className="mt-4 space-y-3">
          {FICHA.map(([titulo, texto]) => (
            <div key={titulo}>
              <dt className="text-sm font-bold">{titulo}</dt>
              <dd className="text-[15px] leading-snug text-[#12394D]/85">{texto}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative -mt-3 ml-5 rounded-2xl border border-[#C9A46B]/50 bg-[#1E5A7A] p-5 shadow-[0_24px_48px_-18px_rgba(0,0,0,0.65)] sm:ml-10">
        <p className="text-sm font-semibold text-[#E3C795]">Convocatorias abiertas para ti</p>
        <ul className="mt-2 divide-y divide-[#F3E7DC]/15">
          {CONVOCATORIAS.map(([nombre, tipo]) => (
            <li key={nombre} className="py-2">
              <span className="block text-[15px] font-bold leading-snug">{nombre}</span>
              <span className="text-sm text-[#F3E7DC]/80">{tipo}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-3 text-right text-sm text-[#F3E7DC]/75">Ejemplo de lo que verás en tu cita</figcaption>
    </figure>
  )
}

export function PortadaOferta() {
  useEffect(recordarAliadoDelEnlace, [])

  return (
    <>
      <section id="inicio" className="relative overflow-hidden bg-gradient-to-br from-[#0E2B3B] via-[#153F55] to-[#1A4D68]">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 py-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-8 lg:py-20">
          <div>
            <h1 className="text-balance font-extrabold tracking-tight">
              <span className="block text-5xl leading-none text-[#E3C795] md:text-6xl">Trae tu idea.</span>
              <span className="mt-4 block text-[1.7rem] leading-tight md:text-4xl md:leading-[1.15]">
                En una sola cita verás tu proyecto estructurado y las convocatorias abiertas para financiarlo.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#F3E7DC]/90">
              Ayudamos a emprendedores, empresas y fundaciones a conseguir su proyecto estructurado y las convocatorias
              abiertas a las que pueden postular, en una sola cita, gracias a que lo hacemos en vivo, frente a ti.
            </p>
            <div className="mt-8">
              <BotonDiagnostico />
              <p className="mt-3 text-[15px] text-[#F3E7DC]/80">El diagnóstico y la cita son gratis.</p>
            </div>
          </div>
          <EjemploCita />
        </div>
      </section>

      <section className="bg-[#F3E7DC] text-[#12394D]">
        <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-8 lg:py-20">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Así llegas a tu cita</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
            {PASOS.map(([titulo, texto], i) => (
              <li key={titulo} className="border-t-4 border-[#B08D57] pt-4">
                <h3 className="text-xl font-extrabold">
                  {i + 1}. {titulo}
                </h3>
                <p className="mt-2 text-[17px] leading-relaxed text-[#12394D]/90">{texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <MapaGeneral />
      <ServiciosPortada />
      <PreguntasPortada boton={<BotonDiagnostico />} />
    </>
  )
}
