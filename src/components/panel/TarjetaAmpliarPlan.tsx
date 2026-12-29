'use client'

import React, { useState } from 'react'
import { BotonPagoBold } from '@/components/pagos/BotonPagoBold'
import { textoAmpliacion, valorTexto, type OpcionAmpliar } from '@/lib/ampliarPlan'

/** Quien pagó 1 o 2 convocatorias puede pasar a más, pagando solo la diferencia. */
export function TarjetaAmpliarPlan({
  proyectoId,
  planActual,
  opciones,
  pagoEnCamino,
  soloLectura,
}: {
  proyectoId: string
  planActual: string
  opciones: OpcionAmpliar[]
  pagoEnCamino?: boolean
  soloLectura?: boolean
}) {
  const [elegida, setElegida] = useState('')
  const [acepta, setAcepta] = useState(false)
  const caja = 'p-6 md:p-8 rounded-3xl border border-[#B08D57]/40 bg-[#1E5A7A] text-[#F3E7DC] space-y-4 mx-6 md:mx-8 mt-6'

  if (pagoEnCamino) {
    return (
      <div className={caja}>
        <h3 className="text-2xl font-extrabold">Estamos confirmando tu pago</h3>
        <p className="text-base">Puede tardar unos minutos. No vuelvas a pagar. Recarga esta página para ver tu plan nuevo.</p>
      </div>
    )
  }
  if (!opciones.length) return null
  const opcion = opciones.find((o) => o.plan === elegida)

  return (
    <div className={caja}>
      <h3 className="text-2xl font-extrabold">¿Encontraste otra convocatoria que te sirve?</h3>
      <p className="text-base">Puedes postular a más con el mismo proyecto. Pagas solo la diferencia.</p>
      <div role="radiogroup" aria-label="A cuántas convocatorias quieres pasar" className="grid gap-3 sm:grid-cols-2">
        {opciones.map((o) => (
          <label
            key={o.plan}
            className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-[#F3E7DC] p-4 text-[#12394D] ${
              elegida === o.plan ? 'border-[#D8B67E] ring-2 ring-[#D8B67E]' : 'border-transparent'
            }`}
          >
            <input
              type="radio"
              name="ampliar"
              checked={elegida === o.plan}
              onChange={() => {
                setElegida(o.plan)
                setAcepta(false)
              }}
              className="h-5 w-5 shrink-0 accent-[#153F55]"
            />
            <span>
              <span className="block text-lg font-extrabold">Pasar a {o.convocatorias} en total</span>
              <span className="block text-base">
                {valorTexto(o)}
                {o.moneda === 'COP' ? ', IVA incluido' : ', sin IVA'}
              </span>
            </span>
          </label>
        ))}
      </div>
      {opcion ? (
        <>
          <div tabIndex={0} className="max-h-60 overflow-y-auto whitespace-pre-line rounded-xl bg-white p-4 text-base leading-relaxed text-[#1f1f1f]">
            {textoAmpliacion(planActual, opcion).replace(/([^\n])\n {3}/g, '$1 ')}
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-base font-bold">
            <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#D8B67E]" />
            Leí y acepto este anexo de mi contrato.
          </label>
          {soloLectura ? (
            <p className="text-base font-bold">Aquí el cliente ve el botón para pagar.</p>
          ) : acepta ? (
            <div className="max-w-sm">
              <BotonPagoBold
                key={opcion.plan}
                endpoint="/api/proyectos/bold/ampliar"
                campoId="proyectoId"
                id={proyectoId}
                texto={`Pagar ${valorTexto(opcion)}`}
                extra={{ plan: opcion.plan, acepta: true }}
              />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
