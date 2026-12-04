'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  GRUPOS,
  MAX_TAREAS,
  alertasPrioridades,
  calcularPrioridades,
  revisarPrioridades,
  tareaVacia,
  tareasLlenas,
  type Tarea,
} from '@/lib/empresarial/prioridades'

const RELIEVE_BOTON = 'shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm transition-all duration-200'
const RELIEVE_TARJETA = 'shadow-[0_1px_2px_rgba(26,77,104,0.06),0_10px_28px_-14px_rgba(26,77,104,0.22)]'
const CAMPO =
  'mt-1 w-full rounded-lg border border-ca-oro/40 bg-ca-tarjeta px-3 py-2 text-ca-vino placeholder:text-ca-vino/65 focus:outline-none focus:ring-2 focus:ring-ca-oro-claro'
const COLOR_ALERTA: Record<string, string> = {
  Importante: 'border-ca-oro/70 bg-ca-fondo',
  Preventiva: 'border-ca-oro/50 bg-ca-fondo',
  Informativa: 'border-ca-oro/45 bg-ca-fondo',
}
const VINO = '#1A4D68'
const DORADO = '#C9A44A'

const NIVELES = [
  { v: '1', e: '1 · Muy poco' },
  { v: '2', e: '2 · Poco' },
  { v: '3', e: '3 · Medio' },
  { v: '4', e: '4 · Mucho' },
  { v: '5', e: '5 · Muchísimo' },
]

interface Props {
  proyecto: { id: string; nombre: string }
  tareasIniciales: Tarea[]
  yaGuardado: boolean
  precargado: boolean
}

