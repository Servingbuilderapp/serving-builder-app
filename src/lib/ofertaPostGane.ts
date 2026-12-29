/**
 * AYUDA DESPUÉS DE GANAR — la parte automática (solo servidor).
 *
 * Recorrido, sin trabajo manual:
 *  1. El equipo registra que una postulación quedó «Adjudicada» con su monto en pesos.
 *     Ahí mismo (y cada día, por si acaso) se crea la oferta: el monto se pasa a dólares
 *     con la TRM de ese día y eso fija la fila de la tabla. Le llega un correo al cliente.
 *  2. El cliente la acepta en /ayuda-despues-de-ganar dentro de 30 días y paga el mes 1 con Bold.
 *  3. Bold avisa el pago (webhook) → el acompañamiento queda activo y se fija la próxima fecha.
 *  4. Cada día (cron /api/postgane/revisar): manda el enlace del mes siguiente 5 días antes,
 *     detiene el servicio si una fecha pasa sin pago, vence ofertas y lo termina a los 12 meses.
 *
 * Tablas: acompanamientos_postgane y pagos_postgane (supabase_migration_acompanamiento_postgane.sql).
 */
import { idDeOrden } from '@/lib/ordenBold'
import type { SupabaseClient } from '@supabase/supabase-js'
import { buildEmailTemplate, sendEmail } from '@/lib/email'
import { SITIO_PUBLICO } from '@/lib/sitio'
import { obtenerTasa, precioColombia } from '@/lib/tasaCambio'
import {
  ACOMPANAMIENTO_POSTGANE,
  AVISO_PAGO_DIAS_ANTES,
  CORREO_EQUIPO_POSTGANE,
  PLAZO_ACEPTAR_DIAS,
  formatoUsd,
  mensualidadPostGane,
  type EstadoPostGane,
} from '@/lib/acompanamientoPostGane'

const DIA_MS = 86400000
export const URL_AYUDA_POSTGANE = `${SITIO_PUBLICO}/ayuda-despues-de-ganar`

export type AcompanamientoPostGane = {
  id: string
  proyecto_id: string
  postulacion_id: string
  convocatoria_nombre: string | null
  correo: string | null
  nombre: string | null
  exterior: boolean
  monto_ganado_cop: number
  tasa_registro: number
  usd_ganados: number
  mensual_usd: number | null
  estado: EstadoPostGane
  ofrecida_en: string
  vence_oferta_en: string
  aceptada_en: string | null
  inicia_en: string | null
  proximo_pago_en: string | null
  meses_pagados: number
}

export type PagoPostGane = {
  id: string
  acompanamiento_id: string
  mes: number
  vence_en: string
  moneda: string | null
  monto: number | null
  estado: 'pendiente' | 'pagado'
  aviso_enviado_en: string | null
  pagado_en: string | null
}

const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const pesos = (v: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v)
const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' })

/** Lo que se cobra hoy por un mes: en pesos con TRM del día + IVA (Colombia) o en dólares (exterior). */
export async function cobroDeUnMes(a: Pick<AcompanamientoPostGane, 'mensual_usd' | 'exterior'>): Promise<{
  moneda: 'COP' | 'USD'
  monto: number
  tasa: number | null
  detalle: string
}> {
  const usd = Number(a.mensual_usd || 0)
  if (a.exterior) return { moneda: 'USD', monto: usd, tasa: null, detalle: `${formatoUsd(usd)} (sin IVA)` }
  const { tasa } = await obtenerTasa()
  const p = precioColombia(usd, tasa)
  return {
    moneda: 'COP',
    monto: p.total,
    tasa,
    detalle: `${pesos(p.base)} + IVA ${pesos(p.iva)} = ${pesos(p.total)} (TRM ${tasa.toLocaleString('es-CO')})`,
  }
}

async function correo(to: string | null, asunto: string, titulo: string, nombre: string | null, lineas: string[], cta?: string) {
  if (!to) return
  const primer = (nombre || '').trim().split(/\s+/)[0]
  try {
    await sendEmail({
      to: to.trim(),
      subject: `${asunto} · Arquitectura Digital`,
      html: buildEmailTemplate({
        title: titulo,
        greeting: primer ? `Hola, ${escapar(primer)}:` : 'Hola:',
        bodyLines: lineas,
        ...(cta ? { ctaText: cta, ctaUrl: URL_AYUDA_POSTGANE } : {}),
      }),
    })
  } catch (e) {
    console.error('[postgane] No se pudo enviar el correo', asunto, e)
  }
}

