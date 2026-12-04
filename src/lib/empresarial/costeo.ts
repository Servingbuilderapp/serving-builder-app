/**
 * Costeo (Camino A) — cuánto cuesta lo que se vende. Cálculo determinístico, sin IA.
 *
 * La persona escribe, por cada producto o servicio: precio, unidades al mes y los costos que
 * se gastan POR CADA UNIDAD (insumos, mano de obra directa, empaque, comisiones).
 * Aparte escribe los costos fijos del negocio por mes (arriendo, personal fijo, licencias).
 * El sistema reparte los fijos entre los productos con una regla que la persona ve y puede cambiar
 * (por ventas o por unidades), y calcula:
 *
 *   costo variable por unidad = suma de sus costos por unidad
 *   margen por unidad         = precio − costo variable
 *   fijo por unidad           = (fijos del mes × su parte) ÷ unidades al mes
 *   costo completo por unidad = costo variable + fijo por unidad
 *   utilidad por unidad       = precio − costo completo
 *
 * Los resultados no se guardan: se recalculan siempre. Si falta un dato, el resultado dice "—",
 * nunca cero. Nada se inventa.
 */

import type { Condicion } from '@/lib/empresarial/formulacion'
import { num } from '@/lib/empresarial/mercadoDemanda'

export type BaseReparto = 'ventas' | 'unidades'
export const BASES_REPARTO: { valor: BaseReparto; etiqueta: string; ayuda: string }[] = [
  { valor: 'ventas', etiqueta: 'Según lo que vende cada uno', ayuda: 'El que más dinero deja, carga más costos fijos. Sirve cuando los precios son muy distintos.' },
  { valor: 'unidades', etiqueta: 'Según cuántas unidades se venden', ayuda: 'Cada unidad carga lo mismo. Sirve cuando los productos son parecidos.' },
]

export const MAX_PRODUCTOS = 5

export const CATEGORIAS_VARIABLE = [
  { valor: 'materiales', etiqueta: 'Materiales o insumos' },
  { valor: 'mano_obra', etiqueta: 'Mano de obra de este producto' },
  { valor: 'empaque', etiqueta: 'Empaque y entrega' },
  { valor: 'comision', etiqueta: 'Comisiones o plataformas' },
  { valor: 'otro', etiqueta: 'Otro' },
]
export const CATEGORIAS_FIJO = [
  { valor: 'personal', etiqueta: 'Personal fijo' },
  { valor: 'arriendo', etiqueta: 'Arriendo y servicios' },
  { valor: 'tecnologia', etiqueta: 'Tecnología y licencias' },
  { valor: 'comercial', etiqueta: 'Publicidad y ventas' },
  { valor: 'administrativo', etiqueta: 'Administración y contabilidad' },
  { valor: 'otro', etiqueta: 'Otro' },
]

export interface ProductoCosteo {
  id: string
  nombre: string
  precio: string
  unidades: string
  fuente: string
  condicion: Condicion
}

export interface ItemCosteo {
  id: string
  /** Vacío en los costos fijos. */
  productoId: string
  tipo: 'variable' | 'fijo'
  concepto: string
  categoria: string
  valor: string
  fuente: string
  condicion: Condicion
}

let contador = 0
export const nuevoIdCosteo = () => `nuevo-${Date.now().toString(36)}-c${contador++}`

export const productoVacio = (): ProductoCosteo => ({ id: nuevoIdCosteo(), nombre: '', precio: '', unidades: '', fuente: '', condicion: 'estimado' })
export const itemCosteoVacio = (tipo: 'variable' | 'fijo', productoId = ''): ItemCosteo => ({
  id: nuevoIdCosteo(),
  productoId: tipo === 'fijo' ? '' : productoId,
  tipo,
  concepto: '',
  categoria: 'otro',
  valor: '',
  fuente: '',
  condicion: 'estimado',
})

const t = (s: string) => s.replace(/\s+/g, ' ').trim()
const hay = (s: string) => t(s).length > 0
export const productosLlenos = (ps: ProductoCosteo[]) => ps.filter((p) => hay(p.nombre))
const itemsVariables = (items: ItemCosteo[], productoId: string) => items.filter((i) => i.tipo === 'variable' && i.productoId === productoId && hay(i.concepto))
const itemsFijos = (items: ItemCosteo[]) => items.filter((i) => i.tipo === 'fijo' && hay(i.concepto))

export interface ResultadoProducto {
  id: string
  nombre: string
  precio: number | null
  unidades: number | null
  costoVariable: number
  margenUnidad: number | null
  margenPct: number | null
  /** Parte de los costos fijos que le toca (0 a 1). */
  parte: number | null
  fijoMes: number | null
  fijoUnidad: number | null
  costoCompleto: number | null
  utilidadUnidad: number | null
  utilidadMes: number | null
  ingresosMes: number | null
}

