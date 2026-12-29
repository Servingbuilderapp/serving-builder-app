import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { BOTON_ORO, BarraConWhatsapp, enlaceWhatsapp } from '@/components/landing/MarcoClaro'

export const metadata = { title: 'Gracias | Arquitectura Digital', robots: { index: false } }

/**
 * A donde vuelve la persona después de pagar en Bold. Solo informa: quien confirma el pago es el
 * webhook, nunca esta dirección. Por eso no dice «pago confirmado» sin que Bold lo diga, y aun así
 * remite al panel.
 */
const TEXTOS = {
  aprobado: ['Gracias. Tu pago fue aprobado', 'En unos minutos lo ves reflejado en tu panel.'],
  rechazado: ['Tu pago no pasó', 'Bold nos dice que el pago no se completó. Puedes intentarlo otra vez.'],
  revision: ['Estamos confirmando tu pago', 'Puede tardar unos minutos. No pagues otra vez mientras lo confirmamos.'],
} as const

function estadoDe(valor: string): keyof typeof TEXTOS {
  if (/approved|aprobad/i.test(valor)) return 'aprobado'
  if (/reject|fail|void|rechaz|fallid/i.test(valor)) return 'rechazado'
  return 'revision'
}

export default async function GraciasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams
  const estado = estadoDe(String(p['bold-tx-status'] || ''))
  const minima = p.de === 'minima'
  const [titulo, texto] = TEXTOS[estado]
  const ayuda = enlaceWhatsapp(estado === 'rechazado' ? 'Hola, mi pago no pasó y necesito ayuda.' : 'Hola, acabo de pagar y tengo una pregunta.')

  return (
    <div className="min-h-screen bg-[#F3E7DC] text-[#12394D]">
      <BarraConWhatsapp mensaje="Hola, tengo una pregunta sobre mi pago." />
      <main className="mx-auto max-w-3xl px-5 py-12 md:py-16">
        <h1 className="text-balance text-4xl font-extrabold tracking-tight md:text-5xl">{titulo}</h1>
        <p className="mt-4 text-xl leading-relaxed">{texto}</p>

        {estado === 'rechazado' ? (
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            {minima ? (
              <Link href="/dashboard" className={BOTON_ORO}>
                Intentar otra vez desde mi panel
              </Link>
            ) : null}
            <a href={ayuda} target="_blank" rel="noopener noreferrer" className={minima ? 'text-lg font-bold underline underline-offset-4' : BOTON_ORO}>
              Pedir ayuda por WhatsApp
            </a>
          </div>
        ) : (
          <>
            <h2 className="mt-12 text-2xl font-extrabold">Qué sigue</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-6 text-lg leading-relaxed">
              <li>Entra a tu panel con el correo y la contraseña que te dimos antes de pagar.</li>
              <li>Si todavía no enviaste tu documento, súbelo ahí. Sin él no podemos empezar.</li>
              <li>
                {minima
                  ? 'En unos 5 días hábiles descargas el tuyo. Te avisamos por correo.'
                  : 'En unos 5 días hábiles tu proyecto queda estructurado. En tu panel ves cada avance.'}
              </li>
            </ol>
            <Link href="/dashboard?pago=en_proceso" className={`${BOTON_ORO} mt-8 w-full sm:w-auto`}>
              Entrar a mi panel <ArrowRight aria-hidden className="h-5 w-5 shrink-0" />
            </Link>

            {minima ? (
              <section className="mt-14 rounded-2xl bg-[#153F55] p-7 text-[#F3E7DC] md:p-9">
                <h2 className="text-balance text-2xl font-extrabold md:text-3xl">Ya vas a tener tu documento. ¿A dónde lo presentas?</h2>
                <p className="mt-3 text-lg leading-relaxed">
                  Haz tu diagnóstico gratis y te decimos cuál es tu siguiente paso. Si es la cita, revisamos contigo las convocatorias
                  abiertas que pueden servirte.
                </p>
                <Link href="/diagnostico" className="mt-6 inline-flex min-h-12 items-center rounded-xl border-2 border-[#E3C795] px-6 text-lg font-extrabold hover:bg-white/10">
                  Hacer mi diagnóstico gratis
                </Link>
              </section>
            ) : null}
            <p className="mt-10 text-lg">
              ¿Algo no salió bien?{' '}
              <a href={ayuda} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
                Escríbenos por WhatsApp
              </a>
            </p>
          </>
        )}
      </main>
    </div>
  )
}
