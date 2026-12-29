'use client'

import React from 'react'
import { ArrowRight, Check, Gift } from 'lucide-react'
import { FORMAS_DE_PAGO, PLANES_SERVING, PLAN_VIP, TEXTO_BONO, type PlanServing } from '@/lib/ofertaServing'
import { COBRO_EXTERIOR, desglosarPrecio } from '@/lib/mediosDePago'
import { ESCALA_EXITO_GENERAL } from '@/lib/comisionExito'

const BOTON =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-extrabold shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0'
const BOTON_ORO = `${BOTON} bg-gradient-to-b from-[#D8B67E] to-[#B08D57] text-[#0E2B3B]`

function Lista({ lineas, claro = false }: { lineas: readonly string[]; claro?: boolean }) {
  return (
    <ul className="space-y-2.5">
      {lineas.map((linea) => (
        <li key={linea} className="flex items-start gap-2.5 text-base leading-snug">
          <Check className={`mt-0.5 h-5 w-5 shrink-0 ${claro ? 'text-[#E3C795]' : 'text-[#8A6636]'}`} />
          <span>{linea}</span>
        </li>
      ))}
    </ul>
  )
}

/** Solo se ve el día de la cita. */
function BonoDeHoy({ className = '' }: { className?: string }) {
  return (
    <div className={`flex gap-4 rounded-2xl border-2 border-[#B08D57] bg-[#FBF5EE] p-5 text-[#12394D] ${className}`}>
      <Gift aria-hidden className="mt-0.5 h-7 w-7 shrink-0 text-[#8A6636]" />
      <div>
        <p className="text-lg font-extrabold">Si pagas el 100 % hoy, te llevas un bono</p>
        <p className="mt-1 text-base">{TEXTO_BONO}. Es solo para hoy, el día de tu cita.</p>
      </div>
    </div>
  )
}

