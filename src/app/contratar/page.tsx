'use client'

import React, { Suspense, useState } from 'react'
import { COBRO_COLOMBIA, COBRO_EXTERIOR, desglosarPrecio } from '@/lib/mediosDePago'
import { TEXTO_CONTRATO, textoContratoConAliado } from '@/lib/textoContrato'
import { PUNTOS_COMPROMISO, TITULO_COMPROMISO } from '@/lib/compromisoCliente'
import { useSearchParams } from 'next/navigation'
import { GlowButton } from '@/components/ui/GlowButton'
import { GlassCard } from '@/components/ui/GlassCard'
import { CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { BotonPagoBold } from '@/components/pagos/BotonPagoBold'
import { AcompanamientoPostGane } from '@/components/estructuracion/AcompanamientoPostGane'
import { ElegirPlan, ValorPlan } from '@/components/landing/PlanesOferta'
import { PrimeroDiagnostico, usePuertaPlanes } from '@/components/landing/PrimeroDiagnostico'
import { fechaEnDias, fechaLarga } from '@/lib/diagnosticoCita'
import { bonoVigente, compromisoOferta, contratoDeOferta, PLANES_SERVING, planServing, resumenOferta } from '@/lib/ofertaServing'
import { ResumenContrato } from '@/components/landing/ResumenContrato'
import { SubirDocumentoAlFirmar } from '@/components/estructuracion/SubirDocumentoAlFirmar'

import {
  PLAN_EMPRENDEDOR,
  NOMBRE_PLAN_EMPRENDEDOR,
  MONTO_EMPRENDEDOR_COP,
  comisionEmprendedor,
  INCLUYE_EMPRENDEDOR,
  DECLARACION_EMPRENDEDOR,
  ANEXO_EMPRENDEDOR,
  PRUEBAS_EMPRENDEDOR,
  anexoEmprendedorConAliado,
} from '@/lib/planEmprendedor'
import {
  PLAN_RECONSTRUIR,
  NOMBRE_PLAN_RECONSTRUIR,
  MONTO_RECONSTRUIR_COP,
  INCLUYE_RECONSTRUIR,
  DECLARACION_RECONSTRUIR,
  ANEXO_RECONSTRUIR,
  PRUEBAS_RECONSTRUIR,
  COMISION_RECONSTRUIR_PCT,
} from '@/lib/planReconstruir'
import { SubirPruebasAval } from '@/components/estructuracion/SubirPruebasAval'
import {
  PLAN_IMPULSO,
  NOMBRE_PLAN_IMPULSO,
  MONTO_IMPULSO_COP,
  INCLUYE_IMPULSO,
  DECLARACION_IMPULSO,
  PRUEBAS_IMPULSO,
  COMISION_IMPULSO_PCT,
  comisionConAliado,
  anexoImpulsoConComision,
} from '@/lib/planImpulso'
import {
  PLAN_VISTA_PREVIA,
  PRECIO_VISTA_PREVIA_USD,
  DIAS_PARA_ABONAR,
  DIAS_GUARDADO,
} from '@/lib/vistaPrevia'
import { COMPROMISO_MINIMA, CONTRATO_MINIMA, INCLUYE_MINIMA, NOMBRE_MINIMA, NO_INCLUYE_MINIMA } from '@/lib/estructuracionMinima'

const TASA_COP_POR_USD = 3493 // Actualizar periódicamente según la TRM del día

/**
 * Modalidades de estructuración.
 * Los planes de la oferta de la cita viven en src/lib/ofertaServing.ts. Los demás
 * (Impulso, Emprendedor, Reconstruir) solo se abren por link directo.
 */
const PLANES: Record<
  string,
  { nombre: string; montoCop: number; resumen: string; incluye: string[] }
> = {
  ...PLANES_SERVING,
  [PLAN_IMPULSO]: {
    nombre: NOMBRE_PLAN_IMPULSO,
    montoCop: MONTO_IMPULSO_COP,
    resumen: 'Tu proyecto formulado y un mes de búsqueda de convocatorias, con una postulación por semana.',
    incluye: INCLUYE_IMPULSO,
  },
  [PLAN_RECONSTRUIR]: {
    nombre: NOMBRE_PLAN_RECONSTRUIR,
    montoCop: MONTO_RECONSTRUIR_COP,
    resumen: 'Para quien vivió una crisis y quiere volver a empezar con un proyecto bien formulado.',
    incluye: INCLUYE_RECONSTRUIR,
  },
  [PLAN_EMPRENDEDOR]: {
    nombre: NOMBRE_PLAN_EMPRENDEDOR,
    montoCop: MONTO_EMPRENDEDOR_COP,
    resumen: 'Para emprendedores y MiPymes que no tienen los recursos para estructurar su proyecto.',
    incluye: INCLUYE_EMPRENDEDOR,
  },
}

/**
 * Fondo Emprender cobra distinto a las dos modalidades normales, porque por
 * debajo de cierto monto no se hace la estructuración completa.
 *
 * Los escalones:
 *   hasta $73.000.000             ->  $3.500.000 con IVA INCLUIDO
 *   de $73.000.001 a $150.000.000 ->  $7.000.000 + IVA
 *   más de $150.000.000           -> $10.000.000 + IVA
 *
 * Cambio del 27 de octubre de 2026: se eliminó el escalón de $2.000.000.
 * Aclarado el 13 de noviembre y confirmado el 30 de noviembre de 2026: el primer
 * escalón es de $3.500.000 CON IVA incluido. Su `valor` es la base sin IVA
 * (2.941.176); el total exacto de $3.500.000 está fijado en TOTAL_FIJO_CON_IVA
 * (src/lib/mediosDePago.ts).
 */
const ESCALONES_FONDO_EMPRENDER = [
  { hasta: 73000000, valor: 2941176, etiqueta: 'Hasta $73.000.000', precio: '$3.500.000 (IVA incluido)' },
  { hasta: 150000000, valor: 7000000, etiqueta: 'De $73.000.001 a $150.000.000', precio: '$7.000.000 + IVA' },
  { hasta: Infinity, valor: 10000000, etiqueta: 'Más de $150.000.000', precio: '$10.000.000 + IVA' },
]

function calcularPrecioFondoEmprender(montoSolicitado: number) {
  const escalon = ESCALONES_FONDO_EMPRENDER.find((e) => montoSolicitado <= e.hasta)
  return escalon ? escalon.valor : 10000000
}

function formatCOP(v: number) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v)
}

