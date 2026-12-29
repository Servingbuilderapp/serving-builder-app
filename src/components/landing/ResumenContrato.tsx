'use client'

import React from 'react'
import { ListChecks } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { PLAZO_PAGO_EXITO_DIAS } from '@/lib/comisionExito'

/**
 * Resumen del contrato en palabras simples. Va justo antes del contrato
 * completo (que no se toca ni se acorta). Los textos viven en
 * locales/es.json (claves "resumen.*"). El plazo de pago de la comisión sale
 * de src/lib/comisionExito.ts, no se escribe a mano.
 */
const PUNTOS = [1, 2, 3, 4, 5, 6, 7, 8] as const

/**
 * Los planes de un mes (Impulso, Emprendedor y Reconstruir) se pagan en un solo
 * contado y no tienen mes de cortesía. Con `unMes` se cambian esos dos puntos.
 */
const TEXTOS_UN_MES: Record<number, string> = {
  3: 'El valor de tu plan se paga en un solo pago, antes de que arranque.',
  8: 'Tu plan dura un mes. Es un derecho, no una obligación, y no tiene mes de cortesía ni prórroga.',
}

/**
 * `comisionPct`: para los planes con comisión de éxito propia (Impulso,
 * Emprendedor, Reconstruir, o un código de aliado) se dice el porcentaje fijo
 * en vez de remitir a la escala del contrato.
 */
export function ResumenContrato({ unMes = false, comisionPct, textos }: { unMes?: boolean; comisionPct?: number; textos?: Record<number, string> }) {
  const { t } = useTranslation()

  return (
    <section
      aria-label={t('resumen.titulo')}
      className="rounded-2xl border border-[#B08D57]/40 bg-gradient-to-br from-[#1E5A7A] to-[#153F55] p-5 shadow-[0_1px_2px_rgba(11,42,74,0.06),0_10px_28px_-14px_rgba(11,42,74,0.22)]"
    >
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-[#C9A46B] to-[#B08D57] flex items-center justify-center shadow-lg">
          <ListChecks className="h-5 w-5 text-[#12394D]" />
        </div>
        <h4 className="text-base font-extrabold text-[#F3E7DC] leading-snug">{t('resumen.titulo')}</h4>
      </div>
      <p className="mt-2 text-[12px] text-[#F3E7DC]/70">{t('resumen.nota')}</p>

      <ol className="mt-4 space-y-3">
        {PUNTOS.map((n) => (
          <li key={n} className="flex gap-3">
            <span className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-[#B08D57]/25 border border-[#B08D57]/50 text-[11px] font-black text-[#F3E7DC] flex items-center justify-center">
              {n}
            </span>
            <p className="text-[13px] leading-relaxed text-[#F3E7DC]/85">
              <strong className="text-[#F3E7DC]">{t(`resumen.p${n}_t`)}:</strong>{' '}
              {textos?.[n]
                ? textos[n]
                : unMes && TEXTOS_UN_MES[n]
                ? TEXTOS_UN_MES[n]
                : n === 5 && comisionPct !== undefined
                  ? `Además pagas una comisión de éxito del ${comisionPct} % sobre el dinero que recibas. Solo la pagas si recibes recursos, dentro de los ${PLAZO_PAGO_EXITO_DIAS} días siguientes.`
                  : t(`resumen.p${n}`).replace('{dias}', String(PLAZO_PAGO_EXITO_DIAS))}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
