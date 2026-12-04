import React from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CosteoClient } from '@/components/empresarial/CosteoClient'
import type { Condicion } from '@/lib/empresarial/formulacion'
import { nuevoIdCosteo, type BaseReparto, type ItemCosteo, type ProductoCosteo } from '@/lib/empresarial/costeo'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Costeo | Serving',
}

const mensaje = (titulo: string, texto: string) => (
  <main className="min-h-screen bg-gradient-to-b from-ca-tarjeta via-ca-fondo to-ca-suave text-ca-vino flex items-center justify-center px-5">
    <div className="max-w-md text-center">
      <h1 className="text-2xl font-extrabold">{titulo}</h1>
      <p className="mt-3 text-ca-vino/80">{texto}</p>
      <Link href="/empresarial" className="mt-6 inline-block underline">
        Volver a mis proyectos
      </Link>
    </div>
  </main>
)

const s = (x: unknown) => (x === null || x === undefined ? '' : String(x).trim())

/**
 * Costeo: cuánto cuesta lo que vendes. Si todavía no hay nada guardado, copia (sin inventar) lo que la
 * persona ya escribió en el estudio de mercado y en el financiero: precio, costo por unidad, ventas al mes
 * y costos fijos. Lee con la sesión de la persona: solo ve lo suyo.
 */
export default async function CosteoPage({ searchParams }: { searchParams: Promise<{ proyecto?: string }> }) {
  const { proyecto: proyectoId } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=/empresarial')
  if (!proyectoId) return mensaje('Falta el proyecto', 'Entra desde “Mis proyectos”, abre tu proyecto y luego este paso.')

  const { data: proyecto } = await supabase.from('sfpe_proyectos').select('id, nombre, moneda').eq('id', proyectoId).maybeSingle()
  if (!proyecto) return mensaje('No encontramos ese proyecto', 'Revisa que hayas entrado con tu cuenta.')

  const { data: cfg } = await supabase.from('sfpe_costeo').select('base_reparto').eq('proyecto_id', proyecto.id).maybeSingle()
  const { data: ps } = await supabase
    .from('sfpe_costeo_productos')
    .select('id, nombre, precio, unidades_mes, fuente, condicion')
    .eq('proyecto_id', proyecto.id)
    .order('orden', { ascending: true })
  const { data: it } = await supabase
    .from('sfpe_costeo_items')
    .select('id, producto_id, tipo, concepto, categoria, valor, fuente, condicion')
    .eq('proyecto_id', proyecto.id)
    .order('orden', { ascending: true })

  let productos: ProductoCosteo[] = (ps ?? []).map((x) => ({
    id: x.id as string,
    nombre: s(x.nombre),
    precio: s(x.precio),
    unidades: s(x.unidades_mes),
    fuente: s(x.fuente),
    condicion: x.condicion as Condicion,
  }))
  const items: ItemCosteo[] = (it ?? []).map((x) => ({
    id: x.id as string,
    productoId: s(x.producto_id),
    tipo: x.tipo as 'variable' | 'fijo',
    concepto: s(x.concepto),
    categoria: s(x.categoria) || 'otro',
    valor: s(x.valor),
    fuente: s(x.fuente),
    condicion: x.condicion as Condicion,
  }))
  const yaGuardado = productos.length > 0 || items.length > 0
  let precargado = false

  if (!yaGuardado) {
    const { data: precio } = await supabase.from('sfpe_mercado_precio').select('precio, costo_unitario').eq('proyecto_id', proyecto.id).maybeSingle()
    const { data: fin } = await supabase.from('sfpe_financiero').select('unidades_mes, unidades_fuente, unidades_condicion').eq('proyecto_id', proyecto.id).maybeSingle()
    const { data: fijos } = await supabase
      .from('sfpe_financiero_items')
      .select('concepto, categoria, valor, fuente, condicion')
      .eq('proyecto_id', proyecto.id)
      .eq('tipo', 'costo_fijo')
      .order('orden', { ascending: true })

    const hayPrecio = s(precio?.precio) !== ''
    const hayCosto = s(precio?.costo_unitario) !== ''
    if (hayPrecio || hayCosto || s(fin?.unidades_mes) !== '' || (fijos ?? []).length > 0) {
      const id = nuevoIdCosteo()
      productos = [
        {
          id,
          nombre: s(proyecto.nombre),
          precio: s(precio?.precio),
          unidades: s(fin?.unidades_mes),
          fuente: s(fin?.unidades_fuente),
          condicion: (s(fin?.unidades_condicion) || 'supuesto') as Condicion,
        },
      ]
      if (hayCosto) {
        items.push({ id: nuevoIdCosteo(), productoId: id, tipo: 'variable', concepto: 'Costo por unidad (del estudio de mercado)', categoria: 'otro', valor: s(precio?.costo_unitario), fuente: 'Estudio de mercado', condicion: 'estimado' })
      }
      for (const f of fijos ?? []) {
        items.push({ id: nuevoIdCosteo(), productoId: '', tipo: 'fijo', concepto: s(f.concepto), categoria: s(f.categoria) || 'otro', valor: s(f.valor), fuente: s(f.fuente), condicion: f.condicion as Condicion })
      }
      precargado = true
    }
  }

  const base: BaseReparto = cfg?.base_reparto === 'unidades' ? 'unidades' : 'ventas'

  return (
    <CosteoClient
      proyecto={{ id: proyecto.id as string, nombre: proyecto.nombre as string, moneda: (proyecto.moneda as string | null) ?? null }}
      productosIniciales={productos}
      itemsIniciales={items}
      baseInicial={base}
      yaGuardado={yaGuardado}
      precargado={precargado}
    />
  )
}
