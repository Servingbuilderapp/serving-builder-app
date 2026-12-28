import React from 'react'
import Link from 'next/link'
import { DiagnosticoCita } from '@/components/landing/DiagnosticoCita'

export function DiagnosticoPageClient() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#0E2B3B] via-[#153F55] to-[#1A4D68] px-4 pb-24 pt-6 md:pt-8">
      <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between gap-4 text-[#F3E7DC]">
        <Link href="/" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-serving.jpg" alt="Serving Proyectos Estratégicos" className="h-10 w-10 rounded-xl bg-white object-contain p-0.5" />
          <span className="font-extrabold tracking-tight">Arquitectura Digital</span>
        </Link>
        <Link href="/" className="text-[15px] font-semibold underline-offset-4 hover:underline">
          Volver al inicio
        </Link>
      </div>
      <DiagnosticoCita />
    </main>
  )
}