function ContratarContent() {
  const { t } = useTranslation()
  const searchParams = useSearchParams()
  // Si no llega ningún plan en la dirección, se le muestran las opciones en vez
  // de imponerle uno por defecto.
  const [planSlug, setPlanSlug] = useState<string>(searchParams.get('plan') || '')
  const [montoFondoEmprender, setMontoFondoEmprender] = useState(Number(searchParams.get('monto')) || 30000000)
  const esFondoEmprender = planSlug === 'fondo_emprender'
  // Un plan que no existe en la dirección también lleva a la lista, nunca a un plan por defecto.
  const planOferta = planServing(planSlug)
  const debeElegirPlan = !planOferta && !Object.hasOwn(PLANES, planSlug) && planSlug !== 'fondo_emprender' && planSlug !== PLAN_VISTA_PREVIA
  // Los planes de la cita no se abren en frío: primero el diagnóstico.
  const conPuerta = debeElegirPlan || planOferta !== null
  const puerta = usePuertaPlanes(conPuerta, searchParams.has('cita'))
  const esEmprendedor = planSlug === PLAN_EMPRENDEDOR
  const esImpulso = planSlug === PLAN_IMPULSO
  const esReconstruir = planSlug === PLAN_RECONSTRUIR
  // Estructuración mínima viable: US$97, precio único. El documento se queda con el cliente.
  const esVistaPrevia = planSlug === PLAN_VISTA_PREVIA
  // Los planes avalados piden declaración y prueba, y Serving aprueba antes del pago.
  const esAvalado = esEmprendedor || esReconstruir || esImpulso
  // Bono por pagar el 100 % el mismo día: el enlace de la cita trae la fecha.
  const [hoy] = useState(() => fechaEnDias(0))
  const conBono = bonoVigente(searchParams.get('cita'), hoy)
  // Planes con comisión de éxito propia que no cambia con el código de aliado.
  const comisionFija = esImpulso ? COMISION_IMPULSO_PCT : esReconstruir ? COMISION_RECONSTRUIR_PCT : null

  const plan = esFondoEmprender
    ? {
        nombre: 'Estructuración — Fondo Emprender',
        montoCop: calcularPrecioFondoEmprender(montoFondoEmprender),
        resumen: 'Estructuración orientada específicamente a la postulación al Fondo Emprender.',
        incluye: [] as string[],
      }
    : esVistaPrevia
      ? {
          nombre: NOMBRE_MINIMA,
          montoCop: 0,
          resumen: 'Lo esencial de tu proyecto en un documento que se queda contigo.',
          incluye: [] as string[],
        }
      : (PLANES[planSlug] || PLANES.esencial)
  const montoUsd = esVistaPrevia
    ? PRECIO_VISTA_PREVIA_USD
    : COBRO_EXTERIOR.precioUsdFijo[planSlug] ?? Math.round(plan.montoCop / TASA_COP_POR_USD)

  const [step, setStep] = useState<1 | 2>(1)
  // Fondo Emprender solo aplica en Colombia: arranca ya con Colombia elegido.
  const [pais, setPais] = useState<'colombia' | 'internacional' | null>(
    searchParams.get('plan') === 'fondo_emprender' ? 'colombia' : null
  )
  const [loading, setLoading] = useState(false)
  const [proyectoId, setProyectoId] = useState<string | null>(null)
  const [passwordTemporal, setPasswordTemporal] = useState<string | null>(null)
  // Si ya pagó los US$97 para ver su proyecto, el plan se firma sobre ese proyecto.
  const [desdeVistaPrevia, setDesdeVistaPrevia] = useState(false)
  const [abonoUsd, setAbonoUsd] = useState(0)
  // TRM del día (la misma que usa el cobro) para mostrar los US$97 en pesos + IVA en Colombia.
  const [tasaDia, setTasaDia] = useState<{ tasa: number; iva: number } | null>(null)
  React.useEffect(() => {
    if (!esVistaPrevia) return
    let vivo = true
    fetch('/api/tasa-cambio')
      .then((r) => r.json())
      .then((d) => {
        if (vivo && Number(d?.tasa) > 0) setTasaDia({ tasa: Number(d.tasa), iva: Number(d.iva) || 0.19 })
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [esVistaPrevia])
  const vistaPreviaCop = tasaDia
    ? (() => {
        const base = Math.round((PRECIO_VISTA_PREVIA_USD * tasaDia.tasa) / 1000) * 1000
        return { base, total: base + Math.round(base * tasaDia.iva) }
      })()
    : null
  const textoPrecioVistaPrevia =
    pais === 'colombia'
      ? vistaPreviaCop
        ? `${formatCOP(vistaPreviaCop.base)} + IVA (${formatCOP(vistaPreviaCop.total)} en total), equivalente a US$${PRECIO_VISTA_PREVIA_USD} con la TRM de hoy`
        : `El equivalente de US$${PRECIO_VISTA_PREVIA_USD} en pesos con la TRM de hoy, más IVA`
      : `US$${PRECIO_VISTA_PREVIA_USD}`
  const [error, setError] = useState('')
  const [verticalDiagnostico, setVerticalDiagnostico] = useState<string | null>(null)
  const [contratoLeido, setContratoLeido] = useState(false)
  // Cómo prefiere pagar el cliente en Colombia: en dos partes o todo de una vez.
  // El Plan Impulso siempre se paga en un solo contado.
  const [formaPago, setFormaPago] = useState<'dos_cuotas' | 'una_vez'>(
    searchParams.get('plan') === PLAN_IMPULSO || searchParams.get('plan') === PLAN_RECONSTRUIR ? 'una_vez' : 'dos_cuotas'
  )

  React.useEffect(() => {
    const guardado = sessionStorage.getItem('diagnostico_vertical_principal')
    if (guardado) setVerticalDiagnostico(guardado)
  }, [])

  const [formData, setFormData] = useState({
    nombreCliente: '',
    nombreIniciativa: '',
    correoCliente: '',
    whatsapp: '',
    aceptaTerminos: false,
    autorizaDatos: false,
    aceptaCompromiso: false,
    declaracionBajosRecursos: false,
  })

  // Código de aliado: llega en el enlace (?aliado=LORENA) o lo escribe el cliente.
  const [codigoAliado, setCodigoAliado] = useState((searchParams.get('aliado') || '').toUpperCase())
  const [aliado, setAliado] = useState<{ codigo: string; nombre: string; porcentaje: number } | null>(null)
  const [estadoAliado, setEstadoAliado] = useState<'' | 'buscando' | 'invalido'>('')

  const validarAliado = async (codigo: string) => {
    const limpio = codigo.trim().toUpperCase().replace(/\s+/g, '')
    if (!limpio) {
      setAliado(null)
      setEstadoAliado('')
      return
    }
    setEstadoAliado('buscando')
    try {
      const res = await fetch('/api/aliados/validar?codigo=' + encodeURIComponent(limpio))
      const d = await res.json()
      if (d.valido) {
        setAliado({ codigo: d.codigo, nombre: d.nombre, porcentaje: d.porcentaje })
        setEstadoAliado('')
      } else {
        setAliado(null)
        setEstadoAliado('invalido')
      }
    } catch {
      setAliado(null)
      setEstadoAliado('invalido')
    }
  }

  // Si el código vino en el enlace, se valida apenas se abre la página.
  React.useEffect(() => {
    const inicial = (searchParams.get('aliado') || '').trim()
    if (inicial) validarAliado(inicial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Comisión de éxito propia del plan elegido (Impulso, Reconstruir o Emprendedor).
  const comisionPlan = comisionFija !== null ? comisionConAliado(comisionFija, aliado?.porcentaje) : esEmprendedor ? comisionEmprendedor(aliado?.porcentaje) : null

  const contratoBase = esVistaPrevia ? CONTRATO_MINIMA : planOferta ? contratoDeOferta(planOferta, conBono ? fechaLarga(hoy) : undefined) : TEXTO_CONTRATO
  const textoContratoFinal = aliado ? textoContratoConAliado(contratoBase, aliado.porcentaje) : contratoBase
  const puntosCompromiso = esVistaPrevia ? COMPROMISO_MINIMA : planOferta ? compromisoOferta(planOferta) : PUNTOS_COMPROMISO
  // Los planes nuevos todavía no tienen valor fijo en dólares: el cliente de otro país lo pide por WhatsApp.
  const faltaValorUsd = planOferta !== null && pais === 'internacional' && !COBRO_EXTERIOR.precioUsdFijo[planSlug]
  const anexoEmprendedorFinal = aliado ? anexoEmprendedorConAliado(comisionEmprendedor(aliado.porcentaje)) : ANEXO_EMPRENDEDOR

  const handleFirmar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.aceptaTerminos || !formData.autorizaDatos || !formData.aceptaCompromiso || !pais) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/proyectos/crear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombreCliente: formData.nombreCliente,
          correoCliente: formData.correoCliente,
          whatsapp: formData.whatsapp,
          nombreIniciativa: formData.nombreIniciativa,
          planPago: planSlug,
          montoCop: plan.montoCop,
          montoUsd,
          pais,
          verticalDiagnostico,
          declaracionBajosRecursos: formData.declaracionBajosRecursos,
          autorizaDatos: formData.autorizaDatos,
          codigoAliado: aliado?.codigo || null,
          pagoCompleto: formaPago === 'una_vez',
          cita: searchParams.get('cita'),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error al crear el proyecto')
      setProyectoId(data.proyectoId)
      setPasswordTemporal(data.passwordTemporal || null)
      setDesdeVistaPrevia(data.desdeVistaPrevia === true)
      setAbonoUsd(Number(data.abonoUsd) || 0)
      setStep(2)
    } catch (err: any) {
      setError(err.message || 'Hubo un problema. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const mensajeWhatsapp = 'Hola, firme el contrato para el plan ' + plan.nombre + ' (proyecto ' + proyectoId + '). Aqui esta mi comprobante de pago.'
  const mensajeWhatsappUrl = 'https://wa.me/573123335966?text=' + encodeURIComponent(mensajeWhatsapp)
  const mensajeGlobal66 = 'Hola, firmé el contrato para el plan ' + plan.nombre + ' (proyecto ' + proyectoId + '). Quiero pagar por Global66.'
  const mensajeGlobal66Url = 'https://wa.me/573123335966?text=' + encodeURIComponent(mensajeGlobal66)

  const elegirPlan = (slug: string) => {
    setPlanSlug(slug)
    if (slug === 'fondo_emprender') setPais('colombia')
    window.scrollTo({ top: 0 })
  }

  if (conPuerta && puerta.estado === 'revisando') return <div className="min-h-screen bg-[#F3E7DC]" />
  if (conPuerta && puerta.estado === 'cerrada') return <PrimeroDiagnostico aliado={(searchParams.get('aliado') || '').slice(0, 40)} onYaTuveCita={puerta.abrir} />
  if (debeElegirPlan) return <ElegirPlan onElegir={elegirPlan} bono={conBono} />

  return (
    <div className="min-h-screen bg-color-base-100 py-16 px-4">
      <div className="max-w-2xl mx-auto">
        <GlassCard className="p-8 md:p-10 space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-balance text-3xl md:text-4xl font-extrabold tracking-tight text-color-base-content">
              {plan.nombre}
            </h1>
            {step === 1 && !searchParams.get('plan') && (
              <button type="button" onClick={() => elegirPlan('')} className="text-base font-bold text-color-base-content underline underline-offset-4">
                Ver los otros planes
              </button>
            )}
            {planOferta ? (
              <p className="text-base text-color-base-content">{planOferta.resumen}</p>
            ) : (
            <p className={esVistaPrevia ? 'text-base text-color-base-content' : 'text-color-base-content/60 text-sm'}>
              {esVistaPrevia
                ? plan.resumen
                : plan.montoCop === 0
                ? 'Sin costo de estructuración · solo comisión de éxito si el proyecto es aprobado'
                : pais === 'internacional'
                  ? `$${montoUsd.toLocaleString('en-US')} USD · pago único`
                  : pais === 'colombia'
                    ? `${desglosarPrecio(plan.montoCop).baseConSufijo} · ${desglosarPrecio(plan.montoCop).totalConEtiqueta}`
                    : `${desglosarPrecio(plan.montoCop).baseConSufijo} · ${desglosarPrecio(plan.montoCop).totalConEtiqueta} · Otros países: $${montoUsd.toLocaleString('en-US')} USD`}
            </p>
            )}
          </div>

          {step === 1 && planOferta && (
            <ValorPlan
              slug={planSlug}
              plan={planOferta}
              internacional={pais === 'internacional'}
              formaPago={formaPago}
              onFormaPago={setFormaPago}
              comisionAliado={aliado?.porcentaje}
              bono={conBono}
            />
          )}

          {step === 1 && esVistaPrevia && (
            <section className="space-y-6 text-color-base-content">
              <div className="rounded-2xl border border-[#B08D57] p-6 text-center">
                <p className="text-4xl font-extrabold">US${PRECIO_VISTA_PREVIA_USD}</p>
                <p className="mt-2 text-base">
                  {pais === 'internacional'
                    ? 'Pago único, sin IVA'
                    : vistaPreviaCop
                      ? `En Colombia hoy: ${formatCOP(vistaPreviaCop.total)}, IVA incluido`
                      : 'En Colombia, su equivalente en pesos con la TRM del día, más IVA'}
                </p>
              </div>
              <div>
                <h2 className="text-lg font-extrabold">Lo que recibes</h2>
                <ul className="mt-3 space-y-2 text-base">
                  {INCLUYE_MINIMA.map((x) => (
                    <li key={x} className="flex gap-3">
                      <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-[#F3E7DC] p-5 text-[#12394D]">
                <h2 className="text-lg font-extrabold">No es la estructuración completa</h2>
                <p className="mt-2 text-base">Te sirve para avanzar por tu cuenta. Esto no viene incluido:</p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-base">
                  {NO_INCLUYE_MINIMA.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {step === 1 && esFondoEmprender && (
            <fieldset className="space-y-2">
              <legend className="mb-3 text-lg font-extrabold text-color-base-content">¿Cuánto vas a pedirle al Fondo Emprender?</legend>
              {ESCALONES_FONDO_EMPRENDER.map((e) => (
                <label key={e.etiqueta} className="flex cursor-pointer items-center gap-3 rounded-xl border border-color-base-300 p-4 text-base text-color-base-content">
                  <input
                    type="radio"
                    name="monto-fondo"
                    checked={calcularPrecioFondoEmprender(montoFondoEmprender) === e.valor}
                    onChange={() => setMontoFondoEmprender(e.hasta === Infinity ? 150000001 : e.hasta)}
                    className="h-5 w-5 accent-[#153F55]"
                  />
                  <span>
                    {e.etiqueta}: <strong>{e.precio}</strong>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {step === 1 && (
            <form onSubmit={handleFirmar} className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-color-base-content/70 mb-2">
                    {t('contratar.campo_nombre')}
                  </label>
                  <input
                    required
                    value={formData.nombreCliente}
                    onChange={(e) => setFormData({ ...formData, nombreCliente: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-color-base-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-color-base-content/70 mb-2">
                    {t('contratar.campo_proyecto')}
                  </label>
                  <input
                    value={formData.nombreIniciativa}
                    onChange={(e) => setFormData({ ...formData, nombreIniciativa: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-color-base-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-color-base-content/70 mb-2">
                    {t('contratar.campo_correo')}
                  </label>
                  <input
                    required
                    type="email"
                    value={formData.correoCliente}
                    onChange={(e) => setFormData({ ...formData, correoCliente: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-color-base-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-color-base-content/70 mb-2">
                    {t('contratar.campo_whatsapp')}
                  </label>
                  <input
                    required
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-color-base-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-color-base-content/70 mb-2">
                  {t('contratar.pregunta_pais')}
                </label>
                {esFondoEmprender && (
                  <p className="text-xs text-color-base-content/70 mb-2">
                    El Fondo Emprender aplica solo para Colombia.
                  </p>
                )}
                <div className={esFondoEmprender ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-2 gap-3'}>
                  <button
                    type="button"
                    onClick={() => setPais('colombia')}
                    className={`p-4 rounded-xl border text-sm font-bold transition-all ${pais === 'colombia' ? 'border-color-primary bg-color-primary/10' : 'border-color-base-300'}`}
                  >
                    {t('contratar.pais_colombia')}
                  </button>
                  {!esFondoEmprender && <button
                    type="button"
                    onClick={() => setPais('internacional')}
                    className={`p-4 rounded-xl border text-sm font-bold transition-all ${pais === 'internacional' ? 'border-color-primary bg-color-primary/10' : 'border-color-base-300'}`}
                  >
                    {t('contratar.pais_internacional')}
                  </button>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-color-base-content/70 mb-2">
                  Código de aliado (opcional)
                </label>
                <input
                  value={codigoAliado}
                  onChange={(e) => setCodigoAliado(e.target.value.toUpperCase())}
                  onBlur={() => validarAliado(codigoAliado)}
                  placeholder="Si te recomendó un aliado, escribe su código"
                  className="w-full px-4 py-3 rounded-xl border border-color-base-300 text-sm"
                />
                {estadoAliado === 'buscando' && (
                  <p className="text-xs text-color-base-content/60 mt-1">Revisando el código...</p>
                )}
                {estadoAliado === 'invalido' && (
                  <p className="text-xs text-red-600 font-bold mt-1">
                    Ese código no existe. Revísalo, o déjalo en blanco para continuar sin código.
                  </p>
                )}
                {aliado && esVistaPrevia && (
                  <p className="text-sm text-emerald-300 font-bold mt-1">Código válido: llegaste recomendado por {aliado.nombre}.</p>
                )}
                {aliado && !esVistaPrevia && (
                  <p className="text-xs text-emerald-300 font-bold mt-1">
                    {comisionPlan !== null
                      ? `Código válido: llegaste recomendado por ${aliado.nombre}. En este plan tu comisión de éxito es del ${comisionPlan} %, como dice el anexo del contrato de abajo.`
                      : `Código válido: llegaste recomendado por ${aliado.nombre}. Tu comisión de éxito queda en ${aliado.porcentaje} %, y así aparece en el contrato de abajo.`}
                  </p>
                )}
              </div>

              {esEmprendedor && (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-widest text-amber-800">
                    Este plan es solo para quien no tiene recursos
                  </h4>
                  <p className="text-xs text-amber-800">
                    Si tu empresa sí cuenta con recursos, te corresponde Estructuración Estratégica o Estructuración Élite.
                    Serving revisa cada solicitud antes de habilitar el pago.
                  </p>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.declaracionBajosRecursos}
                      onChange={(e) => setFormData({ ...formData, declaracionBajosRecursos: e.target.checked })}
                      className="mt-1"
                    />
                    <span className="text-xs font-bold text-amber-900">{DECLARACION_EMPRENDEDOR}</span>
                  </label>
                </div>
              )}

              {esImpulso && (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                  <h4 className="text-lg font-extrabold text-amber-900">Este plan es para emprendedores que están empezando</h4>
                  <p className="text-base text-amber-900">
                    Al terminar de firmar te pedimos la matrícula de tu negocio o tu RUT. Si no tienes ninguno, basta con esta declaración. Revisamos tu solicitud antes de habilitar el pago.
                  </p>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.declaracionBajosRecursos}
                      onChange={(e) => setFormData({ ...formData, declaracionBajosRecursos: e.target.checked })}
                      className="mt-1 h-5 w-5 shrink-0"
                    />
                    <span className="text-base font-bold text-amber-900">{DECLARACION_IMPULSO}</span>
                  </label>
                </div>
              )}

              {esReconstruir && (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-widest text-amber-800">
                    Este plan es solo para quien vivió una crisis
                  </h4>
                  <p className="text-xs text-amber-800">
                    Al terminar de firmar te pedimos una prueba sencilla. Serving la revisa antes de habilitar el pago.
                  </p>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.declaracionBajosRecursos}
                      onChange={(e) => setFormData({ ...formData, declaracionBajosRecursos: e.target.checked })}
                      className="mt-1"
                    />
                    <span className="text-xs font-bold text-amber-900">{DECLARACION_RECONSTRUIR}</span>
                  </label>
                </div>
              )}

              {esVistaPrevia ? (
                <div className="space-y-3 rounded-2xl border border-color-base-content/20 p-5 text-base text-color-base-content">
                  <h2 className="text-lg font-extrabold">Cómo funciona</h2>
                  <p>Pagas una sola vez y nos envías tu documento. En unos 5 días hábiles descargas el tuyo desde tu panel.</p>
                  <p>Guardamos una copia {DIAS_GUARDADO} días. Lo que descargues es tuyo para siempre.</p>
                  <p>
                    ¿Después quieres la estructuración completa? Si contratas cualquiera de los planes que vemos en la cita en los {DIAS_PARA_ABONAR} días
                    siguientes a que quede listo, te descontamos los US${PRECIO_VISTA_PREVIA_USD}.
                  </p>
                </div>
              ) : (
              <ResumenContrato
                textos={planOferta ? resumenOferta(planOferta) : undefined}
                unMes={esEmprendedor || esImpulso || esReconstruir}
                comisionPct={
                  comisionPlan ?? (aliado ? aliado.porcentaje : undefined)
                }
              />
              )}

              <div className="p-5 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-color-base-content">
                  {t('contratar.titulo_contrato')}
                </h4>
                <div
                  onScroll={(e) => {
                    const el = e.currentTarget
                    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10) {
                      setContratoLeido(true)
                    }
                  }}
                  className="text-xs text-[#1f1f1f] max-h-56 overflow-y-auto leading-relaxed pr-2 whitespace-pre-line border border-color-base-content/10 rounded-xl p-3 bg-white"
                >
                  {esEmprendedor
                    ? textoContratoFinal + '\n\n' + anexoEmprendedorFinal
                    : esImpulso
                      ? textoContratoFinal + '\n\n' + anexoImpulsoConComision(comisionPlan ?? COMISION_IMPULSO_PCT)
                      : esReconstruir
                        ? textoContratoFinal + '\n\n' + ANEXO_RECONSTRUIR
                        : textoContratoFinal}
                </div>
                {!contratoLeido && (
                  <p className="text-[10px] text-amber-600 font-bold">
                    {t('contratar.aviso_scroll')}
                  </p>
                )}
                <label className={cn("flex items-start gap-3", contratoLeido ? "cursor-pointer" : "cursor-not-allowed opacity-50")}>
                  <input
                    type="checkbox"
                    disabled={!contratoLeido}
                    checked={formData.aceptaTerminos}
                    onChange={(e) => setFormData({ ...formData, aceptaTerminos: e.target.checked })}
                    className="mt-1"
                  />
                  <span className="text-xs font-bold text-color-base-content">
                    {t('contratar.checkbox_acepto')}
                  </span>
                </label>
                <label className={cn("flex items-start gap-3", contratoLeido ? "cursor-pointer" : "cursor-not-allowed opacity-50")}>
                  <input
                    type="checkbox"
                    disabled={!contratoLeido}
                    checked={formData.autorizaDatos}
                    onChange={(e) => setFormData({ ...formData, autorizaDatos: e.target.checked })}
                    className="mt-1"
                  />
                  <span className="text-xs font-bold text-color-base-content">
                    Autorizo el tratamiento de mis datos personales (habeas data) para {esVistaPrevia ? 'elaborar mi documento' : 'estructurar mi proyecto y buscar convocatorias'}.
                  </span>
                </label>
              </div>

              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-[#1f1f1f]">
                  {TITULO_COMPROMISO}
                </h4>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#1f1f1f] leading-relaxed">
                  {puntosCompromiso.map((punto) => (
                    <li key={punto}>{punto}</li>
                  ))}
                </ol>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.aceptaCompromiso}
                    onChange={(e) => setFormData({ ...formData, aceptaCompromiso: e.target.checked })}
                    className="mt-1"
                  />
                  <span className="text-xs font-bold text-[#1f1f1f]">
                    He leído y acepto mi compromiso con la plataforma.
                  </span>
                </label>
              </div>

              {error && <p className="text-xs text-red-500 font-bold">{error}</p>}

              {faltaValorUsd && (
                <a
                  href={'https://wa.me/573123335966?text=' + encodeURIComponent(`Hola, quiero contratar ${plan.nombre} desde otro país. ¿Cuál es su valor en dólares?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border-2 border-[#B08D57] p-4 text-center text-base font-extrabold text-color-base-content"
                >
                  Pedir el valor en dólares por WhatsApp
                </a>
              )}

              <GlowButton
                type="submit"
                disabled={!formData.aceptaTerminos || !formData.autorizaDatos || !formData.aceptaCompromiso || !pais || faltaValorUsd || loading || (esAvalado && !formData.declaracionBajosRecursos)}
                className="w-full py-4 text-sm font-black uppercase tracking-widest"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : t('contratar.boton_firmar')}
              </GlowButton>
            </form>
          )}

          {step === 2 && esAvalado && (
            <div className="space-y-6 text-center">
              <CheckCircle2 className="h-14 w-14 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-black text-color-base-content">Recibimos tu solicitud</h2>
              <p className="text-sm text-color-base-content/70 max-w-md mx-auto">
                Serving va a revisar que este plan sea el adecuado para ti. Cuando te aprueben, te avisamos
                por WhatsApp y por correo, y ahí se habilita el pago. Todavía no tienes que pagar nada.
              </p>
              {proyectoId && (
                <SubirPruebasAval
                  proyectoId={proyectoId}
                  correo={formData.correoCliente}
                  passwordTemporal={passwordTemporal}
                  titulo={esReconstruir ? 'Sube tu prueba de la crisis (basta una)' : esImpulso ? 'Muéstranos que estás empezando' : 'Sube estos dos documentos'}
                  lista={esReconstruir ? PRUEBAS_RECONSTRUIR : esImpulso ? PRUEBAS_IMPULSO : PRUEBAS_EMPRENDEDOR}
                />
              )}
              {proyectoId && (
                <SubirDocumentoAlFirmar
                  proyectoId={proyectoId}
                  correo={formData.correoCliente}
                  passwordTemporal={passwordTemporal}
                  cuandoArranca="Tu documento queda guardado y el programa arranca solo cuando se apruebe tu solicitud y se confirme el pago."
                />
              )}
              {passwordTemporal && (
                <div className="text-left p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                    {t('contratar.acceso_titulo')}
                  </p>
                  <p className="text-sm text-[#12394D]">
                    {t('contratar.acceso_correo')} <strong>{formData.correoCliente}</strong>
                  </p>
                  <p className="text-sm text-[#12394D]">
                    {t('contratar.acceso_password')} <strong className="font-mono">{passwordTemporal}</strong>
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 2 && esVistaPrevia && (
            <div className="space-y-6 text-center">
              <CheckCircle2 className="h-14 w-14 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-black text-color-base-content">Falta un paso: el pago</h2>
              <p className="text-sm text-color-base-content/70 max-w-md mx-auto">
                Apenas se confirme el pago y tengamos tu documento, empezamos. Te avisamos por correo cuando esté listo
                para que lo descargues.
              </p>
              {proyectoId && (
                <SubirDocumentoAlFirmar
                  proyectoId={proyectoId}
                  correo={formData.correoCliente}
                  passwordTemporal={passwordTemporal}
                  cuandoArranca="Tu documento queda guardado y empezamos apenas se confirme el pago."
                />
              )}
              {passwordTemporal && (
                <div className="text-left p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                    {t('contratar.acceso_titulo')}
                  </p>
                  <p className="text-sm text-[#12394D]">
                    {t('contratar.acceso_correo')} <strong>{formData.correoCliente}</strong>
                  </p>
                  <p className="text-sm text-[#12394D]">
                    {t('contratar.acceso_password')} <strong className="font-mono">{passwordTemporal}</strong>
                  </p>
                </div>
              )}
              {proyectoId && (
                <div className="text-left p-6 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-4">
                  <p className="text-sm font-bold text-color-base-content">Valor: {textoPrecioVistaPrevia}</p>
                  <BotonPagoBold
                    endpoint="/api/proyectos/bold/iniciar"
                    campoId="proyectoId"
                    id={proyectoId}
                    texto="Pagar"
                  />
                </div>
              )}
            </div>
          )}

          {step === 2 && !esAvalado && !esVistaPrevia && (
            <div className="space-y-6 text-center">
              <CheckCircle2 className="h-14 w-14 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-black text-color-base-content">{t('contratar.titulo_exito')}</h2>
              {desdeVistaPrevia && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 text-left">
                  {abonoUsd > 0
                    ? `Tu proyecto ya está estructurado y te descontamos los US$${abonoUsd} que pagaste para verlo. El botón de pago automático ya cobra el valor con el descuento.`
                    : 'Tu proyecto ya está estructurado: seguimos desde donde quedó.'}
                </div>
              )}
              {proyectoId && !desdeVistaPrevia && (
                <SubirDocumentoAlFirmar
                  proyectoId={proyectoId}
                  correo={formData.correoCliente}
                  passwordTemporal={passwordTemporal}
                  cuandoArranca="Tu documento queda guardado y el programa arranca solo apenas se confirme tu pago."
                />
              )}
              {passwordTemporal && (
                <div className="text-left p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                    {t('contratar.acceso_titulo')}
                  </p>
                  <p className="text-sm text-[#12394D]">
                    {t('contratar.acceso_correo')} <strong>{formData.correoCliente}</strong>
                  </p>
                  <p className="text-sm text-[#12394D]">
                    {t('contratar.acceso_password')} <strong className="font-mono">{passwordTemporal}</strong>
                  </p>
                  <p className="text-xs text-[#12394D]/60 pt-1">
                    {t('contratar.acceso_nota_1')}{' '}
                    <a href="/login" className="text-color-primary underline">/login</a>
                    {t('contratar.acceso_nota_2')}
                  </p>
                </div>
              )}

              {/* Cómo se cobra se decide en src/lib/mediosDePago.ts, no aquí. */}
              {pais === 'colombia' && COBRO_COLOMBIA.modo === 'transferencia' && COBRO_COLOMBIA.cuenta ? (
                <div className="text-left p-6 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-5">
                  <div>
                    <p className="text-sm font-bold text-color-base-content">{t('contratar.transferencia_titulo')}</p>
                    {(() => {
                      const precio = desglosarPrecio(plan.montoCop)
                      if (precio.base === 0) {
                        return (
                          <p className="text-sm text-color-base-content/70 mt-1">
                            No hay que pagar nada por la estructuración. Solo se cobra la
                            comisión de éxito si el proyecto resulta aprobado y desembolsado.
                          </p>
                        )
                      }
                      if (precio.anticipoConIva === 0) {
                        return (
                          <p className="text-sm text-color-base-content/70 mt-1">
                            {t('contratar.valor_label')} {precio.baseConSufijo} · {precio.totalConEtiqueta}
                          </p>
                        )
                      }
                      return (
                        <div className="mt-2 space-y-2">
                          {!planOferta && !esImpulso && !esReconstruir && <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('contratar.forma_pago_titulo')}>
                            {([
                              { valor: 'dos_cuotas', clave: 'contratar.forma_pago_dos' },
                              { valor: 'una_vez', clave: 'contratar.forma_pago_una' },
                            ] as const).map((op) => (
                              <button
                                key={op.valor}
                                type="button"
                                role="radio"
                                aria-checked={formaPago === op.valor}
                                onClick={() => setFormaPago(op.valor)}
                                className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                                  formaPago === op.valor
                                    ? 'border-color-primary bg-color-primary/10 text-color-primary'
                                    : 'border-color-base-content/15 text-color-base-content/70 hover:border-color-primary/40'
                                }`}
                              >
                                {t(op.clave)}
                              </button>
                            ))}
                          </div>}
                          {formaPago === 'una_vez' ? (
                            <p className="text-sm font-bold text-color-base-content">
                              {t('contratar.forma_pago_total')} {precio.totalTexto}
                            </p>
                          ) : (
                            <>
                              <p className="text-sm font-bold text-color-base-content">
                                {planOferta ? 'Hoy, el 50 %:' : t('contratar.anticipo_label')} {precio.anticipoConIvaTexto}
                              </p>
                              <p className="text-sm text-color-base-content/70">
                                {planOferta ? 'En un mes, el resto:' : t('contratar.saldo_label')} {precio.saldoConIvaTexto}
                              </p>
                            </>
                          )}
                          <p className="text-xs text-color-base-content/60 pt-1">
                            {precio.baseConSufijo} · {precio.totalConEtiqueta}
                          </p>
                        </div>
                      )
                    })()}
                  </div>

                  {proyectoId && desglosarPrecio(plan.montoCop).base > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-black uppercase tracking-widest text-color-primary">
                        Pago automático
                      </p>
                      <BotonPagoBold
                        endpoint="/api/proyectos/bold/iniciar"
                        campoId="proyectoId"
                        id={proyectoId}
                        extra={{ pagoCompleto: formaPago === 'una_vez' }}
                      />
                    </div>
                  )}

                  {COBRO_COLOMBIA.cuenta.llaves?.length ? (
                    <div className="rounded-xl border border-color-primary/25 bg-color-primary/5 p-4 space-y-1.5">
                      <p className="text-xs font-black uppercase tracking-widest text-color-primary">
                        {t('contratar.llave_titulo')}
                      </p>
                      {COBRO_COLOMBIA.cuenta.llaves.map((llave) => (
                        <p key={llave.valor} className="text-sm text-color-base-content">
                          {llave.etiqueta}: <strong>{llave.valor}</strong>
                        </p>
                      ))}
                      <p className="text-xs text-color-base-content/60 pt-1">{t('contratar.llave_nota')}</p>
                    </div>
                  ) : null}

                  <div className="space-y-1">
                    <p className="text-xs font-black uppercase tracking-widest text-color-base-content/60">
                      {t('contratar.transferencia_alterna')}
                    </p>
                    <p className="text-sm text-color-base-content/70">
                      {t('contratar.banco_label')} {COBRO_COLOMBIA.cuenta.banco}
                      {COBRO_COLOMBIA.cuenta.codigoEntidad ? ` (código ${COBRO_COLOMBIA.cuenta.codigoEntidad})` : ''}
                    </p>
                    <p className="text-sm text-color-base-content/70">
                      {t('contratar.cuenta_label')} {COBRO_COLOMBIA.cuenta.tipo} · {COBRO_COLOMBIA.cuenta.numero}
                    </p>
                    <p className="text-sm text-color-base-content/70">
                      {t('contratar.titular_label')} {COBRO_COLOMBIA.cuenta.titular} · NIT {COBRO_COLOMBIA.cuenta.nit}
                    </p>
                    <p className="text-xs text-color-base-content/50 pt-1">
                      {t('contratar.transferencia_alterna_nota')}
                    </p>
                  </div>

                  <p className="text-xs text-color-base-content/50 border-t border-color-base-content/10 pt-3">
                    {t('contratar.transferencia_nota')}
                  </p>
                </div>
              ) : pais === 'colombia' ? (
                <div className="text-left p-6 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-2">
                  <p className="text-sm font-bold text-color-base-content">{t('contratar.factura_titulo')}</p>
                  <p className="text-sm text-color-base-content/70 leading-relaxed">{t('contratar.factura_texto')}</p>
                  {(() => {
                    const precio = desglosarPrecio(plan.montoCop)
                    if (precio.base === 0) {
                      return (
                        <p className="text-sm text-color-base-content/70 pt-1">
                          No hay que pagar nada por la estructuración. Solo se cobra la
                          comisión de éxito si el proyecto resulta aprobado y desembolsado.
                        </p>
                      )
                    }
                    if (precio.anticipoConIva === 0) {
                      return (
                        <p className="text-sm text-color-base-content/70 pt-1">
                          {t('contratar.valor_label')} {pais === 'colombia' ? `${precio.baseConSufijo} · ${precio.totalConEtiqueta}` : `$${montoUsd.toLocaleString('en-US')} USD`}
                        </p>
                      )
                    }
                    return (
                      <div className="pt-2 space-y-1">
                        <p className="text-sm font-bold text-color-base-content">
                          {t('contratar.anticipo_label')} {precio.anticipoConIvaTexto}
                        </p>
                        <p className="text-sm text-color-base-content/70">
                          {t('contratar.saldo_label')} {precio.saldoConIvaTexto}
                        </p>
                        <p className="text-xs text-color-base-content/50">
                          {precio.baseConSufijo} · {precio.totalConEtiqueta}
                        </p>
                      </div>
                    )
                  })()}
                </div>
              ) : (
                <div className="text-left p-6 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-4">
                  <p className="text-sm font-bold text-color-base-content">
                    {t('contratar.pago_usd_prefijo')} ${montoUsd.toLocaleString('en-US')} USD
                  </p>
                  {proyectoId && (
                    <BotonPagoBold
                      endpoint="/api/proyectos/bold/iniciar"
                      campoId="proyectoId"
                      id={proyectoId}
                      texto="Pagar con tarjeta"
                    />
                  )}
                </div>
              )}

              <div className="text-left p-5 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-2">
                <p className="text-sm font-bold text-color-base-content">¿Prefieres pagar por Global66?</p>
                <p className="text-sm text-color-base-content/90 leading-relaxed">
                  Si no puedes o no quieres pagar con Bold, también puedes pagar por Global66 desde
                  cualquiera de los países habilitados. Escríbenos por WhatsApp y te enviamos los datos para hacerlo.
                </p>
                <a
                  href={mensajeGlobal66Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-color-primary hover:underline"
                >
                  Pagar por Global66 (WhatsApp)
                </a>
              </div>

                <a href={mensajeWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-color-primary hover:underline"
              >
                {COBRO_COLOMBIA.modo === 'transferencia' && COBRO_COLOMBIA.cuenta
                  ? t('contratar.boton_whatsapp')
                  : t('contratar.boton_whatsapp_factura')}
              </a>

              <div className="flex items-center justify-center gap-2 text-[10px] text-color-base-content/40 uppercase tracking-widest font-black pt-4">
                <ShieldCheck className="h-3 w-3" />
                {t('contratar.footer_seguridad')}
              </div>
            </div>
          )}
        </GlassCard>
        {step === 1 && planOferta && (
          <div className="mt-8">
            <AcompanamientoPostGane />
          </div>
        )}
      </div>
    </div>
  )
}

export default function ContratarPage() {
  return (
    <Suspense fallback={null}>
      <ContratarContent />
    </Suspense>
  )
}
