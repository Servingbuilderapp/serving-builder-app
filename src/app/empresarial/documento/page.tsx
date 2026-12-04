import React from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ResumenVisual } from '@/components/empresarial/ResumenVisual'
import { BotonImprimir } from '@/components/empresarial/BotonImprimir'
import { etiquetaCondicion } from '@/lib/empresarial/formulacion'
import { COBERTURAS, ETAPAS_MERCADO, NATURALEZAS, TIPOS_COMPRADOR, etiquetaDe } from '@/lib/empresarial/mercado'
import { ESTADOS_SOLUCION, TIPOS_SOLUCION, formatoMinutos, tiempoTotalMin } from '@/lib/empresarial/tecnico'
import { PREGUNTAS, conteoPorRegion, lectura as lecturaIkigai, mascara, nombreRegion, type ItemIkigai } from '@/lib/empresarial/ikigai'
import { GUIAS, CRUCES, calcularBalance, lecturaPosicion, type ItemDofa } from '@/lib/empresarial/dofa'
import { formatoDinero, formatoNumero, num } from '@/lib/empresarial/mercadoDemanda'
import { calcular, formatoMeses, financieroVacio, type ItemFinanciero, type TipoItem } from '@/lib/empresarial/financiero'
import { FACTORES as FACTORES_ENTORNO, calcularRadar as radarEntorno, lecturaRadar as lecturaEntorno, type ItemEntorno } from '@/lib/empresarial/entorno'
import { FACTORES as FACTORES_PRESION, calcularRadar as radarPresiones, lecturaRadar as lecturaPresiones, type ItemPresion } from '@/lib/empresarial/presiones'
import { RadarEntorno } from '@/components/empresarial/Graficos'
import { TextoProyectoIA } from '@/components/empresarial/TextoProyectoIA'
import { PLANTILLAS } from '@/lib/empresarial/documentoTextos'
import { MapaCalor } from '@/components/empresarial/RiesgosClient'
import { BLOQUES, lecturaLienzo, type ItemLienzo } from '@/lib/empresarial/lienzo'
import {
  COLOR_NIVEL,
  contarPorNivel,
  etiquetaRespuesta,
  lecturaRiesgos,
  ordenarRiesgos,
  tituloCategoria,
  type ItemRiesgo,
} from '@/lib/empresarial/riesgos'
import { BASES_REPARTO, INTRO_COSTEO, alertasCosteo, calcularCosteo, type ItemCosteo, type ProductoCosteo } from '@/lib/empresarial/costeo'
import { GRUPOS as GRUPOS_PRIORIDAD, INTRO_PRIORIDADES, calcularPrioridades, type Tarea } from '@/lib/empresarial/prioridades'
import type { Condicion } from '@/lib/empresarial/formulacion'
import type { NumeroGrupo } from '@/lib/empresarial/cliente'
import { INTRO_METAS, PARTES_META, alertasMeta, lecturaMeta, llenosMeta, nombreHorizonte, resultadosMeta, type ItemMeta, type ParteMeta } from '@/lib/empresarial/metas'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Documento final | Serving',
}

const s = (x: unknown) => (x === null || x === undefined ? '' : String(x).trim())

const mensaje = (titulo: string, texto: string) => (
  <main className="min-h-screen bg-gradient-to-b from-ca-tarjeta via-ca-fondo to-ca-suave text-ca-vino flex items-center justify-center px-5">
    <div className="max-w-md text-center">
      <h1 className="text-2xl font-extrabold">{titulo}</h1>
      <p className="mt-3 text-ca-vino/80">{texto}</p>
      <Link href="/empresarial" className="mt-6 inline-block underline">
        Volver
      </Link>
    </div>
  </main>
)

type Fila = { dato: string; valor: string; cond?: string }

function Bloque({
  titulo,
  href,
  vacio,
  children,
  id,
  intro,
  significa,
}: {
  titulo: string
  href: string
  vacio: boolean
  children?: React.ReactNode
  id?: string
  intro?: { que: string; porque: string }
  significa?: React.ReactNode
}) {
  return (
    <section id={id} className="mt-8 print:break-before-page">
      <h2 className="border-b-2 border-ca-oro pb-1 text-xl font-extrabold text-ca-vino">{titulo}</h2>
      {vacio ? (
        <p className="mt-3 text-sm text-[#6B5A4F]">
          Esta parte todavía no está completa.{' '}
          <Link href={href} className="font-semibold underline print:hidden">
            Completarla
          </Link>
        </p>
      ) : (
        <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
          {intro ? (
            <div className="space-y-2 rounded-lg bg-ca-suave/40 p-4">
              <p>
                <span className="font-bold text-ca-vino">Qué es esta parte. </span>
                {intro.que}
              </p>
              <p>
                <span className="font-bold text-ca-vino">Por qué importa. </span>
                {intro.porque}
              </p>
            </div>
          ) : null}
          {children}
          {significa}
        </div>
      )}
    </section>
  )
}

/** Cierre de una sección: lo que la IA escribió sobre ESTE proyecto, o el botón para pedirlo. */
function Significa({ proyectoId, seccion, texto }: { proyectoId: string; seccion: string; texto: string }) {
  return (
    <div className="border-l-4 border-ca-oro pl-4">
      <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">
        Qué significa en tu proyecto <span className="ml-2 font-normal normal-case tracking-normal text-[#6B5A4F]">(redactado por IA con lo que escribiste; revísalo)</span>
      </div>
      {texto ? <p className="mt-1 whitespace-pre-line">{texto}</p> : <p className="mt-1 text-sm text-[#6B5A4F] print:hidden">Todavía no se ha redactado.</p>}
      <div className="mt-2">
        <TextoProyectoIA proyectoId={proyectoId} seccion={seccion} hayTexto={Boolean(texto)} />
      </div>
    </div>
  )
}

function Texto({ t, v, cond }: { t: string; v: string; cond?: string }) {
  if (!v) return null
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">
        {t}
        {cond ? <span className="ml-2 font-normal normal-case tracking-normal text-[#6B5A4F]">({etiquetaCondicion(cond)})</span> : null}
      </div>
      <p className="whitespace-pre-line">{v}</p>
    </div>
  )
}