/** Lista de planes, sin valores (regla del dueño). El valor se ve al escoger uno. */
export function ElegirPlan({ onElegir, bono = false }: { onElegir: (slug: string) => void; bono?: boolean }) {
  const de = (grupo: PlanServing['grupo']) => Object.entries(PLANES_SERVING).filter(([, p]) => p.grupo === grupo)
  const vip = PLANES_SERVING[PLAN_VIP]

  return (
    <main className="min-h-screen bg-[#F3E7DC] px-5 py-12 text-[#12394D] md:py-16">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-balance text-4xl font-extrabold tracking-tight md:text-5xl">Sigamos con tu proyecto</h1>
        <p className="mt-3 max-w-2xl text-lg">
          Escoge el plan que vimos en tu cita. Al abrirlo ves su valor, cómo lo pagas y tu contrato.
        </p>
        {bono ? <BonoDeHoy className="mt-6 max-w-2xl" /> : null}

        <section className="mt-10 rounded-2xl border border-[#B08D57]/50 bg-[#FBF5EE] p-6 shadow-[0_12px_30px_-16px_rgba(11,42,74,0.35)] md:p-8">
          <h2 className="text-2xl font-extrabold">Estructuración</h2>
          <p className="mt-1 max-w-2xl text-base">
            Tu proyecto estructurado, las convocatorias vigentes, los términos de referencia, los aliados y la postulación. ¿A cuántas convocatorias
            quieres postular?
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {de('estructuracion').map(([slug, p]) => (
              <button
                key={slug}
                type="button"
                onClick={() => onElegir(slug)}
                className="group flex min-h-20 items-center justify-between gap-3 rounded-xl border-2 border-[#B08D57] bg-white px-5 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#153F55] hover:text-[#F3E7DC] hover:shadow-lg"
              >
                <span className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold leading-none">{p.convocatorias}</span>
                  <span className="text-base font-bold">{p.convocatorias === 1 ? 'convocatoria' : 'convocatorias'}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </button>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-extrabold">Productos premium</h2>
          <p className="mt-1 text-base">Varios meses contigo y convocatorias ilimitadas.</p>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {de('premium').map(([slug, p]) => (
              <article key={slug} className="flex flex-col rounded-2xl bg-[#153F55] p-6 text-[#F3E7DC] shadow-[0_24px_50px_-20px_rgba(11,42,74,0.7)] md:p-7">
                <h3 className="text-xl font-extrabold">{p.nombre}</h3>
                <p className="mb-5 mt-1 text-base text-[#E3C795]">{p.resumen}</p>
                <Lista lineas={p.incluye} claro />
                <div className="mt-auto pt-6">
                  <button type="button" onClick={() => onElegir(slug)} className={`${BOTON_ORO} w-full`}>
                    Ver {p.nombre.replace('Estructuración ', '')} <ArrowRight className="h-5 w-5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 grid gap-6 rounded-2xl bg-gradient-to-br from-[#0E2B3B] to-[#153F55] p-6 text-[#F3E7DC] ring-2 ring-[#C9A46B] md:grid-cols-[1.1fr_1fr] md:p-8">
          <div className="flex flex-col items-start">
            <h2 className="text-2xl font-extrabold text-[#E3C795]">Producto VIP</h2>
            <p className="mt-2 text-lg leading-snug">{vip.resumen}</p>
            <button type="button" onClick={() => onElegir(PLAN_VIP)} className={`${BOTON_ORO} mt-6 w-full sm:w-auto`}>
              Ver VIP <ArrowRight className="h-5 w-5" />
            </button>
          </div>
          <Lista lineas={vip.incluye} claro />
        </section>

        <p className="mt-10 border-t border-[#B08D57]/60 pt-6 text-lg">
          ¿Vas a postular a Fondo Emprender?{' '}
          <button
            type="button"
            onClick={() => onElegir('fondo_emprender')}
            className="font-bold underline decoration-[#B08D57] decoration-2 underline-offset-4"
          >
            Ver sus condiciones
          </button>
        </p>
      </div>
    </main>
  )
}

/** Valor del plan escogido, forma de pago y comisión de éxito. */
export function ValorPlan({
  slug,
  plan,
  internacional,
  formaPago,
  onFormaPago,
  comisionAliado,
  bono = false,
}: {
  slug: string
  plan: PlanServing
  internacional: boolean
  formaPago: 'dos_cuotas' | 'una_vez'
  onFormaPago: (f: 'dos_cuotas' | 'una_vez') => void
  comisionAliado?: number
  bono?: boolean
}) {
  const precio = desglosarPrecio(plan.montoCop)
  const usd = COBRO_EXTERIOR.precioUsdFijo[slug]

  return (
    <div className="space-y-6 text-[#F3E7DC]">
      <Lista lineas={plan.incluye} claro />
      {bono ? <BonoDeHoy /> : null}

      {internacional ? (
        <div className="rounded-2xl bg-[#0E2B3B] p-5 text-[#F3E7DC]">
          {usd ? (
            <>
              <p className="text-3xl font-extrabold">US${usd.toLocaleString('es-CO')}</p>
              <p className="mt-1 text-base">Pago único en dólares, sin IVA.</p>
            </>
          ) : (
            <p className="text-lg font-bold">Escríbenos por WhatsApp y te damos el valor de este plan en dólares.</p>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-2xl bg-[#0E2B3B] p-5 text-[#F3E7DC]">
            <p className="text-3xl font-extrabold">
              {precio.baseTexto} <span className="text-lg">+ IVA</span>
            </p>
            <p className="mt-1 text-base">Total con IVA: {precio.totalTexto}</p>
          </div>
          <fieldset>
            <legend className="text-lg font-extrabold">¿Cómo quieres pagar?</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(['una_vez', 'dos_cuotas'] as const).map((forma) => {
                const elegida = formaPago === forma
                return (
                  <label
                    key={forma}
                    className={`cursor-pointer rounded-2xl border-2 p-5 text-[#12394D] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#D8B67E] ${
                      elegida ? 'border-[#D8B67E] bg-[#FBF5EE] ring-2 ring-[#D8B67E]' : 'border-transparent bg-[#F3E7DC] hover:border-[#D8B67E]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="forma-pago"
                        checked={elegida}
                        onChange={() => onFormaPago(forma)}
                        className="h-5 w-5 accent-[#153F55]"
                      />
                      <span className="text-lg font-extrabold">{FORMAS_DE_PAGO[forma].titulo}</span>
                    </span>
                    <span className="mb-4 mt-2 block text-base font-bold">
                      {forma === 'una_vez'
                        ? `Hoy pagas ${precio.totalTexto}`
                        : `Hoy pagas ${precio.anticipoConIvaTexto} y en un mes ${precio.saldoConIvaTexto}`}
                    </span>
                    <Lista lineas={bono && forma === 'una_vez' ? [...FORMAS_DE_PAGO[forma].recibe, 'Bono de hoy: la presentación de tu proyecto'] : FORMAS_DE_PAGO[forma].recibe} />
                  </label>
                )
              })}
            </div>
          </fieldset>
        </>
      )}

      <div className="border-t border-[#F3E7DC]/25 pt-5">
        <h2 className="text-lg font-extrabold">Si ganas, hay una comisión de éxito</h2>
        <p className="mt-1 text-base">
          Se paga solo si recibes los recursos.{' '}
          {comisionAliado !== undefined ? `Con tu código de aliado es del ${comisionAliado} %.` : 'Depende del monto que recibas:'}
        </p>
        {comisionAliado === undefined && (
          <dl className="mt-3 grid text-base">
            {ESCALA_EXITO_GENERAL.map((e) => (
              <div key={e.etiqueta} className="flex justify-between gap-4 border-b border-[#F3E7DC]/15 py-1.5">
                <dt>{e.etiqueta.replaceAll('USD ', 'US$')}</dt>
                <dd className="whitespace-nowrap font-extrabold">{e.porcentaje} %</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  )
}