async function avisarEquipo(asunto: string, lineas: string[]) {
  await correo(CORREO_EQUIPO_POSTGANE, `Equipo: ${asunto}`, asunto, 'equipo', lineas)
}

/**
 * Crea la oferta para cada postulación adjudicada con monto que todavía no la tenga.
 * Se puede llamar muchas veces: nunca crea dos ofertas para la misma postulación.
 */
export async function crearOfertasPostGane(db: SupabaseClient, ahora = new Date()): Promise<number> {
  const { data: ganadas, error } = await db
    .from('postulaciones')
    .select('id, proyecto_id, convocatoria_nombre, monto_adjudicado_cop')
    .eq('estado', 'Adjudicada')
    .gt('monto_adjudicado_cop', 0)
    .limit(500)
  if (error || !ganadas?.length) return 0

  const ids = ganadas.map((g) => g.id)
  const { data: ya } = await db.from('acompanamientos_postgane').select('postulacion_id').in('postulacion_id', ids)
  const tienen = new Set((ya || []).map((r) => String(r.postulacion_id)))
  const nuevas = ganadas.filter((g) => !tienen.has(String(g.id)))
  if (!nuevas.length) return 0

  const { tasa } = await obtenerTasa()
  let creadas = 0
  for (const g of nuevas) {
    const { data: p } = await db
      .from('proyectos_clientes_serving')
      .select('id, nombre_cliente, correo_cliente, pasarela_pago')
      .eq('id', g.proyecto_id)
      .maybeSingle()
    if (!p) continue
    const montoCop = Number(g.monto_adjudicado_cop)
    const usd = Math.round(montoCop / tasa)
    const mensual = mensualidadPostGane(usd)
    const fila = {
      proyecto_id: g.proyecto_id,
      postulacion_id: g.id,
      convocatoria_nombre: g.convocatoria_nombre,
      correo: p.correo_cliente,
      nombre: p.nombre_cliente,
      exterior: p.pasarela_pago === 'Bold USD',
      monto_ganado_cop: montoCop,
      tasa_registro: tasa,
      usd_ganados: usd,
      mensual_usd: mensual,
      estado: mensual ? 'ofrecida' : 'no_aplica',
      ofrecida_en: ahora.toISOString(),
      vence_oferta_en: new Date(ahora.getTime() + PLAZO_ACEPTAR_DIAS * DIA_MS).toISOString(),
    }
    const { error: e } = await db.from('acompanamientos_postgane').insert(fila)
    if (e) {
      // Si otra llamada la creó al mismo tiempo, la restricción UNIQUE la frena: no pasa nada.
      if (!String(e.message).includes('duplicate')) console.error('[postgane] No se pudo crear la oferta', g.id, e)
      continue
    }
    creadas++
    if (!mensual) continue

    const { mesesDuracion } = ACOMPANAMIENTO_POSTGANE
    await correo(
      p.correo_cliente,
      'Ganaste: te acompañamos en la ejecución',
      '¡Felicitaciones por ganar!',
      p.nombre_cliente,
      [
        `Tu proyecto ganó en «${escapar(String(g.convocatoria_nombre || 'la convocatoria'))}» por ${pesos(montoCop)} (unos ${formatoUsd(usd)}).`,
        `Te ofrecemos acompañarte durante la ejecución, ${mesesDuracion} meses, por <strong>${formatoUsd(mensual)} al mes</strong>. Es un servicio aparte de la comisión de éxito.`,
        `Tienes ${PLAZO_ACEPTAR_DIAS} días para aceptarlo desde tu panel, hasta el ${fechaCorta(fila.vence_oferta_en)}.`,
      ],
      'Ver la oferta',
    )
    await avisarEquipo('oferta de ayuda después de ganar enviada', [
      `Proyecto ganador de ${escapar(String(p.nombre_cliente || p.correo_cliente || ''))}: ${pesos(montoCop)} (${formatoUsd(usd)}).`,
      `Se le ofreció el acompañamiento por ${formatoUsd(mensual)} al mes. Tiene ${PLAZO_ACEPTAR_DIAS} días para aceptar.`,
    ])
  }
  return creadas
}

