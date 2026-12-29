import React from 'react'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import { BOTON_ORO, BarraConWhatsapp, enlaceWhatsapp } from '@/components/landing/MarcoClaro'
import { INCLUYE_MINIMA, NO_INCLUYE_MINIMA, PAGINAS_MINIMA } from '@/lib/estructuracionMinima'
import { DIAS_GUARDADO, DIAS_PARA_ABONAR } from '@/lib/vistaPrevia'

/**
 * Página de venta de la estructuración mínima viable (receta de landing, 29 dic 2026).
 * Arriba el resultado, en el medio la lógica y al final por qué hoy. Sin valores: se ven al
 * elegirla para pagar. No hay testimonios porque todavía no existen: va un ejemplo marcado.
 */

export const metadata = {
  title: 'Tu proyecto escrito en un documento que es tuyo | Arquitectura Digital',
  description: `Un documento de unas ${PAGINAS_MINIMA} páginas con lo esencial de tu proyecto, en unos 5 días hábiles.`,
}

const DUDA = 'Hola, tengo una duda sobre el documento con lo esencial de mi proyecto.'

const PASOS = [
  ['Pagas una sola vez', 'Lees tu contrato, lo aceptas y pagas en línea.'],
  ['Nos envías lo que tengas', 'Un borrador o tu idea escrita, en PDF o Word.'],
  ['Descargas tu documento', 'En unos 5 días hábiles lo encuentras en tu panel.'],
]

const PREGUNTAS = [
  ['¿Sirve si solo tengo una idea?', 'Sí. Escríbela en un documento de Word o PDF, aunque sea corto. De ahí partimos.'],
  ['¿El documento es mío?', 'Sí. Lo puedes cambiar y presentar donde quieras. Si postulas por tu cuenta y ganas, no nos debes comisión.'],
  [
    '¿Con esto me aprueban?',
    'Esa decisión es de cada entidad. Lo que tú recibes es tu proyecto escrito, para que lo ajustes a la convocatoria que escojas.',
  ],
  ['¿Puedo cancelar?', 'Después de confirmado el pago, el valor no se devuelve en dinero, sin afectar tus derechos como consumidor. Por eso puedes leer todo el contrato antes de pagar.'],
  [
    '¿Y si después quiero la estructuración completa?',
    `Si contratas cualquiera de los planes que vemos en la cita en los ${DIAS_PARA_ABONAR} días siguientes a que tu documento quede listo, te descontamos lo que pagaste por él.`,
  ],
]

