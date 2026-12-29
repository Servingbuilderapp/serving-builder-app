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
  ['Problema', 'Cosechas que se pierden por falta de energía.'],
  ['Objetivo', 'Refrigeración solar para 60 familias.'],
  ['Presupuesto', 'El valor total, para 12 meses.'],
]

const CONVOCATORIAS = ['Energía para comunidades rurales', 'Innovación en el campo']

const PASOS = [
  ['Haces tu diagnóstico', 'Nos cuentas qué te está frenando y lo esencial de tu proyecto.'],
  ['Eliges tu cita', 'Subes el documento que tengas y escoges el día. La reunión es virtual.'],
  ['Lo ves en vivo', 'Tu proyecto toma forma frente a ti y revisamos las convocatorias abiertas que pueden servirte.'],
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

/** Muestra pequeña de lo que la persona ve en la cita: acompaña a la oferta, no compite con ella. */
function EjemploCita() {
  return (
    <figure className="w-full max-w-sm lg:max-w-none">
      <figcaption className="mb-2 text-sm text-[#F3E7DC]/80">Ejemplo de lo que verás en tu cita</figcaption>
      <div className="overflow-hidden rounded-xl bg-[#FBF5EE] text-[#12394D] shadow-[0_20px_40px_-18px_rgba(0,0,0,0.6)]">
        <div className="p-4">
          <p className="text-base font-extrabold leading-snug">Centro de acopio solar</p>
          <dl className="mt-2 space-y-1.5 text-sm leading-snug">
            {FICHA.map(([titulo, texto]) => (
              <div key={titulo}>
                <dt className="inline font-bold">{titulo}: </dt>
                <dd className="inline">{texto}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="bg-[#1E5A7A] px-4 py-3 text-sm leading-snug text-[#F3E7DC]">
          <p className="font-semibold text-[#E3C795]">Convocatorias abiertas para ti</p>
          <ul className="mt-1 space-y-1">
            {CONVOCATORIAS.map((nombre) => (
              <li key={nombre}>{nombre}</li>
            ))}
          </ul>
        </div>
      </div>
    </figure>
  )
}

export function PortadaOferta() {
  useEffect(recordarAliadoDelEnlace, [])

  return (
    <>
      <section id="inicio" className="relative overflow-hidden bg-gradient-to-br from-[#0E2B3B] via-[#153F55] to-[#1A4D68]">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 py-10 lg:grid-cols-[1fr_300px] lg:gap-14 lg:px-8 lg:py-14 xl:gap-20">
          <div>
            <h1 className="text-balance font-extrabold tracking-tight">
              <span className="block text-5xl leading-none text-[#E3C795] md:text-6xl">Una buena idea no basta.</span>
              <span className="mt-4 block text-[1.7rem] leading-tight md:text-4xl md:leading-[1.15]">
                Construyamos tu proyecto en vivo y salgamos a buscar los recursos.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#F3E7DC]/90">
              Ayudamos a emprendedores, empresas y fundaciones a conseguir su proyecto estructurado y las convocatorias
              abiertas a las que pueden postular, en una sola cita, gracias a que lo hacemos en vivo, frente a ti.
            </p>
            <div className="mt-8">
              <BotonDiagnostico />
              <p className="mt-3 max-w-xl text-[15px] text-[#F3E7DC]/80">
                El diagnóstico y la cita son gratis: te llevas el diagnóstico de tu proyecto y su nota concepto. El proyecto completo viene con un plan.
              </p>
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
