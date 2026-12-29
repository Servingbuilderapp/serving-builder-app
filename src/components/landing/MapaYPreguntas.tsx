'use client'

import React from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'

/** Fichas que dictó el dueño (30 oct 2026). Los textos viven en locales (w.tips.*). */
const DEFINICIONES = ['subvencion', 'convocatoria', 'terminos']
const LISTAS: [string, number][] = [
  ['fuentes', 6],
  ['madurez', 4],
]

/** Los seis pasos del camino, agrupados según cuándo ocurren. */
const TRAMOS = [
  {
    cuando: 'Hoy',
    desde: 1,
    clase: 'lg:col-span-1',
    columnas: '',
    pasos: [['Diagnóstico', 'Conocemos tu idea y lo que necesitas resolver.']],
  },
  {
    cuando: 'En tu cita, en vivo',
    desde: 2,
    clase: 'lg:col-span-2',
    columnas: 'lg:grid-cols-2',
    pasos: [
      ['Estructuración', 'Tu idea y tus documentos empiezan a tomar forma de proyecto.'],
      ['Búsqueda', 'Miramos contigo las convocatorias abiertas que pueden financiarlo.'],
    ],
  },
  {
    cuando: 'Si seguimos juntos',
    desde: 4,
    clase: 'lg:col-span-3',
    columnas: 'lg:grid-cols-3',
    pasos: [
      ['Encaje', 'Reescribimos tu proyecto en el lenguaje de la convocatoria que escojas.'],
      ['Adaptación', 'Lo ajustamos a todos sus términos de referencia.'],
      ['Postulación', 'Tu proyecto se presenta a la convocatoria.'],
    ],
  },
]

/** Lo que ofrece Serving, agrupado por quién hace el trabajo. Sin precios (regla del dueño). */
const SERVICIOS: { grupo: string; lema: string; items: { nombre: string; texto: string; href?: string }[] }[] = [
  {
    grupo: 'Lo haces tú',
    lema: 'Con nuestras herramientas y nuestro método',
    items: [
      { nombre: 'Membresías', texto: 'Armas tu proyecto en la plataforma, encuentras convocatorias en Centinela Digital y postulas tú mismo.', href: '/membresia' },
      { nombre: 'Academia', texto: 'Aprendes a estructurar y formular proyectos, a tu ritmo.', href: '/academia' },
    ],
  },
  {
    grupo: 'Lo hacemos por ti',
    lema: 'Lo empezamos en tu cita',
    items: [
      { nombre: 'Estructuración', texto: 'Tu proyecto estructurado para postular a 1, 2 o 4 convocatorias.' },
      { nombre: 'Productos premium', texto: 'Estructuración Estratégica y Estructuración Élite: varios meses contigo y convocatorias ilimitadas.' },
      { nombre: 'Producto VIP', texto: 'Seis meses contigo, convocatorias ilimitadas y la opción de abrir otro proyecto.' },
    ],
  },
  {
    grupo: 'Llegas a más puertas',
    lema: 'Cuando tu proyecto ya está estructurado',
    items: [{ nombre: 'Armar mi abanico', texto: 'Adaptamos tu proyecto hasta a 12 convocatorias y tú escoges a cuáles entrar.' }],
  },
]