export interface ResultadoCosteo {
  productos: ResultadoProducto[]
  fijosMes: number
  ingresosMes: number | null
  variablesMes: number | null
  utilidadMes: number | null
  /** Margen de contribución de todo el negocio, en % de las ventas. */
  contribucionPct: number | null
  /** Ventas del mes con las que no hay pérdida ni ganancia. */
  equilibrioVentas: number | null
  /** Cuánto pueden bajar las ventas antes de perder, en % de las ventas. */
  margenSeguridadPct: number | null
}

export function calcularCosteo(productos: ProductoCosteo[], items: ItemCosteo[], base: BaseReparto): ResultadoCosteo {
  const ps = productosLlenos(productos)
  const fijosMes = itemsFijos(items).reduce((a, i) => a + (num(i.valor) ?? 0), 0)

  const bruto = ps.map((p) => {
    const precio = num(p.precio)
    const unidades = num(p.unidades)
    const costoVariable = itemsVariables(items, p.id).reduce((a, i) => a + (num(i.valor) ?? 0), 0)
    return { p, precio, unidades, costoVariable }
  })

  // Base del reparto: solo cuentan los productos que tienen los datos necesarios.
  const pesoDe = (x: (typeof bruto)[number]): number | null => {
    if (x.unidades === null) return null
    if (base === 'unidades') return x.unidades
    return x.precio !== null ? x.precio * x.unidades : null
  }
  const pesos = bruto.map(pesoDe)
  const totalPeso = pesos.reduce<number>((a, w) => a + (w ?? 0), 0)

  const productosRes: ResultadoProducto[] = bruto.map((x, k) => {
    const { precio, unidades, costoVariable } = x
    const margenUnidad = precio !== null && costoVariable > 0 ? precio - costoVariable : null
    const margenPct = margenUnidad !== null && precio !== null && precio > 0 ? (margenUnidad / precio) * 100 : null
    const w = pesos[k]
    const parte = w !== null && totalPeso > 0 ? w / totalPeso : null
    const fijoMes = parte !== null ? fijosMes * parte : null
    const fijoUnidad = fijoMes !== null && unidades !== null && unidades > 0 ? fijoMes / unidades : null
    const costoCompleto = costoVariable > 0 && fijoUnidad !== null ? costoVariable + fijoUnidad : null
    const utilidadUnidad = precio !== null && costoCompleto !== null ? precio - costoCompleto : null
    const utilidadMes = utilidadUnidad !== null && unidades !== null ? utilidadUnidad * unidades : null
    const ingresosMes = precio !== null && unidades !== null ? precio * unidades : null
    return { id: x.p.id, nombre: t(x.p.nombre), precio, unidades, costoVariable, margenUnidad, margenPct, parte, fijoMes, fijoUnidad, costoCompleto, utilidadUnidad, utilidadMes, ingresosMes }
  })

  // Totales del negocio: solo si todos los productos tienen precio, unidades y costo por unidad.
  const completos = productosRes.length > 0 && productosRes.every((r) => r.precio !== null && r.unidades !== null && r.costoVariable > 0)
  const ingresosMes = completos ? productosRes.reduce((a, r) => a + (r.ingresosMes ?? 0), 0) : null
  const variablesMes = completos ? productosRes.reduce((a, r) => a + r.costoVariable * (r.unidades ?? 0), 0) : null
  const utilidadMes = ingresosMes !== null && variablesMes !== null ? ingresosMes - variablesMes - fijosMes : null
  const contribucionPct = ingresosMes !== null && ingresosMes > 0 && variablesMes !== null ? ((ingresosMes - variablesMes) / ingresosMes) * 100 : null
  const equilibrioVentas = contribucionPct !== null && contribucionPct > 0 && fijosMes > 0 ? fijosMes / (contribucionPct / 100) : null
  const margenSeguridadPct = equilibrioVentas !== null && ingresosMes !== null && ingresosMes > 0 ? ((ingresosMes - equilibrioVentas) / ingresosMes) * 100 : null

  return { productos: productosRes, fijosMes, ingresosMes, variablesMes, utilidadMes, contribucionPct, equilibrioVentas, margenSeguridadPct }
}

export type NivelAlerta = 'Informativa' | 'Preventiva' | 'Importante' | 'Crítica'
export interface Alerta {
  nivel: NivelAlerta
  texto: string
}