/** Crea (si no existe) el cobro del mes indicado. Devuelve el pago. */
export async function asegurarPagoDelMes(
  db: SupabaseClient,
  a: AcompanamientoPostGane,
  mes: number,
  venceEn: string,
): Promise<PagoPostGane | null> {
  const { data: ya } = await db.from('pagos_postgane').select('*').eq('acompanamiento_id', a.id).eq('mes', mes).maybeSingle()
  if (ya) return ya as PagoPostGane
  const { data, error } = await db
    .from('pagos_postgane')
    .insert({ acompanamiento_id: a.id, mes, vence_en: venceEn, estado: 'pendiente' })
    .select('*')
    .single()
  if (error) {
    const { data: otra } = await db.from('pagos_postgane').select('*').eq('acompanamiento_id', a.id).eq('mes', mes).maybeSingle()
    return (otra as PagoPostGane) || null
  }
  return data as PagoPostGane
}

/** El pago que el cliente debe hacer ahora (el del mes siguiente al último pagado), si toca. */
export async function pagoPendiente(db: SupabaseClient, a: AcompanamientoPostGane): Promise<PagoPostGane | null> {
  if (!['aceptada', 'activa'].includes(a.estado)) return null
  if (a.meses_pagados >= ACOMPANAMIENTO_POSTGANE.mesesDuracion) return null
  const { data } = await db
    .from('pagos_postgane')
    .select('*')
    .eq('acompanamiento_id', a.id)
    .eq('mes', a.meses_pagados + 1)
    .eq('estado', 'pendiente')
    .maybeSingle()
  return (data as PagoPostGane) || null
}

/**
 * Lo llama el webhook de Bold con la referencia de la orden. Devuelve true si la
 * orden era de este servicio (aunque ya estuviera registrada).
 */
export async function registrarPagoPostGane(
  db: SupabaseClient,
  referencia: string,
  paymentId: string | null,
  ahora = new Date(),
): Promise<boolean> {
  const idEnLaOrden = idDeOrden(referencia, 'postGane')
  const { data: pago } = await db
    .from('pagos_postgane')
    .select('*')
    .eq(idEnLaOrden ? 'id' : 'bold_order_id', idEnLaOrden ?? referencia)
    .maybeSingle()
  if (!pago) return false
  if (pago.estado === 'pagado') return true

  const { data: actualizado } = await db
    .from('pagos_postgane')
    .update({ estado: 'pagado', pagado_en: ahora.toISOString(), bold_payment_id: paymentId })
    .eq('id', pago.id)
    .eq('estado', 'pendiente')
    .select('id')
  if (!actualizado?.length) return true // otro aviso de Bold ya lo registró

  const { data: a } = await db.from('acompanamientos_postgane').select('*').eq('id', pago.acompanamiento_id).single()
  if (!a) return true
  const ac = a as AcompanamientoPostGane
  const primero = !ac.inicia_en
  const base = primero ? ahora : new Date(ac.proximo_pago_en || ahora)
  const proximo = new Date(base.getTime() + 30 * DIA_MS)
  const meses = ac.meses_pagados + 1
  await db
    .from('acompanamientos_postgane')
    .update({
      estado: 'activa',
      meses_pagados: meses,
      inicia_en: ac.inicia_en || ahora.toISOString(),
      proximo_pago_en: proximo.toISOString(),
      actualizado_en: ahora.toISOString(),
    })
    .eq('id', ac.id)

  const total = ACOMPANAMIENTO_POSTGANE.mesesDuracion
  await correo(
    ac.correo,
    `Recibimos tu pago del mes ${meses}`,
    'Pago recibido',
    ac.nombre,
    [
      `Recibimos el pago del mes ${meses} de ${total} de tu acompañamiento después de ganar.`,
      meses < total
        ? `El próximo pago es el ${fechaCorta(proximo.toISOString())}. ${AVISO_PAGO_DIAS_ANTES} días antes te mandamos el enlace.`
        : 'Con este pago quedan cubiertos los 12 meses.',
    ],
    'Ver mi acompañamiento',
  )
  await avisarEquipo(primero ? 'nuevo acompañamiento después de ganar' : 'pago del acompañamiento recibido', [
    `${escapar(String(ac.nombre || ac.correo || ''))} pagó el mes ${meses} de ${total} (${formatoUsd(Number(ac.mensual_usd))} al mes).`,
    primero ? 'El acompañamiento queda ACTIVO desde hoy. Hay que empezar a acompañar la ejecución.' : '',
  ].filter(Boolean))
  return true
}

