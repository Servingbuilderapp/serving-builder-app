import { supabaseAdmin } from '@/lib/supabase/admin'
import type { ConvocatoriaParaPuntaje } from '@/lib/puntajeRapido'
import { armarVeredictoAntesDePagar, type DatosDiagnostico } from '@/lib/veredictoAntesDePagar'
import type { Cortesia } from '@/lib/cortesias'
import {
  CUPOS_POR_QUINCENA,
  MAXIMO_POR_SECTOR,
  VIABILIDAD_MINIMA_LABORATORIO,
  esLaboratorio,
  quincenaDe,
} from '@/lib/laboratorio'

/**
 * Arma la lista de candidatos del laboratorio y el estado de los cupos.
 * Candidato = diagnóstico gratuito con viabilidad de 60 % o más, con al menos una
 * convocatoria abierta que le encaja (veredicto distinto de «le falta algo»), que
 * no tenga ya una cortesía ni un proyecto pagado. Solo para el equipo.
 */

/** Cuántos diagnósticos recientes se revisan (cada uno se compara con toda la biblioteca). */
const DIAGNOSTICOS_A_REVISAR = 80

export type CandidatoLaboratorio = {
  diagnosticoId: string
  nombre: string
  correo: string
  whatsapp: string | null
  proyecto: string
  viabilidad: number
  sector: string
  convocatoria: string
  estadoVeredicto: string
  fecha: string
  /** true si ya hay 2 participantes activos de este sector. */
  sectorLleno: boolean
}

export type EstadoLaboratorio = {
  quincena: string
  usadosQuincena: number
  cupos: number
  participantes: (Cortesia & { sector: string })[]
  candidatos: CandidatoLaboratorio[]
}

/** El sector va guardado en la nota de la cortesía como «Sector: …». */
export function sectorDeNota(nota: string | null | undefined): string {
  const m = /Sector:\s*([^\n|]+)/i.exec(nota || '')
  return m ? m[1].trim() : 'Sin sector'
}

function sectorDelDiagnostico(resultado: unknown): string {
  const lista = (resultado as { sectoresSugeridos?: { nombre?: string }[] } | null)?.sectoresSugeridos
  return (Array.isArray(lista) && lista[0]?.nombre?.trim()) || 'Sin sector'
}

const COLUMNAS_BIBLIOTECA =
  'id, nombre, entidad, sector, objetivo, linea_tematica, territorio, paises_elegibles, tipo_postulante, monto_maximo, moneda, contrapartida_exigida, contrapartida_detalle, requisitos_habilitantes, fecha_cierre'

export async function estadoDelLaboratorio(ahora: Date = new Date()): Promise<EstadoLaboratorio> {
  const q = quincenaDe(ahora)

  /* ---- participantes y cupos ---- */
  const { data: cortesias } = await supabaseAdmin
    .from('cortesias')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1000)
  const todas = (cortesias || []) as Cortesia[]
  const participantes = todas.filter((c) => esLaboratorio(c.origen)).map((c) => ({ ...c, sector: sectorDeNota(c.nota) }))
  const usadosQuincena = participantes.filter(
    (c) => new Date(c.created_at).getTime() >= q.desde.getTime() && new Date(c.created_at).getTime() < q.hasta.getTime(),
  ).length
  const porSector = new Map<string, number>()
  for (const p of participantes) {
    if (p.estado === 'invitada' || p.estado === 'activa') porSector.set(p.sector, (porSector.get(p.sector) || 0) + 1)
  }

  /* ---- a quién no se le ofrece: ya tiene cortesía o ya pagó un proyecto ---- */
  const excluidos = new Set(todas.map((c) => (c.correo || '').toLowerCase().trim()))
  const { data: pagados } = await supabaseAdmin
    .from('proyectos_clientes_serving')
    .select('correo_cliente')
    .in('estado_actual', ['pagado', 'pago_aprobado', 'en_estructuracion', 'estructurando_ia', 'estructurado', 'en_encaje', 'postulado'])
    .limit(2000)
  for (const p of (pagados || []) as { correo_cliente: string | null }[]) excluidos.add((p.correo_cliente || '').toLowerCase().trim())

  /* ---- diagnósticos con 60 % o más ---- */
  const { data: diagnosticos } = await supabaseAdmin
    .from('diagnosticos')
    .select('id, nombre, email, whatsapp, tipo_proyecto, score_preparacion_convocatorias, resultado_completo, datos_formulario, created_at')
    .gte('score_preparacion_convocatorias', VIABILIDAD_MINIMA_LABORATORIO)
    .not('datos_formulario', 'is', null)
    .order('created_at', { ascending: false })
    .limit(DIAGNOSTICOS_A_REVISAR * 2)

  type FilaDiag = {
    id: string | number
    nombre: string | null
    email: string | null
    whatsapp: string | null
    tipo_proyecto: string | null
    score_preparacion_convocatorias: number | null
    resultado_completo: unknown
    datos_formulario: unknown
    created_at: string
  }
  const vistos = new Set<string>()
  const porRevisar: FilaDiag[] = []
  for (const d of (diagnosticos || []) as FilaDiag[]) {
    const correo = (d.email || '').toLowerCase().trim()
    if (!correo || vistos.has(correo) || excluidos.has(correo)) continue
    vistos.add(correo)
    porRevisar.push(d)
    if (porRevisar.length >= DIAGNOSTICOS_A_REVISAR) break
  }

  /* ---- biblioteca abierta, una sola vez ---- */
  const hoy = ahora.toISOString().slice(0, 10)
  const { data: filasBiblioteca } = porRevisar.length
    ? await supabaseAdmin
        .from('biblioteca_convocatorias')
        .select(COLUMNAS_BIBLIOTECA)
        .or(`fecha_cierre.is.null,fecha_cierre.gte.${hoy}`)
        .limit(2000)
    : { data: [] }
  const biblioteca = ((filasBiblioteca || []) as unknown as ConvocatoriaParaPuntaje[]).filter((c) => c.nombre)

  const candidatos: CandidatoLaboratorio[] = []
  for (const d of porRevisar) {
    if (!d.datos_formulario || typeof d.datos_formulario !== 'object') continue
    const v = armarVeredictoAntesDePagar(d.datos_formulario as DatosDiagnostico, biblioteca)
    const encaja = v.convocatorias.find((c) => c.veredicto.estado !== 'falta')
    if (!encaja) continue
    const sector = sectorDelDiagnostico(d.resultado_completo)
    const datos = d.datos_formulario as Record<string, unknown>
    candidatos.push({
      diagnosticoId: String(d.id),
      nombre: String(d.nombre || datos.nombreRepresentante || 'Sin nombre'),
      correo: String(d.email).toLowerCase().trim(),
      whatsapp: d.whatsapp || null,
      proyecto: String(d.tipo_proyecto || datos.nombreProyecto || 'Proyecto sin nombre'),
      viabilidad: Number(d.score_preparacion_convocatorias) || 0,
      sector,
      convocatoria: encaja.nombre,
      estadoVeredicto: encaja.veredicto.etiqueta,
      fecha: d.created_at,
      sectorLleno: (porSector.get(sector) || 0) >= MAXIMO_POR_SECTOR,
    })
  }
  candidatos.sort((a, b) => b.viabilidad - a.viabilidad)

  return { quincena: q.etiqueta, usadosQuincena, cupos: CUPOS_POR_QUINCENA, participantes, candidatos }
}
