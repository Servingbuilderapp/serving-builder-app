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
import { ExplicacionIaYEquipo } from '@/components/landing/ExplicacionIaYEquipo'
import { CobroEnDosCuadros } from '@/components/landing/CobroEnDosCuadros'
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
  COMISION_IMPULSO_PCT,
  comisionConAliado,
  anexoImpulsoConComision,
} from '@/lib/planImpulso'
import {
  PLAN_VISTA_PREVIA,
  NOMBRE_VISTA_PREVIA,
  PRECIO_VISTA_PREVIA_USD,
  DIAS_PARA_ABONAR,
  DIAS_GUARDADO,
} from '@/lib/vistaPrevia'

const TASA_COP_POR_USD = 3493 // Actualizar periódicamente según la TRM del día

/**
 * Modalidades de estructuración.
 * El identificador (esencial / completo) NO se cambia: es el que queda guardado
 * en la base de datos de los proyectos. Lo que cambia es el nombre visible.
 */
const PLANES: Record<
  string,
  { nombre: string; montoCop: number; resumen: string; incluye: string[] }
> = {
  esencial: {
    nombre: 'Estructuración Estratégica',
    montoCop: 12000000,
    resumen: 'Formulación completa de tu proyecto y dos meses buscando convocatorias.',
    incluye: [
      'Diagnóstico incluido',
      'Formulación completa del proyecto',
      '2 meses de búsqueda de convocatorias',
      'Encaje con los términos de referencia',
      'Ayuda para postular a la primera convocatoria',
      '1 mes de cortesía (de 2 a 3 meses) si no se consiguen convocatorias acordes',
    ],
  },
  completo: {
    nombre: 'Estructuración Élite',
    montoCop: 17000000,
    resumen: 'El acompañamiento más completo: tres meses de búsqueda y encaje prioritario.',
    incluye: [
      'Todo lo de la Estructuración Estratégica',
      '3 meses de búsqueda de convocatorias',
      'Encaje prioritario con los términos de referencia',
      '1 mes de cortesía (de 3 a 4 meses) si no se consiguen convocatorias acordes',
      'Atención prioritaria',
    ],
  },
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
export const ESCALONES_FONDO_EMPRENDER = [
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
  const montoFondoEmprender = Number(searchParams.get('monto')) || 30000000
  const esFondoEmprender = planSlug === 'fondo_emprender'
  const debeElegirPlan = !planSlug
  const esEmprendedor = planSlug === PLAN_EMPRENDEDOR
  const esImpulso = planSlug === PLAN_IMPULSO
  const esReconstruir = planSlug === PLAN_RECONSTRUIR
  // Ver el proyecto estructurado antes de pagar: US$97, precio único (10 dic 2026).
  const esVistaPrevia = planSlug === PLAN_VISTA_PREVIA
  // Los planes avalados piden declaración y prueba, y Serving aprueba antes del pago.
  const esAvalado = esEmprendedor || esReconstruir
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
          nombre: NOMBRE_VISTA_PREVIA,
          montoCop: 0,
          resumen: 'Estructuramos tu proyecto y buscamos tus convocatorias antes de que pagues tu plan.',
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

  const textoContratoFinal = aliado ? textoContratoConAliado(TEXTO_CONTRATO, aliado.porcentaje) : TEXTO_CONTRATO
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

  if (debeElegirPlan) {
    return (
      <div className="min-h-screen bg-color-base-100 py-16 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-2xl md:text-3xl font-black uppercase italic tracking-tighter text-color-base-content">
              Elige tu modalidad
            </h1>
            <p className="text-color-base-content/60 text-sm max-w-xl mx-auto">
              Cada una lleva tu proyecto hasta la postulación. Cambian el alcance del
              acompañamiento y el tiempo de búsqueda de convocatorias.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {(['esencial', 'completo'] as const).map((slug) => {
              const opcion = PLANES[slug]
              const destacado = slug === 'completo'
              return (
                <GlassCard
                  key={slug}
                  className={cn(
                    'p-7 flex flex-col gap-5',
                    destacado && 'ring-2 ring-color-primary/50'
                  )}
                >
                  <div className="space-y-1">
                    <h2 className="text-xl font-black text-color-base-content">{opcion.nombre}</h2>
                    <p className="text-color-base-content/60 text-sm">{opcion.resumen}</p>
                  </div>
                  <div>
                    <div className="text-2xl font-black text-color-primary">
                      {formatCOP(opcion.montoCop)}
                      <span className="text-xs font-bold text-color-base-content/50 ml-2">+ IVA</span>
                    </div>
                    <p className="text-xs font-bold text-color-base-content/60 mt-0.5">
                      {desglosarPrecio(opcion.montoCop).totalConEtiqueta}
                    </p>
                    <p className="text-xs font-bold text-color-base-content mt-0.5">
                      Mitad al firmar ({desglosarPrecio(opcion.montoCop).anticipoConIvaTexto}) y mitad al recibir tu proyecto
                    </p>
                  </div>
                  <ul className="space-y-2 flex-1">
                    {opcion.incluye.map((linea) => (
                      <li
                        key={linea}
                        className="flex items-start gap-2 text-sm text-color-base-content/80"
                      >
                        <CheckCircle2 className="h-4 w-4 text-color-accent-pink shrink-0 mt-0.5" />
                        <span>{linea}</span>
                      </li>
                    ))}
                  </ul>
                  <GlowButton className="w-full" onClick={() => setPlanSlug(slug)}>
                    Elegir esta modalidad
                  </GlowButton>
                </GlassCard>
              )
            })}
          </div>

          <GlassCard className="p-7 flex flex-col md:flex-row md:items-center gap-5 justify-between ring-2 ring-color-primary/30">
            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-widest text-color-primary">
                ¿Te gusta, pero lo quieres pensar o no tienes el dinero ahora?
              </p>
              <h3 className="text-xl font-black text-color-base-content">Quiero ver mi proyecto estructurado antes de pagar</h3>
              <p className="text-sm font-bold text-color-base-content">
                US${PRECIO_VISTA_PREVIA_USD}, precio único (en Colombia, su equivalente en pesos con la TRM del día + IVA). Estructuramos tu proyecto y buscamos las convocatorias que encajan con él, antes de que pagues tu plan.
              </p>
              <ul className="space-y-1 text-sm text-color-base-content/80">
                <li>1. Haces el diagnóstico gratuito, envías tu documento y pagas.</li>
                <li>2. Ves tu proyecto estructurado (árbol de problemas, cadena de valor, presupuesto y lo demás) y cuántas convocatorias tienen un encaje de 60 % o más.</li>
                <li>3. Decides si contratas tu plan para postular. Si contratas Élite o Estratégica en los {DIAS_PARA_ABONAR} días siguientes, te descontamos los US${PRECIO_VISTA_PREVIA_USD}.</li>
              </ul>
              <p className="text-xs text-color-base-content/60">
                Con este pago no se postula a ninguna convocatoria. Tu proyecto se guarda {DIAS_GUARDADO} días desde que queda listo; si no contratas, lo borramos junto con tu documento.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPlanSlug(PLAN_VISTA_PREVIA)}
              className="shrink-0 px-6 py-3 rounded-xl bg-color-primary text-white text-sm font-bold shadow-md hover:opacity-90 transition-opacity text-center"
            >
              Ver mi proyecto por US${PRECIO_VISTA_PREVIA_USD}
            </button>
          </GlassCard>

          <GlassCard className="p-6 flex flex-col md:flex-row md:items-center gap-4 justify-between">
            <div>
              <h3 className="font-black text-color-base-content">Fondo Emprender</h3>
              <p className="text-color-base-content/60 text-sm">
                Si tu proyecto se va a postular al Fondo Emprender, el valor depende del
                monto que solicites.
              </p>
              <ul className="mt-3 space-y-1 text-sm text-color-base-content/80">
                {ESCALONES_FONDO_EMPRENDER.map((e) => (
                  <li key={e.etiqueta}>
                    {e.etiqueta}: <strong>{e.precio}</strong>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => { setPlanSlug('fondo_emprender'); setPais('colombia') }}
              className="shrink-0 px-6 py-3 rounded-xl border border-color-base-300 text-sm font-bold text-color-base-content hover:bg-color-base-200 transition-colors"
            >
              Ver condiciones
            </button>
          </GlassCard>

          <CobroEnDosCuadros />

          <ExplicacionIaYEquipo tono="oscuro" />

          <AcompanamientoPostGane />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-color-base-100 py-16 px-4">
      <div className="max-w-2xl mx-auto">
        <GlassCard className="p-8 md:p-10 space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-2xl md:text-3xl font-black uppercase italic tracking-tighter text-color-base-content">
              {plan.nombre}
            </h1>
            <p className="text-color-base-content/60 text-sm">
              {esVistaPrevia
                ? `US$${PRECIO_VISTA_PREVIA_USD} · en Colombia, su equivalente en pesos con la TRM del día + IVA · se descuenta de Élite o Estratégica si las contratas en ${DIAS_PARA_ABONAR} días`
                : plan.montoCop === 0
                ? 'Sin costo de estructuración · solo comisión de éxito si el proyecto es aprobado'
                : pais === 'internacional'
                  ? `$${montoUsd.toLocaleString('en-US')} USD · pago único`
                  : pais === 'colombia'
                    ? `${desglosarPrecio(plan.montoCop).baseConSufijo} · ${desglosarPrecio(plan.montoCop).totalConEtiqueta}`
                    : `${desglosarPrecio(plan.montoCop).baseConSufijo} · ${desglosarPrecio(plan.montoCop).totalConEtiqueta} · Otros países: $${montoUsd.toLocaleString('en-US')} USD`}
            </p>
          </div>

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
                {aliado && (
                  <p className="text-xs text-emerald-700 font-bold mt-1">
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
                <div className="p-5 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-2 text-sm text-color-base-content">
                  <h4 className="text-xs font-black uppercase tracking-widest">Lo que pagas y lo que recibes</h4>
                  <p>
                    Pagas una sola vez, con Bold: US${PRECIO_VISTA_PREVIA_USD} desde otro país, o en Colombia su
                    equivalente en pesos con la TRM del día, más IVA.
                    {pais === 'colombia' && vistaPreviaCop ? ` Hoy: ${formatCOP(vistaPreviaCop.total)} con IVA.` : ''}
                  </p>
                  <p>Estructuramos tu proyecto y buscamos tus convocatorias. Ves tu proyecto y cuántas convocatorias tienen un encaje de 60 % o más. No se postula a ninguna.</p>
                  <p>Si contratas la Estructuración Élite o la Estructuración Estratégica en los {DIAS_PARA_ABONAR} días calendario siguientes a que tu proyecto quede listo, te descontamos los US${PRECIO_VISTA_PREVIA_USD}. Este valor no se devuelve en dinero.</p>
                  <p>Tu proyecto se guarda {DIAS_GUARDADO} días desde que queda listo. Si no contratas, lo borramos junto con tu documento. Tu cuenta no se borra.</p>
                </div>
              ) : (
              <ResumenContrato
                unMes={esEmprendedor || esImpulso || esReconstruir}
                comisionPct={
                  comisionPlan ?? (aliado ? aliado.porcentaje : undefined)
                }
              />
              )}

              <div className="p-5 rounded-2xl bg-color-base-content/5 border border-color-base-content/10 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-[#1f1f1f]">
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
                  <span className="text-xs font-bold text-[#1f1f1f]">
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
                  <span className="text-xs font-bold text-[#1f1f1f]">
                    Autorizo el tratamiento de mis datos personales (habeas data) para estructurar mi proyecto y buscar convocatorias.
                  </span>
                </label>
              </div>

              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-[#1f1f1f]">
                  {TITULO_COMPROMISO}
                </h4>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#1f1f1f] leading-relaxed">
                  {PUNTOS_COMPROMISO.map((punto) => (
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

              <GlowButton
                type="submit"
                disabled={!formData.aceptaTerminos || !formData.autorizaDatos || !formData.aceptaCompromiso || !pais || loading || (esAvalado && !formData.declaracionBajosRecursos)}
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
                  titulo={esReconstruir ? 'Sube tu prueba de la crisis (basta una)' : 'Sube estos dos documentos'}
                  lista={esReconstruir ? PRUEBAS_RECONSTRUIR : PRUEBAS_EMPRENDEDOR}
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
                  <p className="text-sm text-color-base-content">
                    {t('contratar.acceso_correo')} <strong>{formData.correoCliente}</strong>
                  </p>
                  <p className="text-sm text-color-base-content">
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
                Apenas se confirme el pago empezamos a estructurar tu proyecto. Te avisamos por correo cuando esté listo
                para que lo veas.
              </p>
              {proyectoId && (
                <SubirDocumentoAlFirmar
                  proyectoId={proyectoId}
                  correo={formData.correoCliente}
                  passwordTemporal={passwordTemporal}
                  cuandoArranca="Tu documento queda guardado y empezamos a estructurar apenas se confirme el pago."
                />
              )}
              {passwordTemporal && (
                <div className="text-left p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                    {t('contratar.acceso_titulo')}
                  </p>
                  <p className="text-sm text-color-base-content">
                    {t('contratar.acceso_correo')} <strong>{formData.correoCliente}</strong>
                  </p>
                  <p className="text-sm text-color-base-content">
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
                  <p className="text-sm text-color-base-content">
                    {t('contratar.acceso_correo')} <strong>{formData.correoCliente}</strong>
                  </p>
                  <p className="text-sm text-color-base-content">
                    {t('contratar.acceso_password')} <strong className="font-mono">{passwordTemporal}</strong>
                  </p>
                  <p className="text-xs text-color-base-content/60 pt-1">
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
                          {!esImpulso && !esReconstruir && <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('contratar.forma_pago_titulo')}>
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
                                {t('contratar.anticipo_label')} {precio.anticipoConIvaTexto}
                              </p>
                              <p className="text-sm text-color-base-content/70">
                                {t('contratar.saldo_label')} {precio.saldoConIvaTexto}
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
                <p className="text-sm font-bold text-[#1f1f1f]">¿Prefieres pagar por Global66?</p>
                <p className="text-sm text-[#1f1f1f]/80 leading-relaxed">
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
