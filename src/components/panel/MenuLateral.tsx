'use client'

import React, { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BarChart3,
  Home,
  ListChecks,
  FolderKanban,
  Inbox,
  Settings,
  Lightbulb,
  Radar,
  ClipboardList,
  FolderOpen,
  Satellite,
  Target,
  Wallet,
  Crown,
  CheckSquare,
  GraduationCap,
  Building2,
  X,
  LifeBuoy,
  Cpu,
  SlidersHorizontal,
  CalendarDays,
  Search,
  Handshake,
  Gift,
  Fan,
  Eye,
  FileText,
  FlaskConical,
  HeartHandshake,
} from 'lucide-react'
import { Ayuda } from '@/components/ui/Ayuda'

type Item = {
  nombre: string
  href?: string
  icono: React.ElementType
}

type Seccion = {
  titulo?: string
  /** Si es true, la sección se muestra cerrada (se abre sola si la pantalla actual está dentro). */
  plegable?: boolean
  items: Item[]
}

/**
 * Menú del panel.
 *
 * REGLA DE FONDO: la estructuración la hace SERVING, no el cliente. Por eso el
 * cliente no ve en su menú el árbol de problemas, la cadena de valor, el
 * presupuesto ni las validaciones: ese es trabajo interno del equipo y, si lo
 * ve, entiende que le toca a él hacerlo.
 *
 * Tampoco se le muestran entradas en gris de pantallas que aún no existen: un
 * menú lleno de renglones apagados se lee como un producto a medio hacer. Aquí
 * solo va lo que se puede abrir.
 *
 * Un item SIN `href` se muestra en gris y no navega; se deja el soporte por si
 * hace falta anunciar algo que está por salir.
 */
const SECCIONES_CLIENTE: Seccion[] = [
  {
    items: [
      { nombre: 'Inicio', href: '/dashboard', icono: Home },
      { nombre: 'Mi proyecto', href: '/mi-proyecto', icono: ListChecks },
      { nombre: 'Convocatorias para ti', href: '/mis-convocatorias', icono: Target },
      { nombre: 'Lo que me piden', href: '/pendientes', icono: Inbox },
      { nombre: 'Mi informe de la semana', href: '/mi-informe-semanal', icono: FileText },
      { nombre: 'Mis documentos', href: '/mis-documentos', icono: FolderOpen },
    ],
  },
  {
    // Grupo cerrado: lo que el cliente pagó o usa de vez en cuando. No estorba al "qué hago ahora".
    titulo: 'Más',
    plegable: true,
    items: [
      { nombre: 'Mi abanico', href: '/mi-abanico', icono: Fan },
      { nombre: 'App de Ideas', href: '/ideas', icono: Lightbulb },
      { nombre: 'Academia', href: '/academia', icono: GraduationCap },
      { nombre: 'Mi membresía', href: '/mi-membresia', icono: Crown },
      { nombre: 'Mi informe del mes', href: '/mi-informe', icono: FileText },
      { nombre: 'Calificación final', href: '/calificacion', icono: CheckSquare },
      { nombre: 'A tu medida', href: '/a-tu-medida', icono: Search },
      { nombre: 'Ventajas del mes', href: '/convocatorias-del-mes', icono: Radar },
      { nombre: 'Calendario', href: '/calendario', icono: CalendarDays },
      { nombre: 'Buscador de fondos', href: '/buscar-fondos', icono: Search },
      { nombre: 'Mis proyectos', href: '/mis-proyectos', icono: ClipboardList },
    ],
  },
]


/** Clave de ayuda (src/lib/ayudas.ts) de cada entrada del menú, según su dirección. */
const AYUDA_POR_RUTA: Record<string, string> = {
  '/dashboard': 'panel.resumen',
  '/mi-proyecto': 'panel.avance',
  '/calificacion': 'panel.calificacion',
  '/pendientes': 'panel.pendientes',
  '/mis-documentos': 'panel.documentos',
  '/mis-convocatorias': 'panel.mis_convocatorias',
  '/mis-replicas': 'panel.mis_replicas',
  '/mi-abanico': 'panel.mi_abanico',
  '/a-tu-medida': 'panel.a_tu_medida',
  '/ideas': 'panel.ideas',
  '/academia': 'panel.academia',
  '/mi-membresia': 'panel.mi_membresia',
  '/convocatorias-del-mes': 'panel.convocatorias_mes',
  '/calendario': 'panel.calendario',
  '/buscar-fondos': 'panel.buscar_fondos',
  '/mis-proyectos': 'panel.mis_proyectos',
  '/sesiones': 'panel.sesiones',
  '/comunidad': 'panel.comunidad',
  '/acompanamiento': 'panel.acompanamiento',
  '/admin/proyectos': 'equipo.proyectos',
  '/admin/diagnosticos': 'equipo.diagnosticos',
  '/admin/convocatorias': 'equipo.convocatorias',
  '/admin/centinela': 'equipo.centinela',
  '/admin/membresias': 'equipo.membresias',
  '/admin/servicios-membresia': 'equipo.servicios_membresia',
  '/admin/cortesias': 'equipo.cortesias',
  '/cortesia': 'panel.mi_cortesia',
  '/admin/soporte': 'equipo.soporte',
  '/admin/motores': 'equipo.motores',
  '/admin/configuracion': 'equipo.configuracion',
  '/admin/academia': 'equipo.academia',
  '/admin/marca-blanca': 'equipo.marca_blanca',
  '/admin': 'equipo.administracion',
}