const PREGUNTAS = [
  ['¿Puedo empezar solo con una idea?', 'Sí. Es el punto de partida más común. Si ya tienes un documento, aunque esté incompleto, súbelo y trabajamos sobre él.'],
  ['¿Qué pasa en la cita?', 'Es una reunión virtual de 40 minutos. Tu proyecto toma forma en vivo, frente a ti, y miramos juntos las convocatorias abiertas que pueden servirte.'],
  ['¿El diagnóstico y la cita tienen costo?', 'No. Los dos son gratis y no te comprometen a nada.'],
  ['¿Qué me llevo de la cita?', 'El diagnóstico de tu proyecto, con lo que ya está bien, lo que falta y qué resolver primero, y tu nota concepto de una página. Son tuyos, aunque no sigas con nosotros.'],
  ['¿Qué agrega un plan a lo que veo en la cita?', 'En la cita ves tu proyecto tomar forma. Con un plan recibes el proyecto completo y seguimos contigo hasta postularlo a las convocatorias.'],
  ['¿Lo hace la inteligencia artificial o una persona?', 'Las dos. La inteligencia artificial hace el trabajo pesado y va rápido. Una persona de Serving está contigo en la cita y revisa el proyecto junto a ti.'],
  ['¿Qué clase de recursos buscan?', 'Recursos no reembolsables: dinero que no se devuelve si cumples los objetivos del proyecto. Vienen de cooperación internacional, gobiernos, fundaciones y fondos públicos.'],
  ['¿Quién decide si gano la convocatoria?', 'La entidad que la abre. Nuestro trabajo es que llegues con un proyecto claro, completo y ajustado a lo que esa entidad pide.'],
  ['¿Puedo hacerlo por mi cuenta?', 'Sí. Con una membresía armas y postulas tu propio proyecto en la plataforma, y en la Academia aprendes el método a tu ritmo.'],
]

