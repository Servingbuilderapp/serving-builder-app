'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarDays, Check, FileUp, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { leerAliado, recordarAliadoDelEnlace } from '@/lib/aliadoRecordado'
import { marcarDiagnosticoHecho } from '@/components/landing/AccesoDiagnostico'
import { AGENDA_SERVING } from '@/lib/agendas'
import {
  BUCKET_DOCUMENTOS,
  COLOMBIA,
  DECIDE_SOLO,
  DECISIONES,
  ENLACE_FONDO_EMPRENDER,
  EQUIPOS,
  EXTENSIONES_DOCUMENTO,
  FRENOS,
  INVERSIONES,
  MAXIMO_DOCUMENTO_MB,
  PAISES,
  PERFILES,
  PERFILES_FONDO,
  REGISTROS_NEGOCIO,
  RESPUESTAS_VACIAS,
  SITUACIONES,
  URGENCIAS,
  WHATSAPP_SERVING,
  faltantes,
  fechaEnDias,
  fechaLarga,
  minimoInversion,
  posibleFondo,
  preguntaFondo,
  tieneCita,
  type CampoCita,
  type RespuestasCita,
  type SiguientePaso,
} from '@/lib/diagnosticoCita'

const PASOS = ['Sobre ti', 'Tu necesidad', 'Tu proyecto', 'Tus datos']

const RELIEVE = 'shadow-md hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:shadow-sm transition-all duration-200'
const BOTON = `inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#1E5A7A] to-[#153F55] px-7 py-3.5 text-base font-bold text-white disabled:opacity-60 ${RELIEVE}`
const CAMPO =
  'w-full rounded-xl border bg-white px-4 py-3 text-base text-[#0E2B3B] caret-[#0E2B3B] shadow-inner shadow-[#12394D]/5 outline-none focus:border-[#1E5A7A] focus:ring-2 focus:ring-[#1E5A7A]/40'

function Pregunta({ id, titulo, ayuda, falta, children }: { id: string; titulo: string; ayuda?: string; falta: boolean; children: React.ReactNode }) {
  return (
    <div data-campo={id}>
      <p id={`p-${id}`} className="text-lg font-bold leading-snug">
        {titulo}
      </p>
      {ayuda ? <p className="mt-1 text-[15px] text-[#12394D]/80">{ayuda}</p> : null}
      <div className="mt-3">{children}</div>
      {falta ? <p className="mt-2 text-[15px] font-semibold text-[#A3341F]">Falta esta respuesta.</p> : null}
    </div>
  )
}

