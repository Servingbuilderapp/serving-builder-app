import React from 'react'
import type { Metadata } from 'next'
import { AsistenteChat } from '@/components/asistente/AsistenteChat'
import { corredorDeClave } from '@/lib/segundoCerebro/corredores'

export const metadata: Metadata = {
  title: 'Asistente · Arquitectura Digital',
  robots: { index: false, follow: false },
}

/**
 * El asistente a pantalla completa.
 *
 * Con el enlace privado de un corredor (/asistente?k=CLAVE) entra en modo
 * corredor. Sin clave, o con una clave que no existe, es un cliente más.
 */
export default async function AsistentePage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>
}) {
  const { k } = await searchParams
  const clave = typeof k === 'string' ? k : undefined
  const corredor = corredorDeClave(clave)

  return (
    <main className="flex h-[100dvh] flex-col bg-ca-fondo">
      <header className="bg-ca-vino px-4 py-3 text-ca-fondo">
        <div className="mx-auto max-w-2xl">
          <p className="text-base font-bold">Asistente de Arquitectura Digital</p>
          <p className="text-xs opacity-80">
            {corredor ? `Modo corredor · ${corredor}` : 'Responde al instante · Gonzalo atiende los casos especiales'}
          </p>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-2xl flex-1 min-h-0 flex-col">
        <AsistenteChat clave={corredor ? clave : undefined} nombreCorredor={corredor} />
      </div>
    </main>
  )
}
