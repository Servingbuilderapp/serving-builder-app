'use client'

import React from 'react'
import { Bot, UserCheck } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'

/**
 * Explica, en palabras simples, qué hace la inteligencia artificial y qué
 * revisa una persona del equipo. Se usa en la página principal y en /contratar.
 * Los textos viven en locales/es.json (claves "ia_equipo.*").
 *
 * tono "oscuro": fondo azul de la página principal.
 * tono "claro": fondo claro de /contratar.
 */
export function ExplicacionIaYEquipo({ tono = 'claro' }: { tono?: 'claro' | 'oscuro' }) {
  const { t } = useTranslation()
  const oscuro = tono === 'oscuro'

  const tarjeta = oscuro
    ? 'bg-gradient-to-br from-[#1E5A7A] to-[#153F55] border-[#B08D57]/35'
    : 'bg-white border-[#1A4D68]/15'
  const titulo = oscuro ? 'text-[#F3E7DC]' : 'text-[#12394D]'
  const texto = oscuro ? 'text-[#F3E7DC]/75' : 'text-[#12394D]/75'
  const relieve =
    'shadow-[0_1px_2px_rgba(11,42,74,0.06),0_10px_28px_-14px_rgba(11,42,74,0.22)]'

  const bloques = [
    { Icono: Bot, clave: 'ia' },
    { Icono: UserCheck, clave: 'persona' },
  ] as const

  return (
    <div className="space-y-5">
      <h3 className={`text-xl lg:text-2xl font-extrabold leading-snug ${titulo}`}>
        {t('ia_equipo.titulo')}
      </h3>

      <div className="grid md:grid-cols-2 gap-5">
        {bloques.map(({ Icono, clave }) => (
          <div
            key={clave}
            className={`relative overflow-hidden rounded-2xl border p-6 ${tarjeta} ${relieve}`}
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#C9A46B] to-[#B08D57]"
            />
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#C9A46B] to-[#B08D57] flex items-center justify-center mb-4 shadow-lg">
              <Icono className="h-5 w-5 text-[#12394D]" />
            </div>
            <h4 className={`text-base font-extrabold mb-2 ${titulo}`}>
              {t(`ia_equipo.${clave}_titulo`)}
            </h4>
            <p className={`text-[14px] leading-relaxed ${texto}`}>
              {t(`ia_equipo.${clave}_texto`)}
            </p>
          </div>
        ))}
      </div>

      <p className={`text-[13px] leading-relaxed max-w-3xl ${texto}`}>{t('ia_equipo.nota')}</p>
    </div>
  )
}