/** Dos hojas de un documento inventado, para que se vea qué se recibe. */
function EjemploDocumento() {
  return (
    <figure>
      <div className="relative mx-auto max-w-sm pb-4 pr-4">
        <div aria-hidden className="absolute inset-0 left-4 top-4 rounded-md bg-[#D9CBB9]" />
        <div className="relative rounded-md bg-white p-6 text-[#12394D] shadow-[0_24px_50px_-18px_rgba(0,0,0,0.65)] md:p-7">
          <p className="text-xl font-extrabold leading-snug">Centro de acopio solar</p>
          <p className="mt-4 text-sm font-bold">El problema</p>
          <p className="mt-1 text-sm leading-relaxed">
            Las familias de la vereda pierden parte de su cosecha porque no tienen dónde refrigerarla.
          </p>
          <p className="mt-4 text-sm font-bold">El objetivo</p>
          <p className="mt-1 text-sm leading-relaxed">Refrigerar la cosecha de 60 familias con energía solar, en 12 meses.</p>
          <p className="mt-4 text-sm font-bold">Cronograma</p>
          <table className="mt-1 w-full text-left text-sm">
            <tbody>
              {[
                ['Paneles y baterías', '3 meses'],
                ['Cuarto frío', '4 meses'],
                ['Formación de familias', '5 meses'],
              ].map(([a, b]) => (
                <tr key={a} className="border-t border-[#12394D]/20">
                  <td className="py-1.5">{a}</td>
                  <td className="py-1.5 text-right">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-[#F3E7DC]/85">Ejemplo con datos inventados</figcaption>
    </figure>
  )
}

export default async function EstructuracionMinimaPage({ searchParams }: { searchParams: Promise<{ aliado?: string | string[] }> }) {
  const { aliado } = await searchParams
  const comprar = `/contratar?plan=vista_previa${typeof aliado === 'string' && aliado ? `&aliado=${encodeURIComponent(aliado.slice(0, 40))}` : ''}`
  const boton = (
    <Link href={comprar} className={`${BOTON_ORO} w-full sm:w-auto`}>
      Quiero mi documento <ArrowRight aria-hidden className="h-5 w-5 shrink-0" />
    </Link>
  )

  return (
    <div className="min-h-screen bg-[#F3E7DC] text-[#12394D]">
      <BarraConWhatsapp mensaje={DUDA} />
      <main>
        <section className="bg-gradient-to-br from-[#0E2B3B] via-[#153F55] to-[#1A4D68] text-[#F3E7DC]">
          <div className="mx-auto grid max-w-[1100px] items-center gap-12 px-5 py-10 md:grid-cols-[1.15fr_1fr] md:py-16">
            <div>
              <h1 className="text-balance text-4xl font-extrabold leading-[1.08] tracking-tight md:text-5xl">
                Pasa tu proyecto <span className="text-[#E3C795]">de la cabeza al papel</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed">
                Tienes la idea clara, pero cuando te la piden por escrito no sabes por dónde empezar. Te entregamos lo esencial en
                unas {PAGINAS_MINIMA} páginas, en unos 5 días hábiles, a partir de lo que ya tienes.
              </p>
              <div className="mt-8">{boton}</div>
              <p className="mt-3 text-base text-[#F3E7DC]/85">Pago único. El documento se queda contigo.</p>
            </div>
            <EjemploDocumento />
          </div>
        </section>

        <section className="mx-auto max-w-[1100px] px-5 py-14 md:py-20">
          <div className="grid gap-10 md:grid-cols-2 md:gap-14">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Lo que recibes</h2>
              <ul className="mt-5 space-y-3 text-lg leading-snug">
                {INCLUYE_MINIMA.map((x) => (
                  <li key={x} className="flex gap-3">
                    <Check aria-hidden className="mt-0.5 h-6 w-6 shrink-0 text-[#8A6636]" />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Lo que no incluye</h2>
              <p className="mt-5 text-lg leading-snug">Es para quien quiere avanzar por su cuenta. Esto va aparte:</p>
              <ul className="mt-3 list-disc space-y-3 pl-6 text-lg leading-snug">
                {NO_INCLUYE_MINIMA.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-[#FBF5EE]">
          <div className="mx-auto max-w-[1100px] px-5 py-14 md:py-20">
            <h2 className="text-3xl font-extrabold tracking-tight">Cómo funciona</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
              {PASOS.map(([titulo, texto], i) => (
                <li key={titulo} className="border-t-4 border-[#B08D57] pt-4">
                  <h3 className="text-xl font-extrabold">
                    {i + 1}. {titulo}
                  </h3>
                  <p className="mt-2 text-lg leading-relaxed">{texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <h2 className="text-3xl font-extrabold tracking-tight">Antes de decidir</h2>
          <div className="mt-6 divide-y divide-[#12394D]/20 border-y border-[#12394D]/20">
            {PREGUNTAS.map(([p, r]) => (
              <details key={p} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {p}
                  <span aria-hidden className="text-2xl transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-5 text-lg leading-relaxed">{r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-[#153F55] text-[#F3E7DC]">
          <div className="mx-auto max-w-3xl px-5 py-14 text-center md:py-20">
            <h2 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Si empiezas hoy, tu documento llega antes</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed">
              Los 5 días hábiles empiezan a contar cuando se confirma tu pago y nos envías lo que tengas. Guardamos una copia{' '}
              {DIAS_GUARDADO} días; lo que descargues es tuyo para siempre.
            </p>
            <div className="mt-8">{boton}</div>
            <p className="mt-6 text-lg">
              ¿Una duda antes de pagar?{' '}
              <a href={enlaceWhatsapp(DUDA)} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-[#E3C795] decoration-2 underline-offset-4">
                Escríbenos por WhatsApp
              </a>
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