export function PrioridadesClient({ proyecto, tareasIniciales, yaGuardado, precargado }: Props) {
  const [tareas, setTareas] = useState<Tarea[]>(tareasIniciales.length > 0 ? tareasIniciales : [tareaVacia(), tareaVacia(), tareaVacia()])
  const [idsGuardados, setIdsGuardados] = useState<string[]>(tareasIniciales.map((x) => x.id))
  const [guardado, setGuardado] = useState(yaGuardado)
  const [sucio, setSucio] = useState(precargado)
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)

  const botonOro = `h-12 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-ca-oro-claro to-ca-oro text-ca-vino-hondo font-extrabold disabled:opacity-50 disabled:cursor-not-allowed ${RELIEVE_BOTON}`
  const botonSuave = `h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-ca-oro/50 bg-ca-tarjeta text-ca-vino font-semibold ${RELIEVE_BOTON}`

  const calc = useMemo(() => calcularPrioridades(tareas), [tareas])
  const alertas = useMemo(() => alertasPrioridades(tareas, calc), [tareas, calc])
  const revision = useMemo(() => revisarPrioridades(tareas, calc, alertas), [tareas, calc, alertas])
  const faltan = revision.filter((x) => x.obligatorio && !x.cumple)
  const pendientes = calc.filter((x) => !x.hecha)

  const cambiar = (id: string, x: Partial<Tarea>) => {
    setTareas((p) => p.map((i) => (i.id === id ? { ...i, ...x } : i)))
    setSucio(true)
  }
  const agregar = () => {
    if (tareas.length >= MAX_TAREAS) return
    setTareas((p) => [...p, tareaVacia()])
    setSucio(true)
  }
  const quitar = (id: string) => {
    setTareas((p) => p.filter((x) => x.id !== id))
    setSucio(true)
  }

  async function guardar() {
    setAviso(null)
    setGuardando(true)
    const supabase = createClient()
    const llenas = tareasLlenas(tareas)
    const filas = llenas.map((x, k) => ({
      anterior: x.id,
      fila: {
        id: x.id.startsWith('nuevo-') ? crypto.randomUUID() : x.id,
        proyecto_id: proyecto.id,
        texto: x.texto.trim(),
        impacto: Number(x.impacto) || 3,
        esfuerzo: Number(x.esfuerzo) || 3,
        urgencia: Number(x.urgencia) || 3,
        responsable: x.responsable.trim() || null,
        fecha_limite: x.fecha || null,
        hecha: x.hecha,
        orden: k + 1,
      },
    }))
    if (filas.length > 0) {
      const { error } = await supabase.from('sfpe_prioridades_items').upsert(filas.map((f) => f.fila), { onConflict: 'id' })
      if (error) {
        setGuardando(false)
        return setAviso({ tipo: 'error', texto: 'No pudimos guardar la Matriz de Prioridades. Intenta de nuevo.' })
      }
    }
    const nuevos = filas.map((f) => f.fila.id)
    const borrar = idsGuardados.filter((id) => !nuevos.includes(id))
    if (borrar.length > 0) await supabase.from('sfpe_prioridades_items').delete().in('id', borrar)
    const mapa = new Map(filas.map((f) => [f.anterior, f.fila.id]))
    setTareas(llenas.map((x) => ({ ...x, id: mapa.get(x.id) ?? x.id })))
    setIdsGuardados(nuevos)
    setGuardado(true)
    setSucio(false)
    setGuardando(false)
    setAviso({ tipo: 'ok', texto: 'Matriz de Prioridades guardada.' })
  }

  // Cuadrícula: impacto (arriba = más) contra esfuerzo (derecha = más). Cada tarea es un número.
  const celda = 70
  const margen = 36
  const lado = celda * 5

  return (
    <main className="min-h-screen bg-gradient-to-b from-ca-tarjeta via-ca-fondo to-ca-suave text-ca-vino">
      <div className="max-w-[1000px] mx-auto px-5 lg:px-8 py-10 lg:py-14">
        <Link href={`/empresarial/camino?proyecto=${proyecto.id}`} className="inline-flex items-center gap-2 text-sm text-ca-vino/75 hover:text-ca-vino-hondo">
          <ArrowLeft className="h-4 w-4" /> Volver a mi camino
        </Link>

        <div className="mt-6 text-sm font-bold uppercase tracking-[0.25em] text-ca-oro-texto">Matriz de Prioridades · {proyecto.nombre}</div>
        <h1 className="mt-3 text-3xl lg:text-4xl font-extrabold">¿Qué haces primero?</h1>
        <p className="mt-3 text-ca-vino/80 leading-relaxed">
          Escribe lo que tienes que hacer (hasta {MAX_TAREAS} tareas). A cada una califícala de 1 a 5 en tres cosas: cuánto ayuda a tu proyecto, cuánto esfuerzo cuesta y qué tan urgente es. Nosotros solo las ordenamos con esas calificaciones.
        </p>
        {precargado && (
          <div role="status" className="mt-4 rounded-2xl border border-ca-oro/60 bg-ca-fondo p-4 text-sm">
            Copiamos lo que escribiste en “Qué haces primero” del Tablero de Metas. Califícalas, agrega las que falten y guarda.
          </div>
        )}

        <h2 className="mt-8 text-2xl font-extrabold">1. Tus tareas</h2>
        <ul className="mt-4 space-y-4">
          {tareas.map((x, n) => (
            <li key={x.id} className={`rounded-2xl border border-ca-oro/50 bg-ca-tarjeta p-4 ${RELIEVE_TARJETA}`}>
              <div className="flex items-start gap-2">
                <div className="w-full">
                  <label className="text-xs text-ca-vino/75" htmlFor={`pr-${x.id}`}>
                    Tarea {n + 1}
                  </label>
                  <textarea id={`pr-${x.id}`} rows={2} value={x.texto} placeholder="Con tus palabras. Ej.: Visitar 10 vecinos con una muestra" onChange={(e) => cambiar(x.id, { texto: e.target.value })} className={CAMPO} />
                </div>
                <button type="button" aria-label={`Quitar tarea ${n + 1}`} onClick={() => quitar(x.id)} className="mt-5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ca-oro/40 text-ca-vino/80 hover:text-ca-vino-hondo">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <label className="text-xs text-ca-vino/75">
                  ¿Cuánto ayuda?
                  <select value={x.impacto} onChange={(e) => cambiar(x.id, { impacto: e.target.value })} className={CAMPO}>
                    {NIVELES.map((o) => (
                      <option key={o.v} value={o.v}>
                        {o.e}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-ca-vino/75">
                  ¿Cuánto esfuerzo cuesta?
                  <select value={x.esfuerzo} onChange={(e) => cambiar(x.id, { esfuerzo: e.target.value })} className={CAMPO}>
                    {NIVELES.map((o) => (
                      <option key={o.v} value={o.v}>
                        {o.e}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-ca-vino/75">
                  ¿Qué tan urgente es?
                  <select value={x.urgencia} onChange={(e) => cambiar(x.id, { urgencia: e.target.value })} className={CAMPO}>
                    {NIVELES.map((o) => (
                      <option key={o.v} value={o.v}>
                        {o.e}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_11rem_auto] sm:items-end">
                <label className="text-xs text-ca-vino/75">
                  ¿Quién la hace?
                  <input value={x.responsable} placeholder="Nombre" onChange={(e) => cambiar(x.id, { responsable: e.target.value })} className={CAMPO} />
                </label>
                <label className="text-xs text-ca-vino/75">
                  ¿Para cuándo?
                  <input type="date" value={x.fecha} onChange={(e) => cambiar(x.id, { fecha: e.target.value })} className={CAMPO} />
                </label>
                <label className="flex h-10 items-center gap-2 text-sm">
                  <input type="checkbox" checked={x.hecha} onChange={(e) => cambiar(x.id, { hecha: e.target.checked })} /> Ya está hecha
                </label>
              </div>
            </li>
          ))}
        </ul>
        {tareas.length < MAX_TAREAS && (
          <button type="button" onClick={agregar} className={`mt-4 ${botonSuave}`}>
            <Plus className="h-4 w-4" /> Agregar una tarea
          </button>
        )}

        <h2 className="mt-10 text-2xl font-extrabold">2. Por dónde empezar</h2>
        <section className={`mt-4 rounded-2xl border border-ca-oro/50 bg-ca-tarjeta p-5 ${RELIEVE_TARJETA}`}>
          {calc.length === 0 ? (
            <p className="text-sm text-ca-vino/75">Escribe al menos una tarea y aquí aparece el orden.</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <svg viewBox={`0 0 ${lado + margen + 10} ${lado + margen + 10}`} className="mx-auto h-auto w-full max-w-[480px]" role="img" aria-label="Cuadrícula de impacto contra esfuerzo con tus tareas numeradas">
                  {/* Zona de “Hazlo primero”: impacto 4-5 (arriba), esfuerzo 1-3 (izquierda) */}
                  <rect x={margen} y={5} width={celda * 3} height={celda * 2} fill={DORADO} opacity={0.22} />
                  {[0, 1, 2, 3, 4, 5].map((k) => (
                    <g key={k}>
                      <line x1={margen + k * celda} y1={5} x2={margen + k * celda} y2={5 + lado} stroke={VINO} strokeOpacity={0.25} />
                      <line x1={margen} y1={5 + k * celda} x2={margen + lado} y2={5 + k * celda} stroke={VINO} strokeOpacity={0.25} />
                    </g>
                  ))}
                  {[1, 2, 3, 4, 5].map((k) => (
                    <g key={k} fontSize={12} fill={VINO}>
                      <text x={margen + (k - 0.5) * celda} y={5 + lado + 18} textAnchor="middle">
                        {k}
                      </text>
                      <text x={margen - 10} y={5 + (5 - k + 0.5) * celda + 4} textAnchor="end">
                        {k}
                      </text>
                    </g>
                  ))}
                  <text x={margen + lado / 2} y={5 + lado + 33} textAnchor="middle" fontSize={12} fontWeight={700} fill={VINO}>
                    Esfuerzo →
                  </text>
                  <text transform={`translate(10 ${5 + lado / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fontWeight={700} fill={VINO}>
                    Ayuda →
                  </text>
                  {calc.map((x) => {
                    const mismos = calc.filter((y) => y.impacto === x.impacto && y.esfuerzo === x.esfuerzo)
                    const k = mismos.findIndex((y) => y.id === x.id)
                    const cx = margen + (x.esfuerzo - 0.5) * celda + (k % 3) * 20 - (Math.min(mismos.length, 3) - 1) * 10
                    const cy = 5 + (5 - x.impacto + 0.5) * celda + Math.floor(k / 3) * 20 - (Math.ceil(mismos.length / 3) - 1) * 10
                    return (
                      <g key={x.id} opacity={x.hecha ? 0.4 : 1}>
                        <circle cx={cx} cy={cy} r={11} fill={VINO} />
                        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
                          {x.numero}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>
              <p className="mt-2 text-xs text-ca-vino/75">La zona dorada es “Hazlo primero”: ayuda mucho y cuesta poco. Cada número es la tarea con ese número, en el orden en que la escribiste.</p>

              <div className="mt-5 space-y-4">
                {GRUPOS.map((g) => {
                  const dentro = pendientes.filter((x) => x.grupo === g.clave)
                  return (
                    <div key={g.clave} className="rounded-xl bg-ca-fondo p-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-extrabold">{g.titulo}</h3>
                        <span className="text-xs text-ca-vino/75">{dentro.length} {dentro.length === 1 ? 'tarea' : 'tareas'}</span>
                      </div>
                      <p className="mt-1 text-xs text-ca-vino/75">{g.ayuda}</p>
                      {dentro.length > 0 && (
                        <ol className="mt-3 space-y-2 text-sm">
                          {dentro.map((x) => (
                            <li key={x.id} className="flex items-start gap-3 rounded-lg bg-ca-tarjeta px-3 py-2">
                              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ca-vino-hondo text-xs font-extrabold text-ca-tarjeta" aria-label={`Tarea ${x.numero}`}>
                                {x.numero}
                              </span>
                              <span>
                                {x.texto}
                                <span className="block text-xs text-ca-vino/75">
                                  Ayuda {x.impacto} · Esfuerzo {x.esfuerzo} · Urgencia {x.urgencia} · Puntaje {x.puntaje}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )
                })}
                {calc.some((x) => x.hecha) && <p className="text-xs text-ca-vino/75">Las tareas que marcaste como hechas ya no aparecen en los grupos.</p>}
              </div>
              <p className="mt-3 text-xs text-ca-vino/75">El puntaje es: lo que ayuda × 3 + lo urgente × 2 − el esfuerzo. Es una forma de ordenar tus propias calificaciones; no decide por ti.</p>
            </>
          )}
        </section>

        {alertas.length > 0 && (
          <section className="mt-6 space-y-3" aria-label="Avisos">
            {alertas.map((a, i) => (
              <div key={i} role="note" className={`rounded-2xl border p-4 text-sm ${COLOR_ALERTA[a.nivel]}`}>
                <span className="mr-2 text-xs font-bold uppercase tracking-wider text-ca-oro-texto">{a.nivel}</span>
                {a.texto}
              </div>
            ))}
          </section>
        )}

        <section className={`mt-6 rounded-2xl border border-ca-oro/50 bg-ca-tarjeta p-5 ${RELIEVE_TARJETA}`}>
          <h2 className="text-xl font-extrabold">Revisión</h2>
          <p className="mt-1 text-sm text-ca-vino/75">
            {faltan.length === 0 ? 'Tienes lo necesario para seguir. Los recomendados puedes completarlos después.' : `Falta${faltan.length === 1 ? '' : 'n'} ${faltan.length} ${faltan.length === 1 ? 'parte necesaria' : 'partes necesarias'}.`}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {revision.map((x) => (
              <li key={x.clave} className="flex items-start gap-3 rounded-xl bg-ca-fondo px-4 py-3">
                <span aria-hidden className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${x.cumple ? 'bg-ca-oro-claro text-ca-vino-hondo' : 'border border-ca-oro/60 text-ca-vino/75'}`}>
                  {x.cumple ? '✓' : '·'}
                </span>
                <span>
                  <span className="block">
                    {x.texto} <span className="text-xs text-ca-vino/75">({x.obligatorio ? 'necesario' : 'recomendado'})</span>
                  </span>
                  {!x.cumple && <span className="block text-xs text-ca-vino/75">{x.ayuda}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={guardar} disabled={guardando} className={botonOro}>
            {guardando ? 'Guardando…' : 'Guardar Matriz de Prioridades'}
          </button>
          {guardado && !sucio && (
            <Link href={`/empresarial/herramientas?proyecto=${proyecto.id}`} className={botonSuave}>
              Seguir: mis herramientas
            </Link>
          )}
          {sucio && !guardando && <span className="text-sm text-ca-oro-texto">Tienes cambios sin guardar.</span>}
        </div>
        {aviso && (
          <div role={aviso.tipo === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-2xl border p-4 text-sm ${aviso.tipo === 'error' ? 'border-ca-rojo/60 bg-ca-rojo/10' : 'border-ca-oro/60 bg-ca-fondo'}`}>
            {aviso.texto}
          </div>
        )}
      </div>
    </main>
  )
}