const CLAVE_VISTA_CLIENTE = 'menu-ver-como-cliente'

function suscribirVistaCliente(avisar: () => void) {
  window.addEventListener('storage', avisar)
  window.addEventListener(CLAVE_VISTA_CLIENTE, avisar)
  return () => {
    window.removeEventListener('storage', avisar)
    window.removeEventListener(CLAVE_VISTA_CLIENTE, avisar)
  }
}

function leerVistaCliente(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_VISTA_CLIENTE) === '1'
  } catch {
    return false
  }
}

/** Lo que solo ve el equipo de Serving. */
const SECCIONES_EQUIPO: Seccion[] = [
  {
    titulo: 'Equipo Serving',
    items: [
      { nombre: 'Proyectos de clientes', href: '/admin/proyectos', icono: FolderKanban },
      { nombre: 'Productividad', href: '/admin/productividad', icono: BarChart3 },
      { nombre: 'Ejemplo para presentar', href: '/admin/ejemplo', icono: Eye },
      { nombre: 'Diagnósticos', href: '/admin/diagnosticos', icono: ClipboardList },
      { nombre: 'Convocatorias', href: '/admin/convocatorias', icono: Radar },
      { nombre: 'Centinela Digital', href: '/admin/centinela', icono: Satellite },
      { nombre: 'Miembros y membresías', href: '/admin/membresias', icono: Wallet },
      { nombre: 'Servicios de membresía', href: '/admin/servicios-membresia', icono: Handshake },
      { nombre: 'Cortesías', href: '/admin/cortesias', icono: Gift },
      { nombre: 'Laboratorio', href: '/admin/laboratorio', icono: FlaskConical },
      { nombre: 'Ayuda después de ganar', href: '/admin/ayuda-despues-de-ganar', icono: HeartHandshake },
      { nombre: 'Soporte', href: '/admin/soporte', icono: LifeBuoy },
      { nombre: 'Motores de IA', href: '/admin/motores', icono: Cpu },
      { nombre: 'Configuración y control', href: '/admin/configuracion', icono: SlidersHorizontal },
      { nombre: 'Academia', href: '/admin/academia', icono: GraduationCap },
      { nombre: 'Marca blanca', href: '/admin/marca-blanca', icono: Building2 },
      { nombre: 'Administración', href: '/admin', icono: Settings },
    ],
  },
]

/**
 * Nombres que quedan afuera del menú de un cliente que entró por el enlace
 * de un socio de marca blanca (acuerdo del 13 sep 2026): App de Ideas y
 * Academia son cosas de la marca propia de Serving, no del servicio que
 * contrató el socio. Réplicas tampoco entra en marca blanca.
 */
const NOMBRES_OCULTOS_MARCA_BLANCA = new Set(['App de Ideas', 'Academia', 'Mi abanico'])

/**
 * Lo que ve un socio de marca blanca. A propósito es UNA sola entrada:
 * el socio no debe ver ni el menú del cliente (árbol, cadena de valor,
 * etc. — eso es trabajo interno de Serving) ni el panel completo del
 * equipo. Solo su propio resumen de proyectos.
 */
const SECCIONES_SOCIO: Seccion[] = [
  {
    items: [{ nombre: 'Mis proyectos', href: '/socio', icono: FolderKanban }],
  },
]

