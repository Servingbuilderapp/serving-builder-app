'use client'

import React, { useState } from 'react'
import { Wallet, Trophy } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import {
  ESCALA_EXITO_GENERAL,
  ESCALA_EXITO_FONDO_EMPRENDER,
  PLAZO_PAGO_EXITO_DIAS,
  porcentajeExitoGeneral,
  porcentajeExitoFondoEmprender,
} from '@/lib/comisionExito'

/**
 * Explica el cobro como dos cosas separadas y deja simular la comisión de
 * éxito. Los porcentajes y rangos salen de src/lib/comisionExito.ts: no hay
 * ningún número escrito a mano aquí. Va dentro de /contratar (donde ya se ven
 * valores), no en la página pública.
 */
type Fuente = 'general' | 'fe'

const tarjeta =
  'relative overflow-hidden rounded-2xl border border-[#B08D57]/35 bg-gradient-to-br from-[#1E5A7A] to-[#153F55] p-6 shadow-[0_1px_2px_rgba(11,42,74,0.06),0_10px_28px_-14px_rgba(11,42,74,0.22)]'

export function CobroEnDosCuadros() {
  const { t } = useTranslation()
  const [fuente, setFuente] = useState<Fuente>('general')
  const [texto, setTexto] = useState('')

  const monto = Number(texto.replace(/\D/g, '')) || 0
  const escala = fuente === 'general' ? ESCALA_EXITO_GENERAL : ESCALA_EXITO_FONDO_EMPRENDER
  const porcentaje =
    fuente === 'general' ? porcentajeExitoGeneral(monto) : porcentajeExitoFondoEmprender(monto)
  const comision = (monto * porcentaje) / 100
  const formato = (v: number) =>
    fuente === 'general'
      ? 'USD ' + new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(v)
      : '$' + new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(v) + ' COP'

  const dias = String(PLAZO_PAGO_EXITO_DIAS)

  const cuadros = [
    { Icono: Wallet, t: 'cobro.a_titulo', s: 'cobro.a_sub', x: 'cobro.a_texto' },
    { Icono: Trophy, t: 'cobro.b_titulo', s: 'cobro.b_sub', x: 'cobro.b_texto' },
  ] as const

  return (
    <div className="space-y-5">
      <h3 className="text-xl font-extrabold text-[#F3E7DC] leading-snug">{t('cobro.titulo')}</h3>

      <div className="grid md:grid-cols-2 gap-5">
        {cuadros.map(({ Icono, t: titulo, s, x }) => (
          <div key={titulo} className={tarjeta}>
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#C9A46B] to-[#B08D57]"
            />
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#C9A46B] to-[#B08D57] flex items-center justify-center mb-4 shadow-lg">
              <Icono className="h-5 w-5 text-[#12394D]" />
            </div>
            <h4 className="text-base font-extrabold text-[#F3E7DC]">{t(titulo)}</h4>
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#C9A46B] mt-1">{t(s)}</p>
            <p className="mt-3 text-[14px] leading-relaxed text-[#F3E7DC]/75">
              {t(x).replace('{dias}', dias)}
            </p>
          </div>
        ))}
      </div>

      <p className="text-[13px] text-[#F3E7DC]/75 max-w-3xl">{t('cobro.independientes')}</p>

      <div className={tarjeta}>
        <h4 className="text-base font-extrabold text-[#F3E7DC]">{t('cobro.sim_titulo')}</h4>

        <div className="mt-4 flex flex-wrap gap-2">
          {(['general', 'fe'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFuente(f)
                setTexto('')
              }}
              className={`px-4 py-2 rounded-lg text-[13px] font-bold border transition-all ${
                fuente === f
                  ? 'bg-gradient-to-b from-[#C9A46B] to-[#B08D57] text-[#12394D] border-transparent shadow-md'
                  : 'bg-transparent text-[#F3E7DC] border-[#B08D57]/40 hover:border-[#B08D57]'
              }`}
            >
              {t(f === 'general' ? 'cobro.sim_general' : 'cobro.sim_fe')}
            </button>
          ))}
        </div>

        <div className="mt-4 grid md:grid-cols-2 gap-5 items-start">
          <div>
            <label className="block text-[12px] font-bold uppercase tracking-wider text-[#F3E7DC]/70 mb-2">
              {t('cobro.sim_monto')}
            </label>
            <input
              inputMode="numeric"
              value={texto ? new Intl.NumberFormat('es-CO').format(monto) : ''}
              onChange={(e) => setTexto(e.target.value)}
              placeholder={fuente === 'general' ? '300.000' : '60.000.000'}
              className="w-full rounded-xl border border-[#B08D57]/40 bg-white px-4 py-3 text-[#12394D] font-bold"
            />
            <div className="mt-4 rounded-xl bg-[#0E2B3B]/60 border border-[#B08D57]/30 p-4 space-y-1">
              {monto > 0 ? (
                <>
                  <p className="text-[13px] text-[#F3E7DC]/80">
                    {t('cobro.sim_porcentaje')}: <strong className="text-[#F3E7DC]">{porcentaje} %</strong>
                  </p>
                  <p className="text-[15px] text-[#F3E7DC]">
                    {t('cobro.sim_comision')}: <strong>{formato(comision)}</strong>
                  </p>
                </>
              ) : (
                <p className="text-[13px] text-[#F3E7DC]/70">{t('cobro.sim_cero')}</p>
              )}
            </div>
          </div>

          <ul className="space-y-1.5 text-[13px] text-[#F3E7DC]/80">
            {escala.map((e) => (
              <li key={e.etiqueta}>
                {e.etiqueta}: <strong className="text-[#F3E7DC]">{e.porcentaje} %</strong>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-[12px] text-[#F3E7DC]/65 leading-relaxed">{t('cobro.sim_aviso')}</p>
      </div>
    </div>
  )
}