export function MapaGeneral() {
  const { t: texto } = useTranslation()
  return (
    <section id="mapa" className="bg-gradient-to-b from-[#153F55] to-[#0E2B3B]">
      <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-8 lg:py-20">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">El mapa general</h2>
        <p className="mt-3 max-w-2xl text-lg text-[#F3E7DC]/90">Lo que necesitas saber para buscar financiación, en palabras simples.</p>
        <dl className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          {DEFINICIONES.map((clave) => (
            <div key={clave}>
              <dt className="text-xl font-extrabold text-[#E3C795]">{texto(`w.tips.${clave}.titulo`)}</dt>
              <dd className="mt-2 text-base leading-relaxed text-[#F3E7DC]/90">{texto(`w.tips.${clave}.texto`)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 grid items-start gap-x-10 md:grid-cols-2">
          {LISTAS.map(([clave, cantidad]) => (
            <details key={clave} className="group border-y border-[#C9A46B]/50 max-md:first:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                {texto(`w.tips.${clave}.titulo`)}
                <ChevronDown className="h-5 w-5 shrink-0 text-[#E3C795] transition-transform group-open:rotate-180" />
              </summary>
              <p className="text-base leading-relaxed text-[#F3E7DC]/90">{texto(`w.tips.${clave}.texto`)}</p>
              <ul className="space-y-3 pb-5 pt-4">
                {Array.from({ length: cantidad }, (_, i) => (
                  <li key={i} className="text-base leading-snug text-[#F3E7DC]/90">
                    <strong className="block text-[#F3E7DC]">{texto(`w.tips.${clave}.i${i + 1}.t`)}</strong>
                    {texto(`w.tips.${clave}.i${i + 1}.d`)}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <h3 className="mt-14 text-2xl font-extrabold tracking-tight md:text-3xl">Los seis pasos de tu proyecto</h3>
        <p className="mt-2 max-w-2xl text-lg text-[#F3E7DC]/90">Desde tu idea hasta la postulación. En tu cita ya avanzas los tres primeros.</p>
        <div className="mt-8 grid gap-8 lg:grid-cols-6 lg:gap-0">
          {TRAMOS.map((tramo, t) => {
            const enCita = t === 1
            return (
              <div key={tramo.cuando} className={`flex flex-col ${tramo.clase}`}>
                <p className={`mb-4 text-base font-bold ${enCita ? 'text-[#E3C795]' : 'text-[#F3E7DC]/85'} ${t === 0 ? '' : 'lg:pl-5'}`}>{tramo.cuando}</p>
                <ol
                  start={tramo.desde}
                  className={`grid flex-1 rounded-2xl ${tramo.columnas} ${enCita ? 'bg-[#FBF5EE] text-[#12394D] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.7)]' : ''}`}
                >
                  {tramo.pasos.map(([titulo, detalle], i) => {
                    return (
                      <li key={titulo} className={`relative flex gap-4 lg:block ${enCita ? 'p-5' : `py-3 lg:py-5 lg:pr-5 ${t === 0 ? '' : 'lg:pl-5'}`}`}>
                        <span
                          aria-hidden
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-extrabold shadow-md ${
                            t === 2 ? 'border-2 border-[#C9A46B] text-[#E3C795]' : 'bg-gradient-to-b from-[#D8B67E] to-[#B08D57] text-[#0E2B3B]'
                          }`}
                        >
                          {tramo.desde + i}
                        </span>
                        <span className="block lg:mt-4">
                          <span className="block text-lg font-extrabold">{titulo}</span>
                          <span className={`mt-1 block text-base leading-snug ${enCita ? 'text-[#12394D]/90' : 'text-[#F3E7DC]/85'}`}>{detalle}</span>
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function ServiciosPortada() {
  return (
    <section id="servicios" className="bg-[#F3E7DC] text-[#12394D]">
      <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-8 lg:py-20">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Todo lo que puedes hacer con nosotros</h2>
        <p className="mt-3 max-w-2xl text-lg">Tu diagnóstico y tu cita te dicen cuál te conviene.</p>
        <div className="mt-10 grid items-start gap-6 lg:grid-cols-3">
          {SERVICIOS.map((s, i) => {
            const central = i === 1
            return (
              <div
                key={s.grupo}
                className={`rounded-2xl p-6 md:p-7 ${
                  central ? 'bg-[#153F55] text-[#F3E7DC] shadow-[0_24px_50px_-20px_rgba(11,42,74,0.7)]' : 'border border-[#B08D57]/50 bg-[#FBF5EE] shadow-[0_12px_30px_-16px_rgba(11,42,74,0.35)]'
                }`}
              >
                <h3 className="text-2xl font-extrabold">{s.grupo}</h3>
                <p className={`mt-1 text-base ${central ? 'text-[#E3C795]' : 'text-[#7A5A2E]'}`}>{s.lema}</p>
                <ul className={`mt-4 divide-y ${central ? 'divide-[#F3E7DC]/20' : 'divide-[#B08D57]/40'}`}>
                  {s.items.map((item) => (
                    <li key={item.nombre} className="py-4 last:pb-0">
                      {item.href ? (
                        <Link href={item.href} className="text-lg font-extrabold underline decoration-[#B08D57] decoration-2 underline-offset-4">
                          {item.nombre}
                        </Link>
                      ) : (
                        <span className="text-lg font-extrabold">{item.nombre}</span>
                      )}
                      <p className="mt-1 text-base leading-snug">{item.texto}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function PreguntasPortada({ boton }: { boton: React.ReactNode }) {
  return (
    <section id="preguntas" className="bg-[#1A4D68]">
      <div className="mx-auto max-w-[1200px] px-5 py-14 lg:grid lg:grid-cols-[1fr_1.9fr] lg:gap-16 lg:px-8 lg:py-20">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Preguntas frecuentes</h2>
          <div className="mt-6 hidden lg:block">{boton}</div>
        </div>
        <div className="mt-6 lg:mt-0">
          {PREGUNTAS.map(([pregunta, respuesta]) => (
            <details key={pregunta} className="group border-b border-[#C9A46B]/50 first:border-t">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                {pregunta}
                <ChevronDown className="h-5 w-5 shrink-0 text-[#E3C795] transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-[65ch] pb-5 text-[17px] leading-relaxed text-[#F3E7DC]/90">{respuesta}</p>
            </details>
          ))}
          <div className="mt-8 lg:hidden">{boton}</div>
          <p className="mt-10 text-[17px]">
            ¿Lo tuyo es crear una empresa o hacer crecer tu negocio?{' '}
            <Link href="/empresarial" className="font-bold underline decoration-[#B08D57] decoration-2 underline-offset-4 hover:text-[#E3C795]">
              Conoce los proyectos empresariales
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
