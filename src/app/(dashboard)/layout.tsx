import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PanelShell } from '@/components/panel/PanelShell'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { calcularSiguientePaso } from '@/lib/siguientePaso'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { PuertaCortesia } from '@/components/panel/PuertaCortesia'
import { PuertaConvocatorias, type ConvocatoriaPorResponder } from '@/components/panel/PuertaConvocatorias'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type Perfil = {
  first_name?: string | null
  last_name?: string | null
  full_name?: string | null
  role?: string | null
  email?: string | null
}

export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  // En desarrollo local se permite entrar sin sesión para poder trabajar en las
  // pantallas sin depender de Supabase (mismo comportamiento que ya existía).
  const enDesarrollo = process.env.NODE_ENV === 'development'

  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if ((error || !user) && !enDesarrollo) redirect('/login')

  const correo = user?.email || 'local@desarrollo.test'

  const { data: perfil } = await supabase
    .from('users')
    .select('first_name, last_name, full_name, role, email, socio_id')
    .eq('id', user?.id || '')
    .maybeSingle<Perfil & { socio_id?: string | null }>()

  const { data: proyecto } = await supabase
    .from('proyectos_clientes_serving')
    .select('id, nombre_iniciativa, estado_actual, canal_origen, plan_pago')
    .eq('correo_cliente', correo)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string; nombre_iniciativa: string | null; estado_actual: string | null; canal_origen: string | null; plan_pago: string | null }>()

  const nombrePartes = [perfil?.first_name, perfil?.last_name].filter(Boolean).join(' ').trim()
  const nombreUsuario =
    perfil?.full_name ||
    nombrePartes ||
    (user?.user_metadata?.first_name as string | undefined) ||
    correo.split('@')[0] ||
    'Usuario'

  const esAdmin = perfil?.role === 'admin' || correo === 'servingbuilderapp@gmail.com' || (await esEquipoServing())
  const esSocio = !esAdmin && perfil?.role === 'socio'

  // El administrador tampoco: el proyecto atado a su correo es uno de prueba y
  // confundía (salía arriba aunque estuviera viendo el de un cliente).
  // Un socio de marca blanca no tiene "proyecto activo" propio (administra
  // varios, no es dueño de uno) — nunca se le muestra el proyecto de otra
  // persona en la cabecera.
  const rolUsuario = esAdmin ? 'Administrador' : esSocio ? 'Socio' : 'Cliente'

  // La campanita: lo que le toca al cliente ahora. Si falla, simplemente no se muestra.
  let aviso: { titulo: string; texto: string; accion: { texto: string; href: string } | null } | null = null
  if (!esAdmin && !esSocio && proyecto?.id) {
    try {
      aviso = await calcularSiguientePaso({
        db: supabase,
        proyectoId: String(proyecto.id),
        nombreProyecto: proyecto.nombre_iniciativa,
        nombreCliente: null,
        correoCliente: correo,
        vistaEquipo: false,
      })
    } catch {
      aviso = null
    }
  }

  // La campanita del equipo: cuántos clientes falta escribir y cuántos revisar (lo guarda el aviso diario).
  let alertasEquipo = 0
  if (esAdmin) {
    try {
      const { data: fila } = await supabaseAdmin.from('resumen_equipo').select('datos').eq('id', 'hoy').maybeSingle()
      const datos = (fila?.datos || null) as { escribir?: { id: string }[]; revisar?: unknown[]; cierres?: number } | null
      if (datos) {
        const { data: marcas } = await supabaseAdmin.from('seguimientos_cliente').select('proyecto_id, ultimo_envio').eq('clave', 'wa_manual')
        const ahora = new Date().getTime()
        const escritos = new Set(
          ((marcas || []) as { proyecto_id: string; ultimo_envio: string | null }[])
            .filter((m) => m.ultimo_envio && ahora - new Date(m.ultimo_envio).getTime() < 3 * 86400000)
            .map((m) => String(m.proyecto_id)),
        )
        const porEscribir = (datos.escribir || []).filter((x) => !escritos.has(String(x.id))).length
        const porRevisar = (datos.revisar || []).length
        const cierres = datos.cierres || 0
        alertasEquipo = porEscribir + porRevisar + cierres
        if (alertasEquipo > 0) {
          aviso = {
            titulo: `${porEscribir} por escribir, ${porRevisar} por revisar`,
            texto: `Faltan ${porEscribir} clientes por contactar por WhatsApp, ${porRevisar} proyectos por revisar de nuestro lado y ${cierres} convocatorias cierran pronto.`,
            accion: { texto: 'Abrir Productividad', href: '/admin/productividad' },
          }
        }
      }
    } catch {
      aviso = null
    }
  }

  // Un cliente que entró por el enlace de un socio de marca blanca solo
  // recibe el camino de estructuración — sin App de Ideas, Réplicas ni
  // Academia (acuerdo del 13 sep 2026: esas son cosas de la marca propia
  // de Serving, el socio no las necesita ni las contrató).
  const esClienteMarcaBlanca = !esAdmin && !esSocio && proyecto?.canal_origen === 'marca_blanca'

  // Puerta obligatoria: un cliente con cortesía que aún no aceptó el contrato
  // solo ve la pantalla de aceptación, sin importar a qué sección entre.
  let puerta: { nombre: string | null; comision_pct: number; dias: number } | null = null
  if (!esAdmin && !esSocio && proyecto?.plan_pago === 'cortesia') {
    try {
      const { data: cort } = await supabaseAdmin
        .from('cortesias')
        .select('nombre, comision_pct, dias, acepto_en')
        .ilike('correo', correo.toLowerCase().trim())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle<{ nombre: string | null; comision_pct: number; dias: number; acepto_en: string | null }>()
      if (cort && !cort.acepto_en) puerta = { nombre: cort.nombre, comision_pct: cort.comision_pct, dias: cort.dias }
    } catch {
      puerta = null
    }
  }

  // Notificación obligatoria (28 nov 2026): si la plataforma ya le encontró
  // convocatorias al cliente y no ha respondido alguna, solo ve esa pantalla
  // hasta responder «Quiero postular», «Esperar» o «Descartar» en cada una.
  let porResponder: ConvocatoriaPorResponder[] = []
  // Quien pagó solo los US$97 para ver su proyecto (sigue 'pendiente_pago') no postula:
  // no se le muestra esta pantalla hasta que pague su plan.
  if (!puerta && !esAdmin && !esSocio && proyecto?.id && proyecto.estado_actual !== 'pendiente_pago') {
    try {
      const { data: pendientes } = await supabaseAdmin
        .from('convocatorias_candidatas_proyecto')
        .select('id, nombre, entidad, fecha_cierre, monto, biblioteca_id')
        .eq('id_proyecto', proyecto.id)
        .eq('seleccionada', true)
        .is('eleccion_cliente', null)
        .limit(50)
      porResponder = ((pendientes || []) as {
        id: string
        nombre: string | null
        entidad: string | null
        fecha_cierre: string | null
        monto: string | null
        biblioteca_id: string | null
      }[]).map((c) => ({
        id: String(c.id),
        bibliotecaId: c.biblioteca_id ? String(c.biblioteca_id) : null,
        nombre: c.nombre || 'Convocatoria sin nombre',
        entidad: c.entidad || null,
        fechaCierre: c.fecha_cierre || null,
        monto: c.monto || null,
      }))
    } catch {
      porResponder = []
    }
  }

  return (
    <PanelShell
      proyecto={
        !esSocio && !esAdmin && proyecto
          ? {
              id: String(proyecto.id),
              nombre: String(proyecto.nombre_iniciativa || 'Proyecto sin nombre'),
              estado: String(proyecto.estado_actual || ''),
            }
          : null
      }
      nombreUsuario={nombreUsuario}
      rolUsuario={rolUsuario}
      esClienteMarcaBlanca={esClienteMarcaBlanca}
      tieneCortesia={!esAdmin && !esSocio && proyecto?.plan_pago === 'cortesia'}
      aviso={aviso}
      numeroAlertas={esAdmin ? alertasEquipo : aviso?.accion ? 1 : 0}
    >
      {puerta ? (
        <PuertaCortesia nombre={puerta.nombre} comisionPct={puerta.comision_pct} dias={puerta.dias} />
      ) : porResponder.length > 0 && proyecto?.id ? (
        <PuertaConvocatorias proyectoId={String(proyecto.id)} nombre={nombreUsuario} convocatorias={porResponder} />
      ) : (
        children
      )}
    </PanelShell>
  )
}