/** La revisión diaria (cron). Devuelve un resumen de lo que hizo. */
export async function revisarAcompanamientosPostGane(db: SupabaseClient, ahora = new Date()) {
  const resumen = { ofertasNuevas: 0, vencidas: 0, avisosDePago: 0, detenidas: 0, terminadas: 0 }
  resumen.ofertasNuevas = await crearOfertasPostGane(db, ahora)

  const { data } = await db
    .from('acompanamientos_postgane')
    .select('*')
    .in('estado', ['ofrecida', 'aceptada', 'activa'])
    .limit(1000)
  const total = ACOMPANAMIENTO_POSTGANE.mesesDuracion

  for (const a of (data || []) as AcompanamientoPostGane[]) {
    const t = ahora.getTime()
    // Oferta sin aceptar, o aceptada sin el primer pago, después de los 30 días.
    if ((a.estado === 'ofrecida' || a.estado === 'aceptada') && new Date(a.vence_oferta_en).getTime() < t) {
      await db.from('acompanamientos_postgane').update({ estado: 'vencida', actualizado_en: ahora.toISOString() }).eq('id', a.id)
      resumen.vencidas++
      continue
    }
    if (a.estado !== 'activa' || !a.proximo_pago_en) continue
    const fecha = new Date(a.proximo_pago_en).getTime()

    if (a.meses_pagados >= total) {
      if (fecha <= t) {
        await db.from('acompanamientos_postgane').update({ estado: 'terminada', actualizado_en: ahora.toISOString() }).eq('id', a.id)
        resumen.terminadas++
      }
      continue
    }
    // La fecha pasó sin pago: se detiene.
    if (fecha < t) {
      await db.from('acompanamientos_postgane').update({ estado: 'detenida', actualizado_en: ahora.toISOString() }).eq('id', a.id)
      resumen.detenidas++
      await correo(a.correo, 'Tu acompañamiento quedó detenido', 'Acompañamiento detenido', a.nombre, [
        `No recibimos el pago del mes ${a.meses_pagados + 1}, que vencía el ${fechaCorta(a.proximo_pago_en)}.`,
        'Por eso el acompañamiento después de ganar quedó detenido. Si quieres retomarlo, escríbenos.',
      ])
      await avisarEquipo('acompañamiento detenido por falta de pago', [
        `${escapar(String(a.nombre || a.correo || ''))} no pagó el mes ${a.meses_pagados + 1}. Quedó detenido.`,
      ])
      continue
    }
    // Faltan 5 días o menos: se prepara el cobro y se manda el enlace una sola vez.
    if (fecha - t <= AVISO_PAGO_DIAS_ANTES * DIA_MS) {
      const pago = await asegurarPagoDelMes(db, a, a.meses_pagados + 1, a.proximo_pago_en)
      if (pago && pago.estado === 'pendiente' && !pago.aviso_enviado_en) {
        const cobro = await cobroDeUnMes(a)
        await correo(a.correo, `Tu pago del mes ${pago.mes} está listo`, 'Pago del mes', a.nombre, [
          `Ya puedes pagar el mes ${pago.mes} de ${total} de tu acompañamiento después de ganar.`,
          `Valor de hoy: ${cobro.detalle}.`,
          `Págalo antes del ${fechaCorta(a.proximo_pago_en)}. Si la fecha pasa sin pago, el acompañamiento se detiene.`,
        ], 'Pagar el mes')
        await db.from('pagos_postgane').update({ aviso_enviado_en: ahora.toISOString() }).eq('id', pago.id)
        resumen.avisosDePago++
      }
    }
  }
  return resumen
}
