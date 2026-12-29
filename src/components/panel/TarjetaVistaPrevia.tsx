import React from 'react'
import Link from 'next/link'
import { DescargarMinima } from '@/components/panel/DescargarMinima'
import { BotonPagoBold } from '@/components/pagos/BotonPagoBold'
import { PRECIO_VISTA_PREVIA_USD, DIAS_PARA_ABONAR, abonoVigente, formatoFechaColombia } from '@/lib/vistaPrevia'

type Props = {
  proyectoId: string
  estado: string | null
  pagadaEn: string | null
  abonoHasta: string | null
  borrarEl: string | null
  /** Convocatorias con encaje de 60 % o más que ya encontró la búsqueda. */
  convocatorias60: number
  /** Compró la estructuración mínima viable: el documento se queda con el cliente. */
  minima?: { titulo: string; documento: string } | null
  /** Acaba de volver de Bold: el pago puede tardar en confirmarse, así que no se le muestra «Pagar». */
  pagoEnCamino?: boolean
}

const WHATSAPP = 'https://wa.me/573123335966?text=' + encodeURIComponent('Hola, quiero ver mi proyecto estructurado.')
const WHATSAPP_PAGO = 'https://wa.me/573123335966?text=' + encodeURIComponent('Hola, hice el pago de US$97 y quiero saber si ya quedó confirmado.')

/**
 * Lo que ve en su panel quien pagó (o va a pagar) los US$97 para ver su proyecto antes de pagar el plan.
 * Solo muestra CUÁNTAS convocatorias encajan, no cuáles: el detalle va con el plan.
 */
export function TarjetaVistaPrevia({ proyectoId, estado, pagadaEn, abonoHasta, borrarEl, convocatorias60, minima, pagoEnCamino }: Props) {
  const caja = 'p-6 md:p-8 rounded-3xl border border-[#B08D57]/40 bg-[#1E5A7A] text-[#F3E7DC] space-y-3 mx-6 md:mx-8 mt-6'

  if (estado === 'por_pagar' && pagoEnCamino) {
    return (
      <div className={caja}>
        <h3 className="text-2xl font-extrabold">Estamos confirmando tu pago</h3>
        <p className="text-base">
          Puede tardar unos minutos. No vuelvas a pagar. Recarga esta página para ver si ya quedó.
        </p>
        <p className="text-base">
          ¿No terminaste el pago, o ya pasó un rato?{' '}
          <a href={WHATSAPP_PAGO} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
            Escríbenos por WhatsApp
          </a>{' '}
          y lo revisamos.
        </p>
      </div>
    )
  }

  if (estado === 'por_pagar') {
    return (
      <div className={caja}>
        <h3 className="text-lg font-black">Falta el pago para estructurar tu proyecto</h3>
        <p className="text-sm text-[#F3E7DC]/80">
          US${PRECIO_VISTA_PREVIA_USD}, o en Colombia su equivalente en pesos con la TRM del día más IVA. Apenas se
          confirme el pago {minima ? 'y tengamos tu documento, empezamos.' : 'empezamos a estructurar tu proyecto y a buscar tus convocatorias.'}
        </p>
        <div className="max-w-sm">
          <BotonPagoBold
            endpoint="/api/proyectos/bold/iniciar"
            campoId="proyectoId"
            id={proyectoId}
            texto="Pagar"
          />
        </div>
      </div>
    )
  }

  if (estado === 'pagada') {
    return (
      <div className={caja}>
        <h3 className="text-lg font-black">{minima ? 'Estamos preparando tu documento' : 'Estamos estructurando tu proyecto'}</h3>
        <p className="text-sm text-[#F3E7DC]/80">
          Recibimos tu pago. Si te hacemos preguntas, respóndelas en «Lo que me piden» para que
          quede mejor. Te avisamos por correo cuando esté listo.
        </p>
      </div>
    )
  }

  if (estado === 'lista' || estado === 'conservar') {
    const conAbono = abonoVigente({ vista_previa_pagada_en: pagadaEn, vista_previa_abono_hasta: abonoHasta }, 'esencial')
    if (minima) {
      return (
        <div className={caja}>
          <h3 className="text-2xl font-extrabold">Tu documento está listo</h3>
          <p className="text-base">Es tuyo. Descárgalo, cámbialo y úsalo donde quieras.</p>
          {minima.documento ? (
            <DescargarMinima titulo={minima.titulo} documento={minima.documento} />
          ) : (
            <p className="text-base font-bold">No pudimos abrirlo. Escríbenos por WhatsApp y te lo enviamos.</p>
          )}
          {estado === 'lista' && borrarEl && (
            <p className="text-base">Guardamos una copia hasta el {formatoFechaColombia(borrarEl)}. Descárgalo antes.</p>
          )}
          <p className="border-t border-[#F3E7DC]/25 pt-4 text-base">
            Aquí tienes lo esencial, no la estructuración completa.{' '}
            {conAbono && abonoHasta
              ? `Si contratas cualquiera de los planes completos a más tardar el ${formatoFechaColombia(abonoHasta)}, te descontamos los US$${PRECIO_VISTA_PREVIA_USD}. `
              : ''}
            <Link href="/contratar" className="font-bold underline underline-offset-4">
              Ver los planes completos
            </Link>
          </p>
        </div>
      )
    }
    return (
      <div className={caja}>
        <h3 className="text-lg font-black">Tu proyecto ya está estructurado</h3>
        <p className="text-sm text-[#F3E7DC]/80">
          {convocatorias60 > 0
            ? `Encontramos ${convocatorias60} ${convocatorias60 === 1 ? 'convocatoria' : 'convocatorias'} con un encaje de 60 % o más.`
            : 'Seguimos buscando convocatorias con un encaje de 60 % o más.'}{' '}
          Para ver tu proyecto, escríbenos y te lo mostramos. Para postular, elige tu plan.
        </p>
        {conAbono && abonoHasta && (
          <p className="text-sm font-bold text-[#E0B868]">
            Si contratas a más tardar el {formatoFechaColombia(abonoHasta)}, te descontamos los US${PRECIO_VISTA_PREVIA_USD} (
            {DIAS_PARA_ABONAR} días desde que quedó listo).
          </p>
        )}
        {estado === 'lista' && borrarEl && (
          <p className="text-xs text-[#F3E7DC]/60">
            Tu proyecto se guarda hasta el {formatoFechaColombia(borrarEl)}. Si no contratas, ese día lo borramos.
          </p>
        )}
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/contratar"
            className="px-5 py-2.5 rounded-xl bg-[#B08D57] text-[#12394D] text-sm font-black hover:opacity-90"
          >
            Elegir mi plan
          </Link>
          <a
            href={WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl border border-[#F3E7DC]/40 text-sm font-bold hover:bg-white/10"
          >
            Quiero ver mi proyecto
          </a>
        </div>
      </div>
    )
  }

  return null
}