export function DiagnosticoCita() {
  const [paso, setPaso] = useState(1)
  const [r, setR] = useState<RespuestasCita>(RESPUESTAS_VACIAS)
  const [marcados, setMarcados] = useState<CampoCita[]>([])
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [fin, setFin] = useState<{ codigo: string; paso: SiguientePaso } | null>(null)
  const arriba = useRef<HTMLDivElement | null>(null)

  useEffect(recordarAliadoDelEnlace, [])

  const cambiar = (campo: CampoCita, valor: string) => {
    // Si cambia el país, cambia la moneda del mínimo: esa respuesta se vuelve a pedir.
    setR((antes) => ({ ...antes, [campo]: valor, ...(campo === 'pais' ? { inversion: '', ciudadPais: '' } : {}) }))
    setMarcados((antes) => antes.filter((c) => c !== campo))
  }
  const subir = () => arriba.current?.scrollIntoView({ block: 'start' })

  const seguir = async () => {
    const vacios = faltantes(paso, r)
    setMarcados(vacios)
    if (vacios.length) {
      document.querySelector(`[data-campo="${vacios[0]}"]`)?.scrollIntoView({ block: 'center' })
      return
    }
    if (paso < 4) {
      setPaso(paso + 1)
      subir()
      return
    }
    setEnviando(true)
    setError('')
    try {
      const res = await fetch('/api/diagnostico-cita', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...r, aliado: leerAliado() }),
      })
      const datos = await res.json()
      if (!res.ok) throw new Error(datos.error)
      marcarDiagnosticoHecho()
      setFin(datos)
      subir()
    } catch (e) {
      setError((e instanceof Error && e.message) || 'No pudimos guardar tu diagnóstico. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  /* Funciones que dibujan campos (no componentes, para no perder el foco al escribir). */
  const opciones = (campo: CampoCita, titulo: string, lista: string[], ayuda?: string) => (
    <Pregunta key={campo} id={campo} titulo={titulo} ayuda={ayuda} falta={marcados.includes(campo)}>
      <div role="radiogroup" aria-labelledby={`p-${campo}`} className="flex flex-wrap gap-2.5">
        {lista.map((o) => (
          <label
            key={o}
            className={`cursor-pointer rounded-xl border px-4 py-3 text-base font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#1E5A7A] has-[:focus-visible]:ring-offset-2 ${RELIEVE} ${
              r[campo] === o ? 'border-[#153F55] bg-[#153F55] text-white' : 'border-[#B08D57]/50 bg-white text-[#12394D]'
            }`}
          >
            <input type="radio" name={campo} value={o} checked={r[campo] === o} onChange={() => cambiar(campo, o)} className="sr-only" />
            {o}
          </label>
        ))}
      </div>
    </Pregunta>
  )
  const texto = (campo: CampoCita, titulo: string, extra: { ayuda?: string; filas?: number; tipo?: string; auto?: string } = {}) => {
    const comun = {
      'aria-labelledby': `p-${campo}`,
      value: r[campo],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => cambiar(campo, e.target.value),
      maxLength: 3000,
      className: `${CAMPO} ${marcados.includes(campo) ? 'border-[#A3341F]' : 'border-[#B08D57]/60'}`,
    }
    return (
      <Pregunta key={campo} id={campo} titulo={titulo} ayuda={extra.ayuda} falta={marcados.includes(campo)}>
        {extra.filas ? <textarea rows={extra.filas} {...comun} /> : <input type={extra.tipo || 'text'} autoComplete={extra.auto} {...comun} />}
      </Pregunta>
    )
  }

  return (
    <div ref={arriba} className="mx-auto w-full max-w-3xl scroll-mt-6 rounded-3xl bg-[#FBF5EE] p-6 text-[#12394D] shadow-[0_30px_70px_-25px_rgba(0,0,0,0.6)] md:p-10">
      {fin ? (
        tieneCita(fin.paso) ? (
          <CierreCita codigo={fin.codigo} respuestas={r} />
        ) : (
          <CierreSinCita paso={fin.paso} codigo={fin.codigo} respuestas={r} />
        )
      ) : (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Tu diagnóstico</h1>
          <div className="mt-5" aria-label={`Parte ${paso} de 4`}>
            <div className="grid grid-cols-4 gap-2">
              {PASOS.map((p, i) => (
                <div key={p}>
                  <div className={`h-1.5 rounded-full ${i < paso ? 'bg-[#B08D57]' : 'bg-[#12394D]/15'}`} />
                  <p className={`mt-1.5 text-sm ${i + 1 === paso ? 'whitespace-nowrap font-bold' : 'hidden text-[#12394D]/75 sm:block'}`}>{p}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 space-y-9">
            {paso === 1 ? (
              <>
                {opciones('pais', '¿En qué país estás?', PAISES)}
                {r.pais ? texto('ciudadPais', r.pais === COLOMBIA ? '¿En qué ciudad?' : '¿En qué ciudad y país?') : null}
                {opciones('perfil', '¿Quién presenta el proyecto?', PERFILES)}
                {r.perfil && r.perfil !== PERFILES[0]
                  ? opciones('equipo', '¿Cuántas personas trabajan en tu empresa u organización?', EQUIPOS)
                  : null}
                {preguntaFondo(r) ? (
                  <>
                    {opciones('perfilFondo', '¿Cuál de estas opciones te describe mejor?', PERFILES_FONDO, 'Hay fondos en Colombia que lo tienen en cuenta.')}
                    {opciones('registroNegocio', '¿Tu negocio ya está registrado en la Cámara de Comercio?', REGISTROS_NEGOCIO)}
                  </>
                ) : null}
                {opciones('situacionCritica', 'En los últimos 3 meses, ¿viviste una situación crítica que afectara tu proyecto o tu negocio?', SITUACIONES)}
                {r.situacionCritica && r.situacionCritica !== 'No'
                  ? texto('situacionDetalle', 'Cuéntanos brevemente qué pasó', { filas: 3 })
                  : null}
              </>
            ) : null}

            {paso === 2 ? (
              <>
                {opciones('freno', '¿Qué es lo que más te está frenando hoy para sacar adelante tu proyecto?', FRENOS)}
                {r.freno === 'Otro' ? texto('frenoDetalle', '¿Qué te está frenando?') : null}
                {texto('siNadaCambia', 'Si en un año todo sigue igual, ¿qué perderías tú, tu empresa o tu comunidad?', { filas: 3 })}
                {texto('siSeResuelve', 'Si lo resolvieras, ¿qué sería lo primero que cambiaría para ti?', { filas: 3 })}
                {opciones('urgencia', '¿Qué tan urgente es para ti resolverlo?', URGENCIAS)}
                {opciones(
                  'inversion',
                  `¿Cuentas con al menos ${minimoInversion(r.pais)} para invertir en estructurar tu proyecto?`,
                  INVERSIONES,
                )}
                {opciones('decision', '¿Quién toma la decisión de hacer esta inversión?', DECISIONES)}
              </>
            ) : null}

            {paso === 3 ? (
              <>
                {texto('nombreProyecto', '¿Cómo se llama tu proyecto?')}
                {texto('descripcionGeneral', '¿De qué se trata?', { filas: 3 })}
                {texto('problema', '¿Qué problema resuelve?', { filas: 3 })}
                {texto('beneficiarios', '¿A quién beneficia?')}
                {texto('objetivoGeneral', '¿Cuál es su objetivo general?', { filas: 2 })}
                <Pregunta id="presupuesto" titulo="¿Cuánto dinero necesitas?" falta={marcados.includes('presupuesto')}>
                  <div className="flex gap-3">
                    <input
                      aria-labelledby="p-presupuesto"
                      inputMode="numeric"
                      value={r.presupuesto}
                      maxLength={40}
                      onChange={(e) => cambiar('presupuesto', e.target.value)}
                      className={`${CAMPO} min-w-0 flex-1 ${marcados.includes('presupuesto') ? 'border-[#A3341F]' : 'border-[#B08D57]/60'}`}
                    />
                    <select aria-label="Moneda" value={r.moneda} onChange={(e) => cambiar('moneda', e.target.value)} className={`${CAMPO} !w-32 border-[#B08D57]/60`}>
                      <option value="COP">Pesos</option>
                      <option value="USD">Dólares</option>
                    </select>
                  </div>
                </Pregunta>
                {texto('usoDinero', '¿En qué lo usarías?', { filas: 2, ayuda: 'Opcional' })}
                {texto('tiempoEjecucion', '¿En cuánto tiempo lo desarrollarías?')}
                {texto('obstaculos', '¿Qué obstáculos ves?', { filas: 2, ayuda: 'Opcional' })}
              </>
            ) : null}

            {paso === 4 ? (
              <>
                {texto('nombre', 'Tu nombre completo', { auto: 'name' })}
                {texto('organizacion', 'Nombre de tu empresa u organización', { ayuda: 'Opcional', auto: 'organization' })}
                {texto('email', 'Tu correo', { tipo: 'email', auto: 'email' })}
                {texto('whatsapp', 'Tu WhatsApp, con el indicativo del país', { tipo: 'tel', auto: 'tel' })}
                <p className="text-[15px] text-[#12394D]/85">
                  Al terminar aceptas nuestra{' '}
                  <Link href="/privacy" target="_blank" className="font-semibold underline underline-offset-2">
                    política de tratamiento de datos
                  </Link>
                  .
                </p>
              </>
            ) : null}
          </div>

          {error ? <p role="alert" className="mt-6 font-semibold text-[#A3341F]">{error}</p> : null}

          <div className="mt-10 flex items-center justify-between gap-4">
            {paso > 1 ? (
              <button type="button" onClick={() => { setPaso(paso - 1); setMarcados([]); subir() }} className="py-3 text-base font-bold underline underline-offset-4">
                Volver
              </button>
            ) : <span />}
            <button type="button" onClick={seguir} disabled={enviando} className={BOTON}>
              {enviando ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {paso < 4 ? 'Seguir' : 'Terminar mi diagnóstico'}
              {paso < 4 ? <ArrowRight className="h-5 w-5" /> : null}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/** Puede invertir: sube su documento y programa la cita. */
export function CierreCita({ codigo, respuestas }: { codigo: string; respuestas: RespuestasCita }) {
  const [documentos, setDocumentos] = useState<string[]>([])
  const [sinDocumento, setSinDocumento] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')
  const listo = documentos.length > 0 || sinDocumento

  const recibir = async (archivo: File | undefined) => {
    if (!archivo) return
    setError('')
    if (archivo.size > MAXIMO_DOCUMENTO_MB * 1024 * 1024) {
      setError(`El documento pesa más de ${MAXIMO_DOCUMENTO_MB} MB. Súbelo en PDF o en una versión más liviana.`)
      return
    }
    setSubiendo(true)
    try {
      const res = await fetch('/api/diagnostico-cita/documento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo, nombre: archivo.name }),
      })
      const permiso = await res.json()
      if (!res.ok) throw new Error(permiso.error)
      const { error: fallo } = await createClient().storage.from(BUCKET_DOCUMENTOS).uploadToSignedUrl(permiso.ruta, permiso.token, archivo)
      if (fallo) throw new Error('No pudimos recibir el documento. Intenta de nuevo.')
      setDocumentos((antes) => [...antes, archivo.name])
    } catch (e) {
      setError((e instanceof Error && e.message) || 'No pudimos recibir el documento. Intenta de nuevo.')
    } finally {
      setSubiendo(false)
    }
  }

  const mensaje = `Hola, soy ${respuestas.nombre}. Hice mi diagnóstico del proyecto «${respuestas.nombreProyecto}» y quiero programar mi cita para estructurarlo en vivo.`
  const enlace = AGENDA_SERVING || `https://wa.me/${WHATSAPP_SERVING}?text=${encodeURIComponent(mensaje)}`

  return (
    <div>
      <h1 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Tu proyecto está listo para la cita</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Construiremos tu proyecto en vivo y te mostraremos las convocatorias abiertas que pueden servirte. Te llevas el diagnóstico de tu proyecto y su nota concepto. La cita es gratis, virtual y dura 40 minutos.
      </p>

      <section className="mt-8 rounded-2xl border border-[#B08D57]/50 bg-white p-5 shadow-sm md:p-6">
        <h2 className="text-xl font-extrabold">1. Sube el documento de tu proyecto</h2>
        <p className="mt-1 text-base">En PDF o Word, aunque esté incompleto. Con él trabajamos en la cita.</p>
        {documentos.map((d) => (
          <p key={d} className="mt-3 flex items-center gap-2 font-semibold text-[#1F6B45]">
            <Check className="h-5 w-5 shrink-0" /> <span className="break-all">{d}</span>
          </p>
        ))}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className={`${BOTON} cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#1E5A7A] has-[:focus-visible]:ring-offset-2 ${subiendo ? 'pointer-events-none opacity-60' : ''}`}>
            {subiendo ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileUp className="h-5 w-5" />}
            {subiendo ? 'Subiendo…' : documentos.length ? 'Subir otro' : 'Subir documento'}
            <input
              type="file"
              className="sr-only"
              accept={EXTENSIONES_DOCUMENTO.map((e) => `.${e}`).join(',')}
              onChange={(e) => {
                void recibir(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          {!listo ? (
            <button type="button" onClick={() => setSinDocumento(true)} className="py-2 text-base font-semibold underline underline-offset-4">
              Todavía no tengo documento
            </button>
          ) : null}
        </div>
        {sinDocumento && !documentos.length ? <p className="mt-3 text-base">No hay problema: partimos de lo que nos contaste aquí.</p> : null}
        {error ? <p role="alert" className="mt-3 font-semibold text-[#A3341F]">{error}</p> : null}
      </section>

      <section className={`mt-5 rounded-2xl border border-[#B08D57]/50 bg-white p-5 shadow-sm md:p-6 ${listo ? '' : 'opacity-60'}`}>
        <h2 className="text-xl font-extrabold">2. Programa tu cita</h2>
        <p className="mt-1 text-base">
          {!listo ? 'Se habilita después del paso 1.' : 'Escoge el día y la hora que te sirvan.'}
        </p>
        {listo && respuestas.decision !== DECIDE_SOLO ? (
          <p className="mt-3 border-t border-[#B08D57]/40 pt-3 text-base font-semibold">
            Invita a la cita a quien decide contigo y escoge una hora en la que puedan estar todos.
          </p>
        ) : null}
        {listo ? (
          <a href={enlace} target="_blank" rel="noopener noreferrer" className={`${BOTON} mt-4 !from-[#D8B67E] !to-[#B08D57] !text-[#0E2B3B]`}>
            <CalendarDays className="h-5 w-5" />
            {AGENDA_SERVING ? 'Programar mi cita' : 'Programar mi cita por WhatsApp'}
          </a>
        ) : null}
      </section>
    </div>
  )
}

const MEMBRESIAS = [
  ['Explorador', '1 proyecto'],
  ['Constructor', '2 proyectos'],
  ['Arquitecto', '3 proyectos'],
]

function Regalo() {
  return (
    <section className="mt-8 rounded-2xl bg-[#153F55] p-6 text-[#F3E7DC] shadow-lg md:p-8">
      <p className="font-semibold text-[#E3C795]">Tu regalo</p>
      <h2 className="mt-1 text-2xl font-extrabold leading-snug">Los 5 puntos que debe tener tu proyecto antes de postular</h2>
      <p className="mt-2 text-lg">Una guía corta para que avances desde hoy.</p>
      <Link href="/guia/cinco-puntos" target="_blank" className={`${BOTON} mt-5 !from-[#D8B67E] !to-[#B08D57] !text-[#0E2B3B]`}>
        Abrir mi guía
      </Link>
    </section>
  )
}

/** Todavía no es su momento: escoge cuándo quiere que le escribamos. */
function EscogerFecha({ codigo }: { codigo: string }) {
  const [fecha, setFecha] = useState('')
  const [guardada, setGuardada] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const guardar = async () => {
    setGuardando(true)
    setError('')
    try {
      const res = await fetch('/api/diagnostico-cita/seguimiento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo, fecha }),
      })
      const datos = await res.json()
      if (!res.ok) throw new Error(datos.error)
      setGuardada(fecha)
    } catch (e) {
      setError((e instanceof Error && e.message) || 'No pudimos guardar la fecha. Intenta de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#B08D57]/50 bg-white p-5 shadow-sm md:p-6">
      <h2 className="text-xl font-extrabold">¿Cuándo quieres que te escribamos?</h2>
      {guardada ? (
        <p role="status" className="mt-3 flex items-center gap-2 text-lg font-semibold text-[#1F6B45]">
          <Check className="h-5 w-5 shrink-0" /> Listo. Te escribimos el {fechaLarga(guardada)}.
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {[1, 2, 3, 6].map((meses) => {
              const f = fechaEnDias(meses * 30)
              return (
                <button
                  key={meses}
                  type="button"
                  aria-pressed={fecha === f}
                  onClick={() => setFecha(f)}
                  className={`rounded-xl border px-4 py-3 text-base font-semibold ${RELIEVE} ${
                    fecha === f ? 'border-[#153F55] bg-[#153F55] text-white' : 'border-[#B08D57]/50 bg-white text-[#12394D]'
                  }`}
                >
                  En {meses} {meses === 1 ? 'mes' : 'meses'}
                </button>
              )
            })}
          </div>
          <label className="mt-4 block text-base font-semibold">
            O escoge el día
            <input
              type="date"
              value={fecha}
              min={fechaEnDias(1)}
              max={fechaEnDias(365)}
              onChange={(e) => setFecha(e.target.value)}
              className={`${CAMPO} mt-2 block border-[#B08D57]/60 sm:!w-60`}
            />
          </label>
          <button type="button" onClick={guardar} disabled={!fecha || guardando} className={`${BOTON} mt-5`}>
            {guardando ? <Loader2 className="h-5 w-5 animate-spin" /> : <CalendarDays className="h-5 w-5" />}
            Guardar mi fecha
          </button>
          {error ? <p role="alert" className="mt-3 font-semibold text-[#A3341F]">{error}</p> : null}
        </>
      )}
    </section>
  )
}

/** No tiene el dinero hoy: algo distinto, no lo mismo más barato. De segunda, las 30 páginas. */
function OtraForma() {
  return (
    <>
      <h2 className="mt-10 text-2xl font-extrabold">Avanza por tu cuenta con una membresía</h2>
      <p className="mt-2 text-lg leading-relaxed">
        Armas tu proyecto paso a paso en la plataforma, buscas convocatorias en Centinela Digital y haces hasta 3 postulaciones por proyecto.
      </p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-3">
        {MEMBRESIAS.map(([plan, cupo]) => (
          <li key={plan} className="rounded-2xl border border-[#B08D57]/50 bg-white p-5 shadow-sm">
            <p className="text-lg font-extrabold">{plan}</p>
            <p className="mt-1 text-base">{cupo}</p>
          </li>
        ))}
      </ul>
      <Link href="/membresia" className={`${BOTON} mt-6`}>
        Ver membresías <ArrowRight className="h-5 w-5" />
      </Link>
      <p className="mt-6 text-lg">
        ¿Prefieres aprender a estructurar proyectos?{' '}
        <Link href="/academia" className="font-bold underline decoration-[#B08D57] decoration-2 underline-offset-4">
          Conoce la Academia
        </Link>
      </p>
      <p className="mt-3 text-lg">
        ¿Quieres que lo escribamos nosotros?{' '}
        <Link href="/estructuracion-minima" className="font-bold underline decoration-[#B08D57] decoration-2 underline-offset-4">
          Mira la estructuración mínima viable
        </Link>{' '}
        (unas 30 páginas con lo esencial, que se quedan contigo).
      </p>
    </>
  )
}

/** Lo que ya ofrecía el servicio en el website anterior (locales, w.escalera.fondoemprender). */
const INCLUYE_FONDO = [
  'Capacitación previa de Serving',
  'Formulación completa de tu plan de negocio',
  'Acompañamiento en la postulación',
  'Preparación para tu pitch',
]

/**
 * Dijo que hoy no tiene el mínimo, pero podría ir a Fondo Emprender. Lleva a la página que ya existe
 * para contratarlo. La Ruta Emprendedora es gratis y del SENA: Serving no la reemplaza ni la cobra.
 */
function CaminoFondo({ respuestas }: { respuestas: RespuestasCita }) {
  const aliado = leerAliado()
  const mensaje = `Hola, soy ${respuestas.nombre}. Hice mi diagnóstico del proyecto «${respuestas.nombreProyecto}» y quiero saber si puedo ir a Fondo Emprender.`
  return (
    <section className="mt-8 rounded-2xl border-2 border-[#B08D57] bg-white p-6 shadow-sm md:p-8">
      <h2 className="text-balance text-2xl font-extrabold leading-snug">Tu proyecto podría ir a Fondo Emprender</h2>
      <p className="mt-3 text-lg leading-relaxed">
        Es un fondo del SENA que da capital para empezar o fortalecer un negocio. Nosotros te preparamos para postular:
      </p>
      <ul className="mt-3 space-y-2 text-lg">
        {INCLUYE_FONDO.map((x) => (
          <li key={x} className="flex gap-3">
            <Check aria-hidden className="mt-1 h-5 w-5 shrink-0 text-[#1F6B45]" />
            {x}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-lg leading-relaxed">
        Aparte, debes hacer la Ruta Emprendedora: es gratis y la hace el SENA. Los requisitos y la aprobación los define el Fondo.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <a
          href={`https://wa.me/${WHATSAPP_SERVING}?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${BOTON} !from-[#D8B67E] !to-[#B08D57] !text-[#0E2B3B]`}
        >
          Preguntar si puedo aplicar
        </a>
        <Link
          href={`${ENLACE_FONDO_EMPRENDER}${aliado ? `&aliado=${encodeURIComponent(aliado)}` : ''}`}
          className="py-2 text-lg font-bold underline decoration-[#B08D57] decoration-2 underline-offset-4"
        >
          Ver las condiciones
        </Link>
      </div>
    </section>
  )
}

/** Hoy no va a la cita. Cada motivo tiene su propio siguiente paso. */
export function CierreSinCita({ paso, codigo, respuestas }: { paso: SiguientePaso; codigo: string; respuestas: RespuestasCita }) {
  return (
    <div>
      <h1 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">
        Gracias, {respuestas.nombre.trim().split(/\s+/)[0]}. {paso === 'momento' ? 'Seguimos cuando estés listo' : 'Esto es para ti'}
      </h1>
      {paso === 'momento' ? <EscogerFecha codigo={codigo} /> : null}
      {paso === 'dinero' && posibleFondo(respuestas) ? <CaminoFondo respuestas={respuestas} /> : null}
      <Regalo />
      {paso === 'dinero' ? <OtraForma /> : null}
      <p className="mt-8 text-lg">Cuando estés listo para estructurarlo con nosotros, aquí te esperamos.</p>
    </div>
  )
}
