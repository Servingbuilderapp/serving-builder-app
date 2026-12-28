import React from 'react'
import { DiagnosticoPageClient } from '@/components/landing/DiagnosticoPageClient'

export const metadata = {
  title: 'Tu diagnóstico | Arquitectura Digital',
  description: 'Cuéntanos de tu proyecto y programa tu cita: lo estructuramos en vivo y vemos las convocatorias abiertas que pueden servirte.',
}

export default function DiagnosticoPage() {
  return <DiagnosticoPageClient />
}
