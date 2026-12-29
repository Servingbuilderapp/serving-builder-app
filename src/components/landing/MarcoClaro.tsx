import React from 'react'
import Link from 'next/link'
import { WHATSAPP_SERVING } from '@/lib/diagnosticoCita'

export const enlaceWhatsapp = (mensaje: string) => `https://wa.me/${WHATSAPP_SERVING}?text=${encodeURIComponent(mensaje)}`

export const BOTON_ORO =
  'inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-gradient-to-b from-[#D8B67E] to-[#B08D57] px-8 text-lg font-extrabold text-[#0E2B3B] shadow-lg shadow-black/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0'

/** Barra de arriba, siempre visible: la marca y un WhatsApp para quien tiene una duda. */
export function BarraConWhatsapp({ mensaje }: { mensaje: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0E2B3B] text-[#F3E7DC]">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-serving.jpg" alt="Serving, inicio" className="h-10 w-10 rounded-xl bg-white object-contain p-0.5" />
          <span className="hidden font-extrabold tracking-tight sm:inline">Arquitectura Digital</span>
        </Link>
        <a
          href={enlaceWhatsapp(mensaje)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-lg border border-[#E3C795] px-4 text-base font-bold hover:bg-white/10"
        >
          Escríbenos por WhatsApp
        </a>
      </div>
    </header>
  )
}