export function MenuLateral({
  abiertoEnMovil,
  onCerrar,
  esEquipo = false,
  esSocio = false,
  esClienteMarcaBlanca = false,
  tieneCortesia = false,
}: {
  abiertoEnMovil: boolean
  onCerrar: () => void
  /** true solo para el equipo de Serving: le agrega sus secciones internas. */
  esEquipo?: boolean
  /** true solo para un socio de marca blanca: reemplaza TODO el menú por el suyo. */
  esSocio?: boolean
  /** true solo para un cliente final que entró por el enlace de un socio de marca blanca. */
  esClienteMarcaBlanca?: boolean
  /** true cuando el cliente tiene una invitación de cortesía (proyecto sin costo de estructuración). */
  tieneCortesia?: boolean
}) {
  const ruta = usePathname()

  // El equipo puede mirar el menú como lo ve un cliente (solo para mirar: no entra a la
  // cuenta de nadie). Se recuerda en el navegador para que no se pierda al cambiar de pantalla.
  const verComoCliente = useSyncExternalStore(suscribirVistaCliente, leerVistaCliente, () => false)
  const alternarVistaCliente = () => {
    try {
      window.localStorage.setItem(CLAVE_VISTA_CLIENTE, leerVistaCliente() ? '0' : '1')
    } catch {
      /* si el navegador no deja guardar, simplemente no se recuerda */
    }
    window.dispatchEvent(new Event(CLAVE_VISTA_CLIENTE))
  }
  const puedeVerComoCliente = Boolean(esEquipo) && !esSocio

  const seccionesBase = esSocio
    ? SECCIONES_SOCIO
    : esEquipo && !verComoCliente
      ? SECCIONES_EQUIPO
      : SECCIONES_CLIENTE

  let secciones = esClienteMarcaBlanca
    ? seccionesBase.map((seccion) => ({
        ...seccion,
        items: seccion.items.filter((item) => !NOMBRES_OCULTOS_MARCA_BLANCA.has(item.nombre)),
      }))
    : seccionesBase

  if (tieneCortesia && !esSocio) {
    secciones = secciones.map((seccion, i) =>
      i === 0 ? { ...seccion, items: [{ nombre: 'Mi cortesía', href: '/cortesia', icono: Gift }, ...seccion.items] } : seccion,
    )
  }

  const contenido = (
    <div className="flex h-full flex-col bg-color-base-200 text-color-base-content border-r border-color-base-300/40 shadow-[2px_0_12px_-8px_rgba(0,0,0,0.5)]">
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {puedeVerComoCliente ? (
          <div>
            <button
              type="button"
              onClick={alternarVistaCliente}
              className="flex w-full items-center gap-2.5 rounded-lg border border-color-primary/40 px-3 py-2 text-left text-[13px] font-semibold text-color-primary hover:bg-color-primary/10 transition-colors"
            >
              <Eye className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {verComoCliente ? 'Volver a mi menú de equipo' : 'Ver el menú como cliente'}
              </span>
            </button>
            {verComoCliente ? (
              <p className="mt-1.5 px-1 text-[11px] leading-snug text-color-base-content/55">
                Estás mirando el menú de un cliente, solo para mirar. Algunas pantallas salen vacías porque tu cuenta
                no tiene proyecto propio. Para ver datos reales, usa la ficha del proyecto de un cliente.
              </p>
            ) : null}
          </div>
        ) : null}

        {secciones.map((seccion, i) => (
          <details
            key={seccion.titulo || `seccion-${i}`}
            open={!seccion.plegable || seccion.items.some((it) => it.href === ruta)}
            className="group"
          >
            {seccion.titulo ? (
              <summary
                className={`px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-color-base-content/45 ${
                  seccion.plegable ? 'cursor-pointer select-none hover:text-color-base-content/70' : 'pointer-events-none list-none'
                }`}
              >
                {seccion.titulo}
                {seccion.plegable ? <span className="ml-1.5 normal-case tracking-normal">(ver más)</span> : null}
              </summary>
            ) : (
              <summary className="hidden" />
            )}

            <ul className="space-y-0.5">
              {seccion.items.map((item) => {
                const Icono = item.icono
                const activo = item.href ? ruta === item.href : false
                const disponible = Boolean(item.href)

                const clases = [
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors',
                  activo
                    ? 'bg-color-primary/15 font-semibold text-color-primary shadow-[inset_3px_0_0_0_#B08D57,0_1px_2px_rgba(0,0,0,0.3)]'
                    : disponible
                      ? 'text-color-base-content/70 hover:bg-color-primary/10 hover:text-color-base-content'
                      : 'text-color-base-content/35 cursor-default',
                ].join(' ')

                const interior = (
                  <>
                    <Icono className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.nombre}</span>
                    {!disponible ? (
                      <span
                        className="ml-auto h-1.5 w-1.5 rounded-full bg-color-base-content/25 shrink-0"
                        title="En construcción"
                      />
                    ) : null}
                  </>
                )

                return (
                  <li key={item.nombre}>
                    {disponible ? (
                      <Ayuda clave={AYUDA_POR_RUTA[item.href as string] || ''} modo="envolver">
                        <Link href={item.href as string} onClick={onCerrar} className={clases}>
                          {interior}
                        </Link>
                      </Ayuda>
                    ) : (
                      <div className={clases} title="En construcción">
                        {interior}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </details>
        ))}
      </nav>

      <div className="border-t border-color-base-300/40 p-3">
        <div className="px-3 py-2 text-[12px] leading-relaxed text-color-base-content/70">
          ¿Necesitas ayuda?
          <br />
          <a
            href="https://wa.me/573123335966"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-color-primary underline hover:brightness-110"
          >
            Escríbenos por WhatsApp
          </a>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* escritorio */}
      <aside className="hidden lg:block w-[248px] shrink-0 h-full">{contenido}</aside>

      {/* móvil */}
      {abiertoEnMovil ? (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-[268px] h-full shadow-2xl relative">
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar menú"
              className="absolute right-2 top-2 z-10 h-8 w-8 rounded-lg border border-color-base-300/40 bg-color-base-200 text-color-base-content flex items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
            {contenido}
          </div>
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={onCerrar}
            className="flex-1 bg-black/50 backdrop-blur-sm"
          />
        </div>
      ) : null}
    </>
  )
}
