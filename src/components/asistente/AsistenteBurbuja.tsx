'use client'

import React, { useState } from 'react'
import { usePathname } from 'next/navigation'
import { MessageCircle, X } from 'lucide-react'
import { AsistenteChat } from './AsistenteChat'

/**
 * Burbuja del website público: abre el chat con el asistente. Reemplaza a la
 * burbuja verde de WhatsApp: dentro del chat siempre está el botón para
 * escribirle a Gonzalo por WhatsApp, así el cliente tiene un solo lugar.
 *
 * No va dentro del panel (ahí el cliente tiene su propio canal) ni en la
 * página /asistente, que ya es el chat a pantalla completa.
 */
const RUTAS_SIN_BURBUJA = [
  '/dashboard',
  '/mi-proyecto',
  '/calificacion',
  '/pendientes',
  '/mis-convocatorias',
  '/ideas',
  '/admin',
  '/apps',
  '/plans',
  '/profile',
  '/settings',
  '/asistente',
]

export function AsistenteBurbuja() {
  const ruta = usePathname() || ''
  const [abierto, setAbierto] = useState(false)

  if (RUTAS_SIN_BURBUJA.some((r) => ruta === r || ruta.startsWith(`${r}/`))) return null

  return (
    <>
      {abierto && (
        <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-ca-fondo shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[560px] sm:w-[380px] sm:rounded-2xl sm:border sm:border-ca-oro/50">
          <div className="flex items-center justify-between bg-ca-vino px-4 py-3 text-ca-fondo">
            <div>
              <p className="text-sm font-bold">Asistente de Arquitectura Digital</p>
              <p className="text-[11px] opacity-80">Responde al instante · Gonzalo atiende los casos especiales</p>
            </div>
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="rounded-lg p-1 hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 min-h-0">
            <AsistenteChat />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={abierto ? 'Cerrar el asistente' : 'Abrir el asistente'}
        className={`fixed bottom-6 right-6 z-50 items-center gap-2 rounded-full bg-ca-vino px-5 py-3.5 text-sm font-bold text-ca-fondo shadow-lg shadow-black/20 ring-2 ring-ca-oro-claro transition hover:scale-105 ${abierto ? 'hidden sm:flex' : 'flex'}`}
      >
        {abierto ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        {abierto ? 'Cerrar' : '¿Dudas? Pregúntame'}
      </button>
    </>
  )
}