function Tabla({ filas }: { filas: Fila[] }) {
  if (filas.length === 0) return null
  return (
    <table className="w-full text-sm">
      <tbody>
        {filas.map((f, i) => (
          <tr key={i} className="border-b border-[#E7DCCB] align-top">
            <td className="py-1.5 pr-3 font-semibold">{f.dato}</td>
            <td className="py-1.5 pr-3">{f.valor}</td>
            <td className="py-1.5 text-xs text-[#6B5A4F]">{f.cond ? etiquetaCondicion(f.cond) : ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/**
 * Documento final: reúne en una sola hoja lo que la persona escribió en cada paso.
 * No inventa nada ni usa IA: solo ordena lo guardado. Lo que falta se marca como pendiente.
 */
export default async function DocumentoPage({ searchParams }: { searchParams: Promise<{ proyecto?: string }> }) {
  const { proyecto: proyectoId } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=/empresarial')
  if (!proyectoId) return mensaje('Falta el proyecto', 'Entra desde tu proyecto para ver el documento.')

  const { data: proyecto } = await supabase.from('sfpe_proyectos').select('id, nombre, pais, moneda').eq('id', proyectoId).maybeSingle()
  if (!proyecto) return mensaje('No encontramos ese proyecto', 'Revisa que hayas entrado con tu cuenta.')
  const id = proyecto.id as string
  const moneda = (proyecto.moneda as string | null) ?? null
  const din = (n: number | null) => formatoDinero(n, moneda)

  const [form, formItems, merc, segs, tam, precio, comps, canales, tec, specs, pasos, fin, finItems, dofaQ, ikiQ, entQ, preQ, lieQ, rieQ] = await Promise.all([
    supabase.from('sfpe_formulacion').select('*').eq('proyecto_id', id).maybeSingle(),
    supabase.from('sfpe_formulacion_items').select('tipo, texto, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_mercado').select('*').eq('proyecto_id', id).maybeSingle(),
    supabase.from('sfpe_mercado_segmentos').select('nombre, descripcion, necesidades, capacidad_compra, barreras').eq('proyecto_id', id),
    supabase.from('sfpe_mercado_tamano').select('*').eq('proyecto_id', id).maybeSingle(),
    supabase.from('sfpe_mercado_precio').select('*').eq('proyecto_id', id).maybeSingle(),
    supabase.from('sfpe_mercado_competidores').select('nombre, tipo, producto, precio, unidad_precio, fortalezas, debilidades, fuente, condicion').eq('proyecto_id', id),
    supabase.from('sfpe_mercado_canales').select('tipo, descripcion, costo_adquisicion, conversion, condicion').eq('proyecto_id', id),
    supabase.from('sfpe_tecnico').select('*').eq('proyecto_id', id).maybeSingle(),
    supabase.from('sfpe_tecnico_specs').select('caracteristica, especificacion, unidad, criterio, condicion').eq('proyecto_id', id),
    supabase.from('sfpe_tecnico_pasos').select('nombre, responsable, duracion_min, recursos, condicion').eq('proyecto_id', id),
    supabase.from('sfpe_financiero').select('*').eq('proyecto_id', id).maybeSingle(),
    supabase.from('sfpe_financiero_items').select('tipo, concepto, categoria, valor, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_dofa_items').select('cuadrante, texto, impacto, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_ikigai_items').select('texto, ama, bueno, necesita, pagan, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_entorno_items').select('factor, texto, efecto, peso, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_presiones_items').select('factor, texto, efecto, peso, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_lienzo_items').select('bloque, texto, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_riesgos_items').select('categoria, texto, probabilidad, impacto, respuesta, plan, responsable, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
  ])
  // Costeo y Matriz de Prioridades (si las tablas aún no existen, quedan vacías y esas partes salen como pendientes).
  const [cfgCosQ, prodCosQ, itemCosQ, tareasQ, metasQ] = await Promise.all([
    supabase.from('sfpe_costeo').select('base_reparto').eq('proyecto_id', id).maybeSingle(),
    supabase.from('sfpe_costeo_productos').select('id, nombre, precio, unidades_mes, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_costeo_items').select('id, producto_id, tipo, concepto, categoria, valor, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_prioridades_items').select('id, texto, impacto, esfuerzo, urgencia, responsable, fecha_limite, hecha').eq('proyecto_id', id).order('orden', { ascending: true }),
    supabase.from('sfpe_metas_items').select('id, grupo, parte, texto, peso, fuente, condicion').eq('proyecto_id', id).order('orden', { ascending: true }),
  ])
  const itemsMet: ItemMeta[] = (metasQ.data ?? []).map((x) => ({
    id: String(x.id),
    grupo: Number(x.grupo) as NumeroGrupo,
    parte: x.parte as ParteMeta,
    texto: s(x.texto),
    peso: String(x.peso ?? 3),
    fuente: s(x.fuente),
    condicion: x.condicion as Condicion,
  }))
  const llenosMet = llenosMeta(itemsMet)
  const hayMetas = llenosMet.length > 0
  const resMet = resultadosMeta(itemsMet)
  const lecMet = lecturaMeta(itemsMet)
  const alertasMet = alertasMeta(itemsMet)
  const productosCos: ProductoCosteo[] = (prodCosQ.data ?? []).map((x) => ({
    id: String(x.id),
    nombre: s(x.nombre),
    precio: s(x.precio),
    unidades: s(x.unidades_mes),
    fuente: s(x.fuente),
    condicion: x.condicion as Condicion,
  }))
  const itemsCos: ItemCosteo[] = (itemCosQ.data ?? []).map((x) => ({
    id: String(x.id),
    productoId: s(x.producto_id),
    tipo: x.tipo as 'variable' | 'fijo',
    concepto: s(x.concepto),
    categoria: s(x.categoria) || 'otro',
    valor: s(x.valor),
    fuente: s(x.fuente),
    condicion: x.condicion as Condicion,
  }))
  const baseCos = cfgCosQ.data?.base_reparto === 'unidades' ? 'unidades' : 'ventas'
  const resCos = calcularCosteo(productosCos, itemsCos, baseCos)
  const alertasCos = alertasCosteo(productosCos, itemsCos, resCos)
  const hayCosteo = resCos.productos.length > 0
  const tareasPri: Tarea[] = (tareasQ.data ?? []).map((x) => ({
    id: String(x.id),
    texto: s(x.texto),
    impacto: String(x.impacto ?? 3),
    esfuerzo: String(x.esfuerzo ?? 3),
    urgencia: String(x.urgencia ?? 3),
    responsable: s(x.responsable),
    fecha: s(x.fecha_limite),
    hecha: Boolean(x.hecha),
  }))
  const calcPri = calcularPrioridades(tareasPri)
  const hayPrioridades = calcPri.length > 0
  // Textos que la IA ya redactó y quedaron guardados (si la tabla aún no existe, queda vacío).
  const { data: textosQ } = await supabase.from('sfpe_documento_textos').select('seccion, texto').eq('proyecto_id', id)
  const textoDe = (seccion: string) => s((textosQ ?? []).find((x) => x.seccion === seccion)?.texto)
  const itemsEnt: ItemEntorno[] = (entQ.data ?? []).map((x, i) => ({
    id: String(i),
    factor: x.factor,
    texto: s(x.texto),
    efecto: x.efecto,
    peso: s(x.peso) || '3',
    fuente: s(x.fuente),
    condicion: x.condicion,
  }))
  const itemsPre: ItemPresion[] = (preQ.data ?? []).map((x, i) => ({
    id: String(i),
    factor: x.factor,
    texto: s(x.texto),
    efecto: x.efecto,
    peso: s(x.peso) || '3',
    fuente: s(x.fuente),
    condicion: x.condicion,
  }))
  const itemsLie: ItemLienzo[] = (lieQ.data ?? []).map((x, i) => ({
    id: String(i),
    bloque: x.bloque,
    texto: s(x.texto),
    fuente: s(x.fuente),
    condicion: x.condicion,
  }))
  const itemsRie: ItemRiesgo[] = (rieQ.data ?? []).map((x, i) => ({
    id: String(i),
    categoria: x.categoria,
    texto: s(x.texto),
    probabilidad: String(x.probabilidad ?? 3),
    impacto: String(x.impacto ?? 3),
    respuesta: x.respuesta ?? '',
    plan: s(x.plan),
    responsable: s(x.responsable),
    fuente: s(x.fuente),
    condicion: x.condicion,
  }))
  const llenosEnt = itemsEnt.filter((x) => x.texto)
  const llenosPre = itemsPre.filter((x) => x.texto)
  const llenosLie = itemsLie.filter((x) => x.texto)
  const riesgosOrd = ordenarRiesgos(itemsRie)
  const lecEnt = lecturaEntorno(radarEntorno(itemsEnt))
  const lecPre = lecturaPresiones(radarPresiones(itemsPre))
  const lecLie = lecturaLienzo(itemsLie)
  const lecRie = lecturaRiesgos(itemsRie)
  const itemsIki: ItemIkigai[] = (ikiQ.data ?? []).map((x, i) => ({
    id: String(i),
    texto: s(x.texto),
    ama: Boolean(x.ama),
    bueno: Boolean(x.bueno),
    necesita: Boolean(x.necesita),
    pagan: Boolean(x.pagan),
    fuente: s(x.fuente),
    condicion: x.condicion,
  }))
  const lecIki = lecturaIkigai(itemsIki)
  const itemsDofa: ItemDofa[] = (dofaQ.data ?? []).map((x, i) => ({
    id: String(i),
    cuadrante: x.cuadrante,
    texto: s(x.texto),
    impacto: s(x.impacto) || '3',
    fuente: s(x.fuente),
    condicion: x.condicion,
  }))
  const balanceDofa = calcularBalance(itemsDofa)
  const lecturaDofa = lecturaPosicion(balanceDofa)

  const f = form.data
  const m = merc.data
  const t = tam.data
  const p = precio.data
  const te = tec.data
  const fi = fin.data
  const objetivos = (formItems.data ?? []).filter((x) => x.tipo === 'objetivo_especifico')
  const beneficiarios = (formItems.data ?? []).filter((x) => x.tipo === 'beneficiario')
  const resultados = (formItems.data ?? []).filter((x) => x.tipo === 'resultado')

  // Cálculos financieros: los mismos de la pantalla de financiero.
  const itemsFin: ItemFinanciero[] = (finItems.data ?? []).map((x, i) => ({
    id: String(i),
    tipo: x.tipo as TipoItem,
    concepto: s(x.concepto),
    categoria: s(x.categoria),
    valor: s(x.valor),
    fuente: s(x.fuente),
    condicion: x.condicion,
  }))
  const r = fi
    ? calcular(
        {
          ...financieroVacio(),
          precio_unitario: s(fi.precio_unitario),
          costo_variable_unitario: s(fi.costo_variable_unitario),
          unidades_mes: s(fi.unidades_mes),
          aporte_propio: s(fi.aporte_propio),
        },
        itemsFin,
      )
    : null

  const gasto = t?.gasto_valor === null || t?.gasto_valor === undefined ? null : Number(t.gasto_valor)
  const enDinero = (v: unknown) => (gasto !== null && v !== null && v !== undefined ? din(Number(v) * gasto) : '—')

  const pasosT = (pasos.data ?? []).map((x) => ({ ...x, duracion_min: s(x.duracion_min) }))
  const tiempo = tiempoTotalMin(pasosT as never)

  const q = `?proyecto=${id}`
  const lista = (xs: { texto: unknown; condicion: unknown }[]) => (
    <ul className="list-disc space-y-1 pl-5">
      {xs.map((x, i) => (
        <li key={i}>
          {s(x.texto)} <span className="text-xs text-[#6B5A4F]">({etiquetaCondicion(s(x.condicion))})</span>
        </li>
      ))}
    </ul>
  )

  const completos = [
    Boolean(f),
    Boolean(m),
    Boolean(t),
    Boolean(p) || (comps.data ?? []).length > 0 || (canales.data ?? []).length > 0,
    itemsIki.length > 0,
    itemsDofa.length > 0,
    Boolean(te),
    Boolean(fi),
    llenosEnt.length > 0,
    llenosPre.length > 0,
    llenosLie.length > 0,
    riesgosOrd.length > 0,
    hayCosteo,
    hayPrioridades,
    hayMetas,
  ].filter(Boolean).length
  const hayTam = t?.tam_valor != null && t?.sam_valor != null && t?.som_valor != null && gasto !== null
  const precioN = p?.precio != null ? Number(p.precio) : null
  const costoN = p?.costo_unitario != null ? Number(p.costo_unitario) : null
  const mgn = precioN && costoN !== null && precioN > 0 ? (precioN - costoN) / precioN : null
  const inv = itemsFin.filter((x) => x.tipo === 'inversion').map((x) => ({ etiqueta: x.concepto || 'Sin nombre', valor: num(x.valor) ?? 0 }))
  const barrasMes = r && r.ingresosMes !== null && r.variablesMes !== null ? [
    { etiqueta: 'Ingresos por mes', valor: r.ingresosMes },
    { etiqueta: 'Costos variables', valor: r.variablesMes },
    { etiqueta: 'Costos fijos', valor: r.fijosMes },
    { etiqueta: 'Utilidad por mes', valor: r.utilidadMes ?? 0, destacada: true },
  ] : []
  const hoy = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })
  const indice: { n: number; titulo: string; hecho: boolean }[] = [
    { n: 1, titulo: 'El proyecto', hecho: Boolean(f) },
    { n: 2, titulo: 'El mercado', hecho: Boolean(m) },
    { n: 3, titulo: 'Tamaño y demanda', hecho: Boolean(t) },
    { n: 4, titulo: 'Competencia, precio y canales', hecho: Boolean(p) || (comps.data ?? []).length > 0 || (canales.data ?? []).length > 0 },
    { n: 5, titulo: 'Ikigai del proyecto', hecho: itemsIki.length > 0 },
    { n: 6, titulo: 'Análisis DOFA', hecho: itemsDofa.length > 0 },
    { n: 7, titulo: 'Estudio técnico', hecho: Boolean(te) },
    { n: 8, titulo: 'Financiero básico', hecho: Boolean(fi) },
    { n: 9, titulo: 'Radar del entorno', hecho: llenosEnt.length > 0 },
    { n: 10, titulo: 'Mapa de presiones del sector', hecho: llenosPre.length > 0 },
    { n: 11, titulo: 'Lienzo del modelo de negocio', hecho: llenosLie.length > 0 },
    { n: 12, titulo: 'Termómetro de riesgos', hecho: riesgosOrd.length > 0 },
    { n: 13, titulo: 'Costeo', hecho: hayCosteo },
    { n: 14, titulo: 'Matriz de prioridades', hecho: hayPrioridades },
    { n: 15, titulo: 'Tablero de metas', hecho: hayMetas },
  ]

  return (
    <main className="min-h-screen bg-gradient-to-b from-ca-tarjeta via-ca-fondo to-ca-suave text-ca-vino print:bg-white">
      <div className="max-w-[900px] mx-auto px-5 lg:px-8 py-10 lg:py-14 print:p-0">
        <div className="print:hidden">
          <Link href={`/empresarial/camino${q}`} className="inline-flex items-center gap-2 text-sm text-ca-vino/75 hover:text-ca-vino-hondo">
            ← Volver a mi camino
          </Link>
          <h1 className="mt-6 text-3xl lg:text-4xl font-extrabold">Tu documento final</h1>
          <p className="mt-3 text-ca-vino/80 leading-relaxed">
            Aquí se reúne todo lo que escribiste en cada paso, con una explicación de cada tema. Tus datos no se cambian: si algo falta, aparece marcado para que lo completes.
          </p>
          <div className="mt-5 mb-6">
            <BotonImprimir />
          </div>
        </div>

        <article className="rounded-2xl bg-ca-tarjeta p-6 lg:p-10 text-[#2B1A14] shadow-[0_10px_40px_-12px_rgba(0,0,0,0.5)] print:shadow-none print:rounded-none">
          <div className="text-xs font-bold uppercase tracking-[0.25em] text-ca-oro-texto">Documento del proyecto</div>
          <h1 className="mt-2 text-3xl font-extrabold text-ca-vino">{proyecto.nombre as string}</h1>
          <p className="mt-1 text-sm text-[#6B5A4F]">
            {s(proyecto.pais) ? `${s(proyecto.pais)} · ` : ''}Generado el {hoy}
          </p>

          <section className="mt-8">
            <h2 className="border-b-2 border-ca-oro pb-1 text-xl font-extrabold text-ca-vino">Contenido</h2>
            <ol className="mt-3 grid gap-x-8 gap-y-1 text-[15px] sm:grid-cols-2">
              {indice.map((x) => (
                <li key={x.n} className="flex items-baseline justify-between gap-3 border-b border-[#E7DCCB] py-1">
                  <span>
                    {x.n}. {x.titulo}
                  </span>
                  <span className={`text-xs ${x.hecho ? 'text-ca-oro-texto' : 'text-[#6B5A4F]'}`}>{x.hecho ? 'Completa' : 'Pendiente'}</span>
                </li>
              ))}
            </ol>
          </section>

          <ResumenVisual
            precio={precioN}
            unidadPrecio={s(p?.unidad_precio)}
            margen={mgn}
            utilidadMes={r ? r.utilidadMes : null}
            recuperacion={r ? formatoMeses(r.mesesRecuperacion) : '—'}
            completos={completos}
            total={15}
            interno={balanceDofa.interno}
            externo={balanceDofa.externo}
            embudo={hayTam ? [
              { etiqueta: 'TAM · mercado total', valor: enDinero(t?.tam_valor), detalle: `${formatoNumero(Number(t?.tam_valor))} clientes` },
              { etiqueta: 'SAM · el que puedes atender', valor: enDinero(t?.sam_valor), detalle: `${formatoNumero(Number(t?.sam_valor))} clientes` },
              { etiqueta: 'SOM · lo que puedes captar', valor: enDinero(t?.som_valor), detalle: `${formatoNumero(Number(t?.som_valor))} clientes` },
            ] : []}
            barrasMes={barrasMes}
            inversion={inv}
            inversionTotal={r ? r.inversion : 0}
            moneda={moneda}
          />

          <Bloque
            id="parte-1"
            titulo="1. El proyecto"
            href={`/empresarial/formulacion${q}`}
            vacio={!f}
            intro={PLANTILLAS.proyecto}
            significa={<Significa proyectoId={id} seccion="proyecto" texto={textoDe('proyecto')} />}
          >
            <Tabla
              filas={[
                { dato: 'Tipo de proyecto', valor: s(f?.tipo_proyecto) },
                { dato: 'Sector', valor: s(f?.sector) },
                { dato: 'Ubicación', valor: s(f?.ubicacion) },
                { dato: 'Duración', valor: f?.duracion_meses ? `${f.duracion_meses} meses` : '' },
              ].filter((x) => x.valor)}
            />
            <Texto t="Problema" v={s(f?.problema)} />
            <Texto t="Por qué vale la pena" v={s(f?.justificacion)} />
            <Texto t="Antecedentes" v={s(f?.antecedentes)} />
            <Texto t="Objetivo general" v={s(f?.objetivo_general)} />
            {objetivos.length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Objetivos específicos</div>
                {lista(objetivos)}
              </div>
            )}
            {beneficiarios.length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Quiénes se benefician</div>
                {lista(beneficiarios)}
              </div>
            )}
            {resultados.length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Resultados esperados</div>
                {lista(resultados)}
              </div>
            )}
            <Texto t="Alcance" v={s(f?.alcance)} />
            <Texto t="Lo que no incluye" v={s(f?.exclusiones)} />
          </Bloque>

          <Bloque
            id="parte-2"
            titulo="2. El mercado"
            href={`/empresarial/mercado${q}`}
            vacio={!m}
            intro={PLANTILLAS.mercado}
            significa={<Significa proyectoId={id} seccion="mercado" texto={textoDe('mercado')} />}
          >
            <Tabla
              filas={[
                { dato: 'Producto o servicio', valor: s(m?.producto) },
                { dato: 'Quién compra', valor: etiquetaDe(TIPOS_COMPRADOR, s(m?.tipo_comprador)) },
                { dato: 'Naturaleza', valor: etiquetaDe(NATURALEZAS, s(m?.naturaleza)) },
                { dato: 'Cobertura', valor: etiquetaDe(COBERTURAS, s(m?.cobertura)) },
                { dato: 'Etapa del mercado', valor: etiquetaDe(ETAPAS_MERCADO, s(m?.etapa_mercado)) },
                { dato: 'Ubicación', valor: s(m?.ubicacion) },
              ].filter((x) => x.valor && x.valor !== 'undefined')}
            />
            <Texto t="Descripción del mercado" v={s(m?.descripcion_mercado)} />
            <Texto t="Delimitación" v={s(m?.delimitacion)} />
            <Texto t="Restricciones" v={s(m?.restricciones)} />
            {(segs.data ?? []).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Segmentos de clientes</div>
                <ul className="mt-1 space-y-2">
                  {(segs.data ?? []).map((x, i) => (
                    <li key={i}>
                      <span className="font-semibold">{s(x.nombre)}</span>
                      {s(x.descripcion) ? ` — ${s(x.descripcion)}` : ''}
                      {s(x.necesidades) ? <span className="block text-sm text-[#6B5A4F]">Necesita: {s(x.necesidades)}</span> : null}
                      {s(x.capacidad_compra) ? <span className="block text-sm text-[#6B5A4F]">Capacidad de compra: {s(x.capacidad_compra)}</span> : null}
                      {s(x.barreras) ? <span className="block text-sm text-[#6B5A4F]">Barreras: {s(x.barreras)}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Bloque>

          <Bloque
            id="parte-3"
            titulo="3. Tamaño y demanda"
            href={`/empresarial/mercado/demanda${q}`}
            vacio={!t}
            intro={PLANTILLAS.demanda}
            significa={<Significa proyectoId={id} seccion="demanda" texto={textoDe('demanda')} />}
          >
            <Tabla
              filas={[
                { dato: 'Gasto anual por cliente', valor: gasto !== null ? din(gasto) : '', cond: s(t?.gasto_condicion) },
                { dato: 'Mercado total (TAM)', valor: t?.tam_valor != null ? `${formatoNumero(Number(t.tam_valor))} clientes · ${enDinero(t.tam_valor)} al año` : '', cond: s(t?.tam_condicion) },
                { dato: 'Mercado que puedes atender (SAM)', valor: t?.sam_valor != null ? `${formatoNumero(Number(t.sam_valor))} clientes · ${enDinero(t.sam_valor)} al año` : '', cond: s(t?.sam_condicion) },
                { dato: 'Lo que puedes captar (SOM)', valor: t?.som_valor != null ? `${formatoNumero(Number(t.som_valor))} clientes · ${enDinero(t.som_valor)} al año` : '', cond: s(t?.som_condicion) },
              ].filter((x) => x.valor)}
            />
            <Texto t="Cuántos clientes puedes atender" v={s(t?.capacidad_clientes)} />
            <Texto t="Frecuencia de compra" v={s(t?.frecuencia_compra)} />
            <Texto t="Estacionalidad" v={s(t?.estacionalidad)} />
            <Texto t="Intención de compra" v={s(t?.intencion_compra)} />
            <Texto t="Demanda sin atender" v={s(t?.demanda_insatisfecha)} />
          </Bloque>

          <Bloque
            id="parte-4"
            titulo="4. Competencia, precio y canales"
            href={`/empresarial/mercado/competencia${q}`}
            vacio={!p && (comps.data ?? []).length === 0 && (canales.data ?? []).length === 0}
            intro={PLANTILLAS.competencia}
            significa={<Significa proyectoId={id} seccion="competencia" texto={textoDe('competencia')} />}
          >
            {p && (
              <Tabla
                filas={[
                  { dato: 'Precio', valor: p.precio != null ? `${din(Number(p.precio))}${s(p.unidad_precio) ? ` ${s(p.unidad_precio)}` : ''}` : '' },
                  { dato: 'Costo por unidad', valor: p.costo_unitario != null ? din(Number(p.costo_unitario)) : '' },
                  { dato: 'Cómo se fijó el precio', valor: s(p.metodo) },
                  { dato: 'Por qué ese precio', valor: s(p.justificacion) },
                  { dato: 'Disposición a pagar', valor: s(p.disposicion_pago) },
                ].filter((x) => x.valor)}
              />
            )}
            {(comps.data ?? []).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Competidores</div>
                <ul className="mt-1 space-y-2">
                  {(comps.data ?? []).map((x, i) => (
                    <li key={i}>
                      <span className="font-semibold">{s(x.nombre)}</span>
                      {s(x.producto) ? ` — ${s(x.producto)}` : ''}
                      {x.precio != null ? ` · ${din(Number(x.precio))}${s(x.unidad_precio) ? ` ${s(x.unidad_precio)}` : ''}` : ''}
                      {s(x.fortalezas) ? <span className="block text-sm text-[#6B5A4F]">Fortalezas: {s(x.fortalezas)}</span> : null}
                      {s(x.debilidades) ? <span className="block text-sm text-[#6B5A4F]">Debilidades: {s(x.debilidades)}</span> : null}
                      <span className="block text-xs text-[#6B5A4F]">
                        Fuente: {s(x.fuente) || 'sin fuente'} ({etiquetaCondicion(s(x.condicion))})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(canales.data ?? []).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Canales para llegar al cliente</div>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {(canales.data ?? []).map((x, i) => (
                    <li key={i}>
                      {s(x.tipo)}
                      {s(x.descripcion) ? ` — ${s(x.descripcion)}` : ''}
                      {x.costo_adquisicion != null ? ` · costo por cliente ${din(Number(x.costo_adquisicion))}` : ''}{' '}
                      <span className="text-xs text-[#6B5A4F]">({etiquetaCondicion(s(x.condicion))})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Bloque>

          <Bloque
            id="parte-5"
            titulo="5. Ikigai del proyecto"
            href={`/empresarial/ikigai${q}`}
            vacio={itemsIki.length === 0}
            intro={PLANTILLAS.ikigai}
            significa={<Significa proyectoId={id} seccion="ikigai" texto={textoDe('ikigai')} />}
          >
            <ul className="list-disc space-y-1 pl-5">
              {itemsIki.filter((x) => x.texto).map((x, i) => (
                <li key={i}>
                  {x.texto}: <span className="text-[#6B5A4F]">{nombreRegion(mascara(x))}{x.fuente ? ` · ${x.fuente}` : ''}</span>
                </li>
              ))}
            </ul>
            {lecIki && <p>{lecIki.texto}</p>}
            <p className="text-xs text-[#6B5A4F]">Preguntas: {PREGUNTAS.map((p) => p.titulo).join(' · ')}. Ideas por zona: {Object.entries(conteoPorRegion(itemsIki)).length}.</p>
          </Bloque>

          <Bloque
            id="parte-6"
            titulo="6. Análisis DOFA"
            href={`/empresarial/dofa${q}`}
            vacio={itemsDofa.length === 0}
            intro={PLANTILLAS.dofa}
            significa={<Significa proyectoId={id} seccion="dofa" texto={textoDe('dofa')} />}
          >
            {GUIAS.map((g) => {
              const xs = itemsDofa.filter((i) => i.cuadrante === g.clave && i.texto)
              if (xs.length === 0) return null
              return (
                <div key={g.clave}>
                  <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">{g.titulo}</div>
                  <ul className="list-disc space-y-1 pl-5">
                    {xs.map((x, i) => (
                      <li key={i}>
                        {x.texto} <span className="text-xs text-[#6B5A4F]">(peso {x.impacto} · {etiquetaCondicion(x.condicion)}{x.fuente ? ` · ${x.fuente}` : ''})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            {lecturaDofa && (
              <p>
                <span className="font-semibold">Posición {lecturaDofa.nombre}:</span> {lecturaDofa.texto}
              </p>
            )}
            {CRUCES.map((c) => {
              const xs = itemsDofa.filter((i) => i.cuadrante === c.clave && i.texto)
              if (xs.length === 0) return null
              return (
                <div key={c.clave}>
                  <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Estrategias para {c.titulo.toLowerCase()}</div>
                  <ul className="list-disc space-y-1 pl-5">
                    {xs.map((x, i) => (
                      <li key={i}>{x.texto}</li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </Bloque>

          <Bloque
            id="parte-7"
            titulo="7. Estudio técnico"
            href={`/empresarial/tecnico${q}`}
            vacio={!te}
            intro={PLANTILLAS.tecnico}
            significa={<Significa proyectoId={id} seccion="tecnico" texto={textoDe('tecnico')} />}
          >
            <Tabla
              filas={[
                { dato: 'Solución', valor: s(te?.nombre_solucion) },
                { dato: 'Tipo', valor: etiquetaDe(TIPOS_SOLUCION, s(te?.tipo_solucion)) },
                { dato: 'Se vende por', valor: s(te?.unidad_comercializacion) },
                { dato: 'Estado', valor: etiquetaDe(ESTADOS_SOLUCION, s(te?.estado_solucion)) },
              ].filter((x) => x.valor && x.valor !== 'undefined')}
            />
            <Texto t="Descripción" v={s(te?.descripcion)} />
            <Texto t="Calidad esperada" v={s(te?.calidad_esperada)} />
            <Texto t="Restricciones" v={s(te?.restricciones)} />
            {(specs.data ?? []).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Especificaciones</div>
                <Tabla
                  filas={(specs.data ?? []).map((x) => ({
                    dato: s(x.caracteristica),
                    valor: `${s(x.especificacion)}${s(x.unidad) ? ` ${s(x.unidad)}` : ''}`,
                    cond: s(x.condicion),
                  }))}
                />
              </div>
            )}
            {(pasos.data ?? []).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Cómo se produce o se presta</div>
                <ol className="mt-1 list-decimal space-y-1 pl-5">
                  {(pasos.data ?? []).map((x, i) => (
                    <li key={i}>
                      {s(x.nombre)}
                      {s(x.responsable) ? ` — responsable: ${s(x.responsable)}` : ''}
                      {x.duracion_min != null ? ` · ${formatoMinutos(Number(x.duracion_min))}` : ''}
                    </li>
                  ))}
                </ol>
                {tiempo > 0 && <p className="mt-2 text-sm">Tiempo total por unidad: {formatoMinutos(tiempo)}.</p>}
              </div>
            )}
          </Bloque>

          <Bloque
            id="parte-8"
            titulo="8. Financiero básico"
            href={`/empresarial/financiero${q}`}
            vacio={!fi}
            intro={PLANTILLAS.financiero}
            significa={<Significa proyectoId={id} seccion="financiero" texto={textoDe('financiero')} />}
          >
            {r && (
              <Tabla
                filas={[
                  { dato: 'Precio por unidad', valor: din(num(s(fi?.precio_unitario))) },
                  { dato: 'Costo por unidad', valor: din(num(s(fi?.costo_variable_unitario))) },
                  { dato: 'Unidades por mes', valor: s(fi?.unidades_mes) ? formatoNumero(Number(fi?.unidades_mes)) : '', cond: s(fi?.unidades_condicion) },
                  { dato: 'Inversión inicial', valor: din(r.inversion) },
                  { dato: 'Costos fijos por mes', valor: din(r.fijosMes) },
                  { dato: 'Ingresos por mes', valor: din(r.ingresosMes) },
                  { dato: 'Utilidad por mes', valor: din(r.utilidadMes) },
                  { dato: 'Punto de equilibrio', valor: r.equilibrioUnidades === null ? '' : `${formatoNumero(Math.ceil(r.equilibrioUnidades))} unidades al mes` },
                  { dato: 'Recuperación de la inversión', valor: formatoMeses(r.mesesRecuperacion) },
                ].filter((x) => x.valor && x.valor !== '—')}
              />
            )}
            {itemsFin.filter((x) => x.tipo === 'inversion').length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Inversión inicial</div>
                <Tabla filas={itemsFin.filter((x) => x.tipo === 'inversion').map((x) => ({ dato: x.concepto, valor: din(num(x.valor)), cond: x.condicion }))} />
              </div>
            )}
            {itemsFin.filter((x) => x.tipo === 'costo_fijo').length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">Costos fijos por mes</div>
                <Tabla filas={itemsFin.filter((x) => x.tipo === 'costo_fijo').map((x) => ({ dato: x.concepto, valor: din(num(x.valor)), cond: x.condicion }))} />
              </div>
            )}
            <p className="text-xs text-[#6B5A4F]">Cuentas hechas con las cifras que escribiste; valen lo que valgan sus fuentes. No son una promesa de resultados.</p>
          </Bloque>

          <Bloque
            id="parte-9"
            titulo="9. Radar del entorno"
            href={`/empresarial/entorno${q}`}
            vacio={llenosEnt.length === 0}
            intro={PLANTILLAS.entorno}
            significa={<Significa proyectoId={id} seccion="entorno" texto={textoDe('entorno')} />}
          >
            {llenosEnt.length > 0 ? (
              <RadarEntorno titulo="Radar del entorno: lo que ayuda y lo que perjudica en cada frente" ejes={radarEntorno(itemsEnt).map((p) => ({ etiqueta: p.titulo, ayuda: p.ayuda, perjudica: p.perjudica }))} />
            ) : null}
            {FACTORES_ENTORNO.map((fa) => {
              const xs = llenosEnt.filter((i) => i.factor === fa.clave)
              if (xs.length === 0) return null
              return (
                <div key={fa.clave}>
                  <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">{fa.titulo}</div>
                  <ul className="list-disc space-y-1 pl-5">
                    {xs.map((x, i) => (
                      <li key={i}>
                        {x.texto}{' '}
                        <span className="text-xs text-[#6B5A4F]">
                          ({x.efecto === 'ayuda' ? 'te ayuda' : 'te perjudica'} · peso {x.peso} · {etiquetaCondicion(x.condicion)}
                          {x.fuente ? ` · ${x.fuente}` : ''})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            {lecEnt.map((l, i) => (
              <p key={i}>
                <span className="font-semibold">{l.titulo}:</span> {l.texto}
              </p>
            ))}
          </Bloque>

          <Bloque
            id="parte-10"
            titulo="10. Mapa de presiones del sector"
            href={`/empresarial/presiones${q}`}
            vacio={llenosPre.length === 0}
            intro={PLANTILLAS.presiones}
            significa={<Significa proyectoId={id} seccion="presiones" texto={textoDe('presiones')} />}
          >
            {llenosPre.length > 0 ? (
              <RadarEntorno titulo="Mapa de presiones: lo que te protege y lo que te presiona en cada frente" etiquetaAyuda="Lo que te protege" etiquetaDano="Lo que te presiona" textoAyuda="a favor" textoDano="de presión" ejes={radarPresiones(itemsPre).map((p) => ({ etiqueta: p.corto, ayuda: p.protege, perjudica: p.presiona }))} />
            ) : null}
            {FACTORES_PRESION.map((fa) => {
              const xs = llenosPre.filter((i) => i.factor === fa.clave)
              if (xs.length === 0) return null
              return (
                <div key={fa.clave}>
                  <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">{fa.titulo}</div>
                  <ul className="list-disc space-y-1 pl-5">
                    {xs.map((x, i) => (
                      <li key={i}>
                        {x.texto}{' '}
                        <span className="text-xs text-[#6B5A4F]">
                          ({x.efecto === 'presiona' ? 'te presiona' : 'te protege'} · peso {x.peso} · {etiquetaCondicion(x.condicion)}
                          {x.fuente ? ` · ${x.fuente}` : ''})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            {lecPre.map((l, i) => (
              <p key={i}>
                <span className="font-semibold">{l.titulo}:</span> {l.texto}
              </p>
            ))}
          </Bloque>

          <Bloque
            id="parte-11"
            titulo="11. Lienzo del modelo de negocio"
            href={`/empresarial/lienzo${q}`}
            vacio={llenosLie.length === 0}
            intro={PLANTILLAS.lienzo}
            significa={<Significa proyectoId={id} seccion="lienzo" texto={textoDe('lienzo')} />}
          >
            {BLOQUES.map((b) => {
              const xs = llenosLie.filter((i) => i.bloque === b.clave)
              if (xs.length === 0) return null
              return (
                <div key={b.clave}>
                  <div className="text-xs font-bold uppercase tracking-wider text-ca-oro-texto">{b.titulo}</div>
                  <ul className="list-disc space-y-1 pl-5">
                    {xs.map((x, i) => (
                      <li key={i}>
                        {x.texto}{' '}
                        <span className="text-xs text-[#6B5A4F]">
                          ({etiquetaCondicion(x.condicion)}
                          {x.fuente ? ` · ${x.fuente}` : ''})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            {lecLie.map((l, i) => (
              <p key={i}>
                <span className="font-semibold">{l.titulo}:</span> {l.texto}
              </p>
            ))}
          </Bloque>

          <Bloque
            id="parte-12"
            titulo="12. Termómetro de riesgos"
            href={`/empresarial/riesgos${q}`}
            vacio={riesgosOrd.length === 0}
            intro={PLANTILLAS.riesgos}
            significa={<Significa proyectoId={id} seccion="riesgos" texto={textoDe('riesgos')} />}
          >
            <div className="flex flex-wrap gap-2">
              {contarPorNivel(itemsRie).map((c) => (
                <span key={c.nivel} className="rounded-full px-3 py-1 text-xs font-bold text-white" style={{ backgroundColor: COLOR_NIVEL[c.nivel] }}>
                  {c.nivel}: {c.cantidad}
                </span>
              ))}
            </div>
            <MapaCalor riesgos={riesgosOrd} />
            <ol className="space-y-3">
              {riesgosOrd.map((x) => (
                <li key={x.numero} className="break-inside-avoid">
                  <span className="mr-2 inline-block rounded px-2 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: COLOR_NIVEL[x.nivel] }}>
                    {x.numero} · {x.nivel}
                  </span>
                  <span className="font-semibold">{x.item.texto}</span>
                  <span className="block text-sm text-[#6B5A4F]">
                    {tituloCategoria(x.item.categoria)} · probabilidad {x.item.probabilidad} × impacto {x.item.impacto} = {x.puntaje} de 25
                  </span>
                  {x.item.respuesta ? <span className="block text-sm text-[#6B5A4F]">Qué piensa hacer: {etiquetaRespuesta(x.item.respuesta)}</span> : null}
                  {x.item.plan ? <span className="block text-sm text-[#6B5A4F]">Plan: {x.item.plan}</span> : null}
                  {x.item.responsable ? <span className="block text-sm text-[#6B5A4F]">Responsable: {x.item.responsable}</span> : null}
                  <span className="block text-xs text-[#6B5A4F]">
                    Fuente: {x.item.fuente || 'sin fuente'} ({etiquetaCondicion(x.item.condicion)})
                  </span>
                </li>
              ))}
            </ol>
            {lecRie.map((l, i) => (
              <p key={i}>
                <span className="font-semibold">{l.titulo}:</span> {l.texto}
              </p>
            ))}
          </Bloque>

          <Bloque id="parte-13" titulo="13. Costeo" href={`/empresarial/costeo${q}`} vacio={!hayCosteo} intro={INTRO_COSTEO}>
            <p className="text-sm text-[#6B5A4F]">
              Costos fijos repartidos {BASES_REPARTO.find((b) => b.valor === baseCos)?.etiqueta.toLowerCase()}.
            </p>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#6B5A4F]">
                <tr>
                  <th className="py-1 pr-3">Producto o servicio</th>
                  <th className="py-1 pr-3">Precio</th>
                  <th className="py-1 pr-3">Unidades al mes</th>
                  <th className="py-1 pr-3">Costo por unidad</th>
                  <th className="py-1 pr-3">Costo completo</th>
                  <th className="py-1">Ganancia por unidad</th>
                </tr>
              </thead>
              <tbody>
                {resCos.productos.map((x) => (
                  <tr key={x.id} className="border-b border-[#E7DCCB] align-top">
                    <td className="py-1.5 pr-3 font-semibold">{x.nombre}</td>
                    <td className="py-1.5 pr-3">{din(x.precio)}</td>
                    <td className="py-1.5 pr-3">{formatoNumero(x.unidades)}</td>
                    <td className="py-1.5 pr-3">{x.costoVariable > 0 ? din(x.costoVariable) : '—'}</td>
                    <td className="py-1.5 pr-3">{din(x.costoCompleto)}</td>
                    <td className="py-1.5">{din(x.utilidadUnidad)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Tabla
              filas={[
                { dato: 'Ventas al mes', valor: din(resCos.ingresosMes) },
                { dato: 'Costos fijos al mes', valor: resCos.fijosMes > 0 ? din(resCos.fijosMes) : '—' },
                { dato: 'Utilidad al mes', valor: din(resCos.utilidadMes) },
                { dato: 'Ventas necesarias al mes para no perder', valor: din(resCos.equilibrioVentas) },
                { dato: 'Cuánto pueden bajar las ventas antes de perder', valor: resCos.margenSeguridadPct !== null ? `${Math.round(resCos.margenSeguridadPct)} %` : '—' },
              ]}
            />
            {itemsCos.some((x) => x.concepto) && (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {itemsCos
                  .filter((x) => x.concepto)
                  .map((x) => (
                    <li key={x.id}>
                      {x.tipo === 'fijo' ? 'Costo fijo' : `Costo por unidad de ${productosCos.find((p2) => p2.id === x.productoId)?.nombre || 'un producto'}`}: {x.concepto} — {din(num(x.valor))}
                      <span className="text-xs text-[#6B5A4F]">
                        {' '}
                        · Fuente: {x.fuente || 'sin fuente'} ({etiquetaCondicion(x.condicion)})
                      </span>
                    </li>
                  ))}
              </ul>
            )}
            {alertasCos.length > 0 && (
              <div className="text-sm">
                <p className="font-semibold">Avisos:</p>
                <ul className="list-disc pl-5">
                  {alertasCos.map((a, i) => (
                    <li key={i}>
                      {a.nivel}: {a.texto}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Bloque>

          <Bloque id="parte-14" titulo="14. Matriz de prioridades" href={`/empresarial/prioridades${q}`} vacio={!hayPrioridades} intro={INTRO_PRIORIDADES}>
            {GRUPOS_PRIORIDAD.map((g) => {
              const dentro = calcPri.filter((x) => !x.hecha && x.grupo === g.clave)
              if (dentro.length === 0) return null
              return (
                <div key={g.clave} className="break-inside-avoid">
                  <p className="font-semibold">
                    {g.titulo} <span className="text-xs font-normal text-[#6B5A4F]">— {g.ayuda}</span>
                  </p>
                  <ol className="mt-1 space-y-1 text-sm">
                    {dentro.map((x) => {
                      const original = tareasPri.find((y) => y.id === x.id)
                      return (
                        <li key={x.id}>
                          {x.texto}
                          <span className="block text-xs text-[#6B5A4F]">
                            Ayuda {x.impacto} · Esfuerzo {x.esfuerzo} · Urgencia {x.urgencia}
                            {original?.responsable ? ` · Responsable: ${original.responsable}` : ''}
                            {original?.fecha ? ` · Para: ${original.fecha}` : ''}
                          </span>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              )
            })}
            {calcPri.some((x) => x.hecha) && (
              <p className="text-sm">
                <span className="font-semibold">Ya hechas:</span> {calcPri.filter((x) => x.hecha).map((x) => x.texto).join('; ')}
              </p>
            )}
          </Bloque>

          <Bloque id="parte-15" titulo="15. Tablero de metas" href={`/empresarial/metas${q}`} vacio={!hayMetas} intro={INTRO_METAS}>
            {resMet.map((rm) => (
              <div key={rm.grupo} className="break-inside-avoid">
                <p className="font-semibold">{nombreHorizonte(rm.grupo)}</p>
                <p className="text-xs text-[#6B5A4F]">
                  Qué tan claras: {rm.claras} de 100 · Qué tan listo para arrancar: {rm.listas} de 100 · Qué tan despejado el camino: {rm.despejado} de 100
                </p>
                {PARTES_META.map((pm) => {
                  const dentro = llenosMet.filter((x) => x.grupo === rm.grupo && x.parte === pm.clave)
                  if (dentro.length === 0) return null
                  return (
                    <div key={pm.clave} className="mt-2">
                      <p className="text-sm font-semibold">{pm.titulo}</p>
                      <ul className="list-disc space-y-0.5 pl-5 text-sm">
                        {dentro.map((x) => (
                          <li key={x.id}>
                            {x.texto}
                            <span className="text-xs text-[#6B5A4F]">
                              {' '}
                              · Fuente: {x.fuente || 'sin fuente'} ({etiquetaCondicion(x.condicion)})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            ))}
            {lecMet.map((l, i) => (
              <p key={i}>
                <span className="font-semibold">{l.titulo}:</span> {l.texto}
              </p>
            ))}
            {alertasMet.length > 0 && (
              <div className="text-sm">
                <p className="font-semibold">Avisos:</p>
                <ul className="list-disc pl-5">
                  {alertasMet.map((a, i) => (
                    <li key={i}>
                      {a.nivel}: {a.texto}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Bloque>

          <p className="mt-10 border-t border-[#E7DCCB] pt-3 text-xs text-[#6B5A4F]">
            Este documento ordena la información que aportó la persona; no la certifica. Cada dato lleva su condición (verificado, aportado, estimado, supuesto o pendiente).
            Antes de presentarlo a un tercero, comprueba lo que esté marcado como supuesto o pendiente.
          </p>
        </article>
      </div>
    </main>
  )
}
