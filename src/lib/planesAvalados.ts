import { MONTO_EMPRENDEDOR_COP, NOMBRE_PLAN_EMPRENDEDOR, PLAN_EMPRENDEDOR, PRUEBAS_EMPRENDEDOR } from '@/lib/planEmprendedor'
import { MONTO_IMPULSO_COP, NOMBRE_PLAN_IMPULSO, PLAN_IMPULSO, PRUEBAS_IMPULSO } from '@/lib/planImpulso'
import { MONTO_RECONSTRUIR_COP, NOMBRE_PLAN_RECONSTRUIR, PLAN_RECONSTRUIR, PRUEBAS_RECONSTRUIR } from '@/lib/planReconstruir'

/** Planes que piden una prueba y que Serving aprueba ANTES del pago. */
const AVALADOS: Record<string, { nombre: string; montoCop: number; paraQuien: string; tituloPruebas: string; pruebas: string[] }> = {
  [PLAN_IMPULSO]: {
    nombre: NOMBRE_PLAN_IMPULSO,
    montoCop: MONTO_IMPULSO_COP,
    paraQuien: 'Este plan es para emprendedores que están empezando.',
    tituloPruebas: 'Muéstranos que estás empezando',
    pruebas: PRUEBAS_IMPULSO,
  },
  [PLAN_EMPRENDEDOR]: {
    nombre: NOMBRE_PLAN_EMPRENDEDOR,
    montoCop: MONTO_EMPRENDEDOR_COP,
    paraQuien: 'Este plan es para quien no tiene los recursos para estructurar su proyecto.',
    tituloPruebas: 'Sube estos dos documentos',
    pruebas: PRUEBAS_EMPRENDEDOR,
  },
  [PLAN_RECONSTRUIR]: {
    nombre: NOMBRE_PLAN_RECONSTRUIR,
    montoCop: MONTO_RECONSTRUIR_COP,
    paraQuien: 'Este plan es para quien vivió una crisis y la puede demostrar.',
    tituloPruebas: 'Sube tu prueba de la crisis (basta una)',
    pruebas: PRUEBAS_RECONSTRUIR,
  },
}

export const PLANES_AVALADOS = Object.keys(AVALADOS)
export const planAvalado = (slug: string | null | undefined) => (slug && Object.hasOwn(AVALADOS, slug) ? AVALADOS[slug] : null)
