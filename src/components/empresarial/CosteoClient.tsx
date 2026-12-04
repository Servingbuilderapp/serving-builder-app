'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CONDICIONES, etiquetaCondicion, type Condicion } from '@/lib/empresarial/formulacion'
import { formatoDinero, formatoNumero, num } from '@/lib/empresarial/mercadoDemanda'
import {
  BASES_REPARTO,
  CATEGORIAS_FIJO,
  CATEGORIAS_VARIABLE,
  MAX_PRODUCTOS,
  alertasCosteo,
  calcularCosteo,
  itemCosteoVacio,
  precioParaMargen,
  productoVacio,
  revisarCosteo,
  type BaseReparto,
  type ItemCosteo,
  type ProductoCosteo,
} from '@/lib/empresarial/costeo'

const RELIEVE_BOTON = 'shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm transition-all duration-200'
const RELIEVE_TARJETA = 'shadow-[0_1px_2px_rgba(26,77,104,0.06),0_10px_28px_-14px_rgba(26,77,104,0.22)]'
const CAMPO =
  'mt-1 w-full rounded-lg border border-ca-oro/40 bg-ca-tarjeta px-3 py-2 text-ca-vino placeholder:text-ca-vino/65 focus:outline-none focus:ring-2 focus:ring-ca-oro-claro'
const COLOR_ALERTA: Record<string, string> = {
  Crítica: 'border-ca-rojo/60 bg-ca-rojo/10',
  Importante: 'border-ca-oro/70 bg-ca-fondo',
  Preventiva: 'border-ca-oro/50 bg-ca-fondo',
  Informativa: 'border-ca-oro/45 bg-ca-fondo',
}

interface Props {
  proyecto: { id: string; nombre: string; moneda: string | null }
  productosIniciales: ProductoCosteo[]
  itemsIniciales: ItemCosteo[]
  baseInicial: BaseReparto
  yaGuardado: boolean
  precargado: boolean
}

function Dato({ titulo, valor, ayuda }: { titulo: string; valor: string; ayuda?: string }) {
  return (
    <div className="rounded-xl bg-ca-fondo p-3">
      <div className="text-xs text-ca-vino/75">{titulo}</div>
      <div className="mt-1 text-lg font-extrabold">{valor}</div>
      {ayuda && <div className="mt-1 text-xs text-ca-vino/75">{ayuda}</div>}
    </div>
  )
}