export function alertasCosteo(productos: ProductoCosteo[], items: ItemCosteo[], r: ResultadoCosteo): Alerta[] {
  const a: Alerta[] = []
  for (const p of r.productos) {
    if (p.precio !== null && p.costoVariable > 0 && p.precio <= p.costoVariable)
      a.push({ nivel: 'Crítica', texto: `“${p.nombre}”: el precio es menor o igual que lo que cuesta cada unidad. Cada venta te deja pérdida o nada. Revisa el precio o los costos.` })
    else if (p.precio !== null && p.costoCompleto !== null && p.precio < p.costoCompleto)
      a.push({ nivel: 'Importante', texto: `“${p.nombre}”: cubre lo que cuesta producirlo, pero no alcanza a pagar su parte de los costos fijos. Con este precio y estas ventas pierdes en este producto.` })
    if (p.costoVariable === 0)
      a.push({ nivel: 'Preventiva', texto: `“${p.nombre}” no tiene costos por unidad. Casi todo producto gasta algo cada vez que se vende (insumos, empaque, comisión).` })
  }
  if (r.productos.length > 0 && r.fijosMes === 0)
    a.push({ nivel: 'Preventiva', texto: 'No registraste costos fijos. Casi todo negocio tiene alguno (personal, arriendo, internet, contabilidad). Revisa que no falte ninguno.' })
  if (r.productos.length > 1 && r.equilibrioVentas !== null)
    a.push({ nivel: 'Informativa', texto: 'El punto de equilibrio depende de cuánto vendes de cada producto. Si cambia esa mezcla, cambia el equilibrio.' })
  if (r.utilidadMes !== null && r.utilidadMes < 0 && !r.productos.some((p) => p.precio !== null && p.costoVariable > 0 && p.precio <= p.costoVariable))
    a.push({ nivel: 'Importante', texto: 'Con estas cifras pierdes dinero cada mes: lo que dejan las ventas no alcanza a pagar los costos fijos.' })
  if (productos.some((p) => hay(p.nombre) && hay(p.unidades) && (p.condicion === 'supuesto' || p.condicion === 'pendiente')))
    a.push({ nivel: 'Preventiva', texto: 'Alguna cantidad de ventas es un supuesto. Todo el costeo depende de ella: pruébala con pedidos o preventas reales.' })
  const sinFuente = items.filter((i) => hay(i.concepto) && !hay(i.fuente))
  if (sinFuente.length > 0)
    a.push({ nivel: 'Informativa', texto: `${sinFuente.length === 1 ? 'Un costo no tiene' : `${sinFuente.length} costos no tienen`} fuente (cotización, factura, precio visto). Mejor respaldarlos antes de presentar el proyecto.` })
  return a
}

export interface Revision {
  clave: string
  texto: string
  cumple: boolean
  obligatorio: boolean
  ayuda: string
}

export function revisarCosteo(productos: ProductoCosteo[], items: ItemCosteo[], r: ResultadoCosteo, alertas: Alerta[]): Revision[] {
  const ps = productosLlenos(productos)
  return [
    { clave: 'producto', texto: 'Tiene al menos un producto o servicio.', cumple: ps.length > 0, obligatorio: true, ayuda: 'Lo que vendes. Puedes poner hasta 5.' },
    { clave: 'precio', texto: 'Cada producto tiene precio y unidades al mes.', cumple: ps.length > 0 && ps.every((p) => hay(p.precio) && hay(p.unidades)), obligatorio: true, ayuda: 'El precio es el mismo del estudio de mercado.' },
    { clave: 'variables', texto: 'Cada producto tiene costos por unidad.', cumple: ps.length > 0 && ps.every((p) => itemsVariables(items, p.id).some((i) => hay(i.valor))), obligatorio: true, ayuda: 'Lo que gastas cada vez que vendes uno.' },
    { clave: 'fijos', texto: 'Tiene al menos un costo fijo mensual.', cumple: itemsFijos(items).some((i) => hay(i.valor)), obligatorio: true, ayuda: 'Lo que pagas cada mes venda o no venda.' },
    { clave: 'coherencia', texto: 'No hay alertas críticas.', cumple: alertas.every((x) => x.nivel !== 'Crítica'), obligatorio: true, ayuda: 'Revisa las alertas.' },
    { clave: 'fuentes', texto: 'Cada costo tiene su fuente.', cumple: items.some((i) => hay(i.concepto)) && items.filter((i) => hay(i.concepto)).every((i) => hay(i.fuente)), obligatorio: false, ayuda: 'Cotización, factura, precio visto en una tienda.' },
    { clave: 'positivo', texto: 'Con estas cifras el negocio deja utilidad cada mes.', cumple: r.utilidadMes !== null && r.utilidadMes > 0, obligatorio: false, ayuda: 'Si no, ajusta precio, costos o ventas.' },
  ]
}

/** Precio con el que un producto pagaría todos sus costos si se cobra un margen sobre el precio. Solo si hay costo completo. */
export function precioParaMargen(costoCompleto: number | null, margenPct: number): number | null {
  if (costoCompleto === null || margenPct < 0 || margenPct >= 100) return null
  return costoCompleto / (1 - margenPct / 100)
}

/** Texto fijo para el Documento final: qué es este tema y por qué importa. */
export const INTRO_COSTEO = {
  que: 'El costeo calcula cuánto cuesta de verdad cada producto o servicio: lo que se gasta cada vez que se vende una unidad, más la parte que le toca de los costos fijos del mes. Con eso se ve cuánto deja cada venta y cuánto hay que vender para no perder.',
  porque:
    'Muchos negocios fijan el precio sin saber cuánto les cuesta producir. Conocer el costo completo evita vender con pérdida sin darse cuenta y muestra a partir de qué precio el negocio se sostiene.',
}