export function CosteoClient({ proyecto, productosIniciales, itemsIniciales, baseInicial, yaGuardado, precargado }: Props) {
  const [productos, setProductos] = useState<ProductoCosteo[]>(productosIniciales.length > 0 ? productosIniciales : [productoVacio()])
  const [items, setItems] = useState<ItemCosteo[]>(itemsIniciales)
  const [base, setBase] = useState<BaseReparto>(baseInicial)
  const [idsProductos, setIdsProductos] = useState<string[]>(productosIniciales.map((p) => p.id))
  const [idsItems, setIdsItems] = useState<string[]>(itemsIniciales.map((i) => i.id))
  const [guardado, setGuardado] = useState(yaGuardado)
  const [sucio, setSucio] = useState(precargado)
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
  const [margenDeseado, setMargenDeseado] = useState('40')

  const botonOro = `h-12 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-ca-oro-claro to-ca-oro text-ca-vino-hondo font-extrabold disabled:opacity-50 disabled:cursor-not-allowed ${RELIEVE_BOTON}`
  const botonSuave = `h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-ca-oro/50 bg-ca-tarjeta text-ca-vino font-semibold ${RELIEVE_BOTON}`
  const din = (n: number | null) => formatoDinero(n, proyecto.moneda)

  const r = useMemo(() => calcularCosteo(productos, items, base), [productos, items, base])
  const alertas = useMemo(() => alertasCosteo(productos, items, r), [productos, items, r])
  const revision = useMemo(() => revisarCosteo(productos, items, r, alertas), [productos, items, r, alertas])
  const faltan = revision.filter((x) => x.obligatorio && !x.cumple)
  const resDe = (id: string) => r.productos.find((x) => x.id === id)
  const fijos = items.filter((i) => i.tipo === 'fijo')
  const margenN = num(margenDeseado)

  const marcar = () => setSucio(true)
  const cambiarProducto = (id: string, x: Partial<ProductoCosteo>) => {
    setProductos((p) => p.map((i) => (i.id === id ? { ...i, ...x } : i)))
    marcar()
  }
  const agregarProducto = () => {
    if (productos.length >= MAX_PRODUCTOS) return
    setProductos((p) => [...p, productoVacio()])
    marcar()
  }
  const quitarProducto = (id: string) => {
    setProductos((p) => p.filter((i) => i.id !== id))
    setItems((p) => p.filter((i) => i.productoId !== id))
    marcar()
  }
  const cambiarItem = (id: string, x: Partial<ItemCosteo>) => {
    setItems((p) => p.map((i) => (i.id === id ? { ...i, ...x } : i)))
    marcar()
  }
  const agregarItem = (tipo: 'variable' | 'fijo', productoId = '') => {
    setItems((p) => [...p, itemCosteoVacio(tipo, productoId)])
    marcar()
  }
  const quitarItem = (id: string) => {
    setItems((p) => p.filter((i) => i.id !== id))
    marcar()
  }

  async function guardar() {
    setAviso(null)
    setGuardando(true)
    const supabase = createClient()

    // Los productos con nombre se guardan; sus costos van con ellos. Los ids nuevos se cambian por ids reales.
    const prods = productos.filter((p) => p.nombre.trim())
    const mapaProd = new Map(prods.map((p) => [p.id, p.id.startsWith('nuevo-') ? crypto.randomUUID() : p.id]))

    const { error: e0 } = await supabase.from('sfpe_costeo').upsert({ proyecto_id: proyecto.id, base_reparto: base, actualizada_en: new Date().toISOString() }, { onConflict: 'proyecto_id' })
    if (e0) {
      setGuardando(false)
      return setAviso({ tipo: 'error', texto: 'No pudimos guardar el Costeo. Intenta de nuevo.' })
    }

    if (prods.length > 0) {
      const filasP = prods.map((p, k) => ({
        id: mapaProd.get(p.id) as string,
        proyecto_id: proyecto.id,
        nombre: p.nombre.trim(),
        precio: num(p.precio),
        unidades_mes: num(p.unidades),
        fuente: p.fuente.trim() || null,
        condicion: p.condicion,
        orden: k + 1,
      }))
      const { error } = await supabase.from('sfpe_costeo_productos').upsert(filasP, { onConflict: 'id' })
      if (error) {
        setGuardando(false)
        return setAviso({ tipo: 'error', texto: 'No pudimos guardar los productos. Intenta de nuevo.' })
      }
    }

    const itemsOk = items.filter((i) => i.concepto.trim() && (i.tipo === 'fijo' || mapaProd.has(i.productoId)))
    const cuenta: Record<string, number> = {}
    const filasI = itemsOk.map((i) => {
      const k = `${i.tipo}-${i.productoId}`
      cuenta[k] = (cuenta[k] ?? 0) + 1
      return {
        anterior: i.id,
        fila: {
          id: i.id.startsWith('nuevo-') ? crypto.randomUUID() : i.id,
          proyecto_id: proyecto.id,
          producto_id: i.tipo === 'variable' ? (mapaProd.get(i.productoId) as string) : null,
          tipo: i.tipo,
          concepto: i.concepto.trim(),
          categoria: i.categoria,
          valor: num(i.valor),
          fuente: i.fuente.trim() || null,
          condicion: i.condicion,
          orden: cuenta[k],
        },
      }
    })
    if (filasI.length > 0) {
      const { error } = await supabase.from('sfpe_costeo_items').upsert(filasI.map((x) => x.fila), { onConflict: 'id' })
      if (error) {
        setGuardando(false)
        return setAviso({ tipo: 'error', texto: 'No pudimos guardar los costos. Intenta de nuevo.' })
      }
    }

    const nuevosI = filasI.map((x) => x.fila.id)
    const borrarI = idsItems.filter((id) => !nuevosI.includes(id))
    if (borrarI.length > 0) await supabase.from('sfpe_costeo_items').delete().in('id', borrarI)
    const nuevosP = [...mapaProd.values()]
    const borrarP = idsProductos.filter((id) => !nuevosP.includes(id))
    if (borrarP.length > 0) await supabase.from('sfpe_costeo_productos').delete().in('id', borrarP)

    const mapaI = new Map(filasI.map((x) => [x.anterior, x.fila.id]))
    setProductos(prods.map((p) => ({ ...p, id: mapaProd.get(p.id) as string })))
    setItems(itemsOk.map((i) => ({ ...i, id: mapaI.get(i.id) ?? i.id, productoId: i.tipo === 'variable' ? (mapaProd.get(i.productoId) as string) : '' })))
    setIdsProductos(nuevosP)
    setIdsItems(nuevosI)
    setGuardado(true)
    setSucio(false)
    setGuardando(false)
    setAviso({ tipo: 'ok', texto: 'Costeo guardado.' })
  }

  const filaItem = (i: ItemCosteo, categorias: { valor: string; etiqueta: string }[], etiquetaValor: string) => (
    <li key={i.id} className="rounded-xl bg-ca-fondo p-3">
      <div className="flex items-start gap-2">
        <div className="grid w-full gap-2 sm:grid-cols-[1fr_10rem]">
          <label className="text-xs text-ca-vino/75">
            ¿Qué es?
            <input value={i.concepto} placeholder="Con tus palabras" onChange={(e) => cambiarItem(i.id, { concepto: e.target.value })} className={CAMPO} />
          </label>
          <label className="text-xs text-ca-vino/75">
            {etiquetaValor}
            <input inputMode="decimal" value={i.valor} placeholder="0" onChange={(e) => cambiarItem(i.id, { valor: e.target.value })} className={CAMPO} />
          </label>
        </div>
        <button type="button" aria-label={`Quitar ${i.concepto || 'costo'}`} onClick={() => quitarItem(i.id)} className="mt-5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ca-oro/40 text-ca-vino/80 hover:text-ca-vino-hondo">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        <label className="text-xs text-ca-vino/75">
          Tipo
          <select value={i.categoria} onChange={(e) => cambiarItem(i.id, { categoria: e.target.value })} className={CAMPO}>
            {categorias.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-ca-vino/75">
          ¿Qué tan seguro es?
          <select aria-label={`Condición: ${i.concepto || 'costo'}`} value={i.condicion} onChange={(e) => cambiarItem(i.id, { condicion: e.target.value as Condicion })} className={CAMPO}>
            {CONDICIONES.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-ca-vino/75">
          ¿De dónde sale?
          <input value={i.fuente} placeholder="Cotización, factura…" onChange={(e) => cambiarItem(i.id, { fuente: e.target.value })} className={CAMPO} />
        </label>
      </div>
    </li>
  )

  return (
    <main className="min-h-screen bg-gradient-to-b from-ca-tarjeta via-ca-fondo to-ca-suave text-ca-vino">
      <div className="max-w-[1000px] mx-auto px-5 lg:px-8 py-10 lg:py-14">
        <Link href={`/empresarial/camino?proyecto=${proyecto.id}`} className="inline-flex items-center gap-2 text-sm text-ca-vino/75 hover:text-ca-vino-hondo">
          <ArrowLeft className="h-4 w-4" /> Volver a mi camino
        </Link>

        <div className="mt-6 text-sm font-bold uppercase tracking-[0.25em] text-ca-oro-texto">Costeo · {proyecto.nombre}</div>
        <h1 className="mt-3 text-3xl lg:text-4xl font-extrabold">¿Cuánto te cuesta lo que vendes?</h1>
        <p className="mt-3 text-ca-vino/80 leading-relaxed">
          Escribe lo que vendes (hasta {MAX_PRODUCTOS} cosas), lo que gastas cada vez que vendes una unidad y lo que pagas cada mes venda o no venda. Con eso calculamos cuánto te cuesta de verdad cada unidad, cuánto te deja y desde qué precio no pierdes.
        </p>
        {precargado && (
          <div role="status" className="mt-4 rounded-2xl border border-ca-oro/60 bg-ca-fondo p-4 text-sm">
            Copiamos lo que ya escribiste en el estudio de mercado y en el financiero. Revísalo, complétalo y guarda.
          </div>
        )}

        <h2 className="mt-8 text-2xl font-extrabold">1. Lo que vendes y lo que cuesta cada unidad</h2>
        <div className="mt-4 space-y-5">
          {productos.map((p, n) => {
            const rp = resDe(p.id)
            const propios = items.filter((i) => i.tipo === 'variable' && i.productoId === p.id)
            return (
              <section key={p.id} className={`rounded-2xl border border-ca-oro/50 bg-ca-tarjeta p-5 ${RELIEVE_TARJETA}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-extrabold">Producto o servicio {n + 1}</h3>
                  {productos.length > 1 && (
                    <button type="button" aria-label={`Quitar producto ${n + 1}`} onClick={() => quitarProducto(p.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ca-oro/40 text-ca-vino/80 hover:text-ca-vino-hondo">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <label className="text-xs text-ca-vino/75 sm:col-span-3">
                    Nombre
                    <input value={p.nombre} placeholder="Ej.: Pan de bono (bolsa de 6)" onChange={(e) => cambiarProducto(p.id, { nombre: e.target.value })} className={CAMPO} />
                  </label>
                  <label className="text-xs text-ca-vino/75">
                    Precio de venta por unidad
                    <input inputMode="decimal" value={p.precio} placeholder="0" onChange={(e) => cambiarProducto(p.id, { precio: e.target.value })} className={CAMPO} />
                  </label>
                  <label className="text-xs text-ca-vino/75">
                    Unidades que vendes al mes
                    <input inputMode="decimal" value={p.unidades} placeholder="0" onChange={(e) => cambiarProducto(p.id, { unidades: e.target.value })} className={CAMPO} />
                  </label>
                  <label className="text-xs text-ca-vino/75">
                    ¿Qué tan seguras son esas ventas?
                    <select aria-label={`Condición de las ventas de ${p.nombre || 'producto'}`} value={p.condicion} onChange={(e) => cambiarProducto(p.id, { condicion: e.target.value as Condicion })} className={CAMPO}>
                      {CONDICIONES.map((c) => (
                        <option key={c.valor} value={c.valor}>
                          {c.etiqueta}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-ca-vino/75 sm:col-span-3">
                    ¿De dónde sale el precio y la cantidad?
                    <input value={p.fuente} placeholder="Estudio de mercado, pedidos, preventas…" onChange={(e) => cambiarProducto(p.id, { fuente: e.target.value })} className={CAMPO} />
                  </label>
                </div>

                <h4 className="mt-5 font-extrabold">Lo que gastas cada vez que vendes una unidad</h4>
                <p className="mt-1 text-xs text-ca-vino/75">Insumos, mano de obra de este producto, empaque, comisiones. Escribe el valor de UNA unidad. Ejemplo: harina y queso, $1.800.</p>
                <ul className="mt-3 space-y-3">{propios.map((i) => filaItem(i, CATEGORIAS_VARIABLE, 'Valor por unidad'))}</ul>
                <button type="button" onClick={() => agregarItem('variable', p.id)} className={`mt-3 ${botonSuave}`}>
                  <Plus className="h-4 w-4" /> Agregar un costo por unidad
                </button>

                {rp && p.nombre.trim() && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={`Resultado de ${p.nombre}`}>
                    <Dato titulo="Costo por unidad (solo lo variable)" valor={rp.costoVariable > 0 ? din(rp.costoVariable) : '—'} />
                    <Dato titulo="Te deja por unidad" valor={din(rp.margenUnidad)} ayuda={rp.margenPct !== null ? `${Math.round(rp.margenPct)} % del precio` : undefined} />
                    <Dato titulo="Costos fijos que le tocan por unidad" valor={din(rp.fijoUnidad)} />
                    <Dato titulo="Costo completo por unidad" valor={din(rp.costoCompleto)} ayuda={rp.utilidadUnidad !== null ? `Ganas ${din(rp.utilidadUnidad)} por unidad` : undefined} />
                  </div>
                )}
              </section>
            )
          })}
        </div>
        {productos.length < MAX_PRODUCTOS && (
          <button type="button" onClick={agregarProducto} className={`mt-4 ${botonSuave}`}>
            <Plus className="h-4 w-4" /> Agregar otro producto o servicio
          </button>
        )}

        <h2 className="mt-10 text-2xl font-extrabold">2. Lo que pagas cada mes venda o no venda</h2>
        <section className={`mt-4 rounded-2xl border border-ca-oro/50 bg-ca-tarjeta p-5 ${RELIEVE_TARJETA}`}>
          <p className="text-sm text-ca-vino/80">Arriendo, personal fijo, internet, licencias, contabilidad. Escribe el valor de UN mes. Son del negocio completo, no de un producto.</p>
          <ul className="mt-4 space-y-3">{fijos.map((i) => filaItem(i, CATEGORIAS_FIJO, 'Valor por mes'))}</ul>
          <button type="button" onClick={() => agregarItem('fijo')} className={`mt-3 ${botonSuave}`}>
            <Plus className="h-4 w-4" /> Agregar un costo fijo
          </button>
          {productos.filter((p) => p.nombre.trim()).length > 1 && (
            <fieldset className="mt-5">
              <legend className="font-extrabold">¿Cómo repartimos los costos fijos entre tus productos?</legend>
              <div className="mt-2 space-y-2">
                {BASES_REPARTO.map((b) => (
                  <label key={b.valor} className="flex items-start gap-3 rounded-xl bg-ca-fondo p-3 text-sm">
                    <input type="radio" name="base" checked={base === b.valor} onChange={() => { setBase(b.valor); marcar() }} className="mt-1" />
                    <span>
                      <span className="block font-semibold">{b.etiqueta}</span>
                      <span className="block text-xs text-ca-vino/75">{b.ayuda}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </section>

        <h2 className="mt-10 text-2xl font-extrabold">3. Lo que sale con tus cifras</h2>
        <section className={`mt-4 rounded-2xl border border-ca-oro/50 bg-ca-tarjeta p-5 ${RELIEVE_TARJETA}`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Dato titulo="Vendes al mes" valor={din(r.ingresosMes)} />
            <Dato titulo="Costos fijos al mes" valor={r.fijosMes > 0 ? din(r.fijosMes) : '—'} />
            <Dato titulo="Te queda al mes" valor={din(r.utilidadMes)} ayuda={r.utilidadMes !== null && r.utilidadMes < 0 ? 'Estás perdiendo dinero' : undefined} />
            <Dato titulo="Debes vender al mes para no perder" valor={din(r.equilibrioVentas)} ayuda="Es tu punto de equilibrio en dinero." />
            <Dato titulo="Cuánto pueden bajar tus ventas" valor={r.margenSeguridadPct !== null ? `${Math.round(r.margenSeguridadPct)} %` : '—'} ayuda="Antes de empezar a perder." />
          </div>
          {r.productos.length > 1 && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Comparación de productos</caption>
                <thead className="text-xs text-ca-vino/75">
                  <tr>
                    <th className="py-2 pr-3">Producto</th>
                    <th className="py-2 pr-3">Precio</th>
                    <th className="py-2 pr-3">Costo completo</th>
                    <th className="py-2 pr-3">Ganas por unidad</th>
                    <th className="py-2">Unidades al mes</th>
                  </tr>
                </thead>
                <tbody>
                  {r.productos.map((x) => (
                    <tr key={x.id} className="border-t border-ca-oro/30">
                      <td className="py-2 pr-3 font-semibold">{x.nombre}</td>
                      <td className="py-2 pr-3">{din(x.precio)}</td>
                      <td className="py-2 pr-3">{din(x.costoCompleto)}</td>
                      <td className="py-2 pr-3">{din(x.utilidadUnidad)}</td>
                      <td className="py-2">{formatoNumero(x.unidades)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 rounded-xl bg-ca-fondo p-4">
            <h3 className="font-extrabold">¿A qué precio vender para ganar lo que quieres?</h3>
            <label className="mt-2 block text-xs text-ca-vino/75">
              Cuánto quieres que te deje cada venta, en % del precio
              <input inputMode="decimal" value={margenDeseado} onChange={(e) => setMargenDeseado(e.target.value)} className={`${CAMPO} sm:max-w-[10rem]`} />
            </label>
            <ul className="mt-3 space-y-1 text-sm">
              {r.productos.filter((x) => x.nombre).map((x) => {
                const precio = margenN !== null ? precioParaMargen(x.costoCompleto, margenN) : null
                return (
                  <li key={x.id}>
                    <span className="font-semibold">{x.nombre}:</span> {precio !== null ? `${din(precio)} por unidad (hoy cobras ${din(x.precio)})` : 'faltan datos para calcularlo'}
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-xs text-ca-vino/75">Es solo una cuenta con tus costos. Antes de cambiar el precio, revisa cuánto pagaría tu cliente y cuánto cobra la competencia.</p>
          </div>
        </section>

        {alertas.length > 0 && (
          <section className="mt-6 space-y-3" aria-label="Alertas">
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
          <p className="mt-3 text-xs text-ca-vino/75">Dato marcado como “{etiquetaCondicion('supuesto')}” o “{etiquetaCondicion('pendiente')}”: compruébalo antes de presentarlo como hecho.</p>
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={guardar} disabled={guardando} className={botonOro}>
            {guardando ? 'Guardando…' : 'Guardar Costeo'}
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
