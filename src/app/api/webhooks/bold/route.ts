import { NextResponse } from 'next/server'
import { after } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { verificarFirmaWebhookBold } from '@/lib/bold'
import { arrancarEstructuracion } from '@/lib/arrancarEstructuracion'
import { cabecerasInternas } from '@/lib/candadoMotores'
import { lanzarBusquedaConvocatorias } from '@/lib/lanzarBusquedaConvocatorias'
import { vencimientoTrasPago } from '@/lib/empresarial/membresia'
import { registrarPagoPostGane } from '@/lib/ofertaPostGane'
import { COBRO_AMPLIACION, aplicarAmpliacion } from '@/lib/ampliarPlan'
import { idDeOrden } from '@/lib/ordenBold'
import { yaEstructuradoEnVistaPrevia } from '@/lib/vistaPrevia'

export const dynamic = 'force-dynamic'

/**
 * Webhook de Bold — Bold llama aquí solo cuando un pago cambia de estado.
 *
 * Reconoce pagos de tres productos, buscando la referencia en orden en:
 *   1. academia_compras      (cursos y mentorías de Academia)
 *   2. proyectos_clientes_serving  (anticipo de Estructuración)
 *   3. membresias_clientes   (Explorador / Constructor)
 *
 * 4. abanicos             (Armar mi abanico, el plan de Réplicas)
 *
 * IMPORTANTE: hay que registrar esta URL en el panel de Bold
 * (Integraciones → Webhooks): https://<tu-dominio>/api/webhooks/bold
 */
export async function POST(req: Request) {
  const cuerpoCrudo = await req.text()
  const firma = req.headers.get('x-bold-signature')

  if (!verificarFirmaWebhookBold(cuerpoCrudo, firma)) {
    console.error('Webhook de Bold con firma inválida — se ignora.')
    return NextResponse.json({ error: 'Firma inválida' }, { status: 401 })
  }

  let evento: {
    type?: string
    data?: { payment_id?: string; metadata?: { reference?: string } }
  }
  try {
    evento = JSON.parse(cuerpoCrudo)
  } catch {
    return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 })
  }

  // Solo nos interesa cuando el pago quedó aprobado.
  if (evento.type !== 'SALE_APPROVED') {
    return NextResponse.json({ recibido: true })
  }

  const paymentId = evento.data?.payment_id
  const referencia = evento.data?.metadata?.reference

  if (!referencia) {
    console.error('Webhook de Bold aprobado sin referencia — no se puede saber qué compra activar.', {
      paymentId,
    })
    return NextResponse.json({ recibido: true, sinReferencia: true })
  }

  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Idempotencia: si Bold reenvía el mismo aviso, no se procesa dos veces en
  // ninguna de las tres tablas.
  if (paymentId) {
    const [academiaYa, proyectoYa, membresiaYa, abanicoYa, caminoAYa, formulacionYa, saldoYa] = await Promise.all([
      supabaseAdmin.from('academia_compras').select('id').eq('bold_payment_id', paymentId).maybeSingle(),
      supabaseAdmin.from('proyectos_clientes_serving').select('id').eq('bold_payment_id', paymentId).maybeSingle(),
      supabaseAdmin.from('membresias_clientes').select('id').eq('bold_payment_id', paymentId).maybeSingle(),
      supabaseAdmin.from('abanicos').select('id').eq('bold_payment_id', paymentId).maybeSingle(),
      supabaseAdmin.from('sfpe_membresias').select('id').eq('bold_payment_id', paymentId).maybeSingle(),
      supabaseAdmin.from('sfpe_entrada').select('id').eq('bold_payment_id', paymentId).maybeSingle(),
      supabaseAdmin.from('proyectos_clientes_serving').select('id').eq('saldo_bold_payment_id', paymentId).maybeSingle(),
    ])
    if (academiaYa.data || proyectoYa.data || membresiaYa.data || abanicoYa.data || caminoAYa.data || formulacionYa.data || saldoYa.data) {
      return NextResponse.json({ recibido: true, yaProcesado: true })
    }
    // Pago de US$97 para ver el proyecto antes de pagar (si falta el SQL nuevo, no frena nada).
    const vistaPreviaYa = await supabaseAdmin
      .from('proyectos_clientes_serving')
      .select('id')
      .eq('vista_previa_bold_payment_id', paymentId)
      .maybeSingle()
    if (vistaPreviaYa.data) {
      return NextResponse.json({ recibido: true, yaProcesado: true })
    }
  }

  // 1) Academia
  const { data: compra } = await supabaseAdmin
    .from('academia_compras')
    .select('id, estado')
    .or(`id.eq.${referencia},bold_order_id.eq.${referencia}`)
    .maybeSingle()

  if (compra) {
    if (compra.estado !== 'pagado') {
      await supabaseAdmin
        .from('academia_compras')
        .update({ estado: 'pagado', fecha_pago: new Date().toISOString(), bold_payment_id: paymentId || null })
        .eq('id', compra.id)
    }
    return NextResponse.json({ recibido: true })
  }

  // 1a) Ver mi proyecto estructurado antes de pagar (US$97). Se reconoce por su número de
  // orden propio. El proyecto sigue 'pendiente_pago' (el plan no está pagado), pero la
  // estructuración y la búsqueda de convocatorias arrancan. El cliente no postula.
  // La orden lleva adentro el id del proyecto; las anteriores se buscan por el número guardado.
  const idEnLaOrden = idDeOrden(referencia, 'vistaPrevia')
  const { data: proyectoVistaPrevia } = await supabaseAdmin
    .from('proyectos_clientes_serving')
    .select('id, vista_previa_estado')
    .eq(idEnLaOrden ? 'id' : 'vista_previa_bold_order_id', idEnLaOrden ?? referencia)
    .maybeSingle()

  if (proyectoVistaPrevia) {
    if (proyectoVistaPrevia.vista_previa_estado === 'por_pagar') {
      await supabaseAdmin
        .from('proyectos_clientes_serving')
        .update({
          vista_previa_estado: 'pagada',
          vista_previa_pagada_en: new Date().toISOString(),
          vista_previa_bold_payment_id: paymentId || null,
        })
        .eq('id', proyectoVistaPrevia.id)

      const origen = new URL(req.url).origin
      after(async () => {
        await arrancarEstructuracion(String(proyectoVistaPrevia.id), origen)
      })
    }
    return NextResponse.json({ recibido: true })
  }

  // 1b) Estructuración — SEGUNDA MITAD. Se reconoce por su número de orden propio
  // (saldo_bold_order_id), distinto al del anticipo. Pagarla es lo que deja arrancar
  // la búsqueda de convocatorias. Va antes que el anticipo para que nunca se confunda con él.
  const idSaldo = idDeOrden(referencia, 'segundaMitad')
  const { data: proyectoSaldo } = await supabaseAdmin
    .from('proyectos_clientes_serving')
    .select('id, saldo_pagado_en, listo_para_encaje')
    .eq(idSaldo ? 'id' : 'saldo_bold_order_id', idSaldo ?? referencia)
    .maybeSingle()

  if (proyectoSaldo) {
    if (!proyectoSaldo.saldo_pagado_en) {
      await supabaseAdmin
        .from('proyectos_clientes_serving')
        .update({ saldo_pagado_en: new Date().toISOString(), saldo_bold_payment_id: paymentId || null })
        .eq('id', proyectoSaldo.id)

      // Si el proyecto ya está estructurado, la búsqueda arranca ahora. Si todavía no lo
      // está, arrancará sola cuando termine de estructurarse (el candado ya no la frena).
      if (proyectoSaldo.listo_para_encaje === true) {
        const origen = new URL(req.url).origin
        after(async () => {
          await lanzarBusquedaConvocatorias(supabaseAdmin, String(proyectoSaldo.id), origen)
        })
      }
    }
    return NextResponse.json({ recibido: true })
  }

  // 1c) Más convocatorias: el cliente pagó la diferencia para pasar a 2 o a 4.
  for (const [plan, cobro] of Object.entries(COBRO_AMPLIACION)) {
    const idAmpliar = idDeOrden(referencia, cobro)
    if (!idAmpliar) continue
    const { data: ampliado, error: errorLeer } = await supabaseAdmin
      .from('proyectos_clientes_serving')
      .select('id, plan_pago, firma_digital')
      .eq('id', idAmpliar)
      .maybeSingle()
    // Con un error se contesta 500 para que Bold vuelva a avisar: el pago no se puede perder.
    if (errorLeer || !ampliado) {
      console.error('No se pudo leer el proyecto que pagó más convocatorias:', { referencia, paymentId, errorLeer })
      return NextResponse.json({ error: 'No se pudo registrar' }, { status: 500 })
    }
    const resultado = aplicarAmpliacion(ampliado, plan, paymentId || null, new Date().toISOString())
    if (!resultado) return NextResponse.json({ recibido: true, yaProcesado: true })
    if (resultado.revisar) console.error('Pago de más convocatorias por revisar con el cliente:', { referencia, paymentId })
    const { error: errorAmpliar } = await supabaseAdmin.from('proyectos_clientes_serving').update(resultado.cambios).eq('id', ampliado.id)
    if (errorAmpliar) {
      console.error('No se pudo registrar el pago de más convocatorias:', { referencia, paymentId, errorAmpliar })
      return NextResponse.json({ error: 'No se pudo registrar' }, { status: 500 })
    }
    return NextResponse.json({ recibido: true })
  }

  // 2) Estructuración — el anticipo pone el proyecto en marcha, igual que
  // hace hoy a mano /api/proyectos/marcar-pagado.
  const { data: proyecto } = await supabaseAdmin
    .from('proyectos_clientes_serving')
    .select('id, estado_actual')
    .or(`id.eq.${referencia},bold_order_id.eq.${referencia}`)
    .maybeSingle()

  if (proyecto) {
    if (proyecto.estado_actual !== 'pagado') {
      await supabaseAdmin
        .from('proyectos_clientes_serving')
        .update({ estado_actual: 'pagado', bold_payment_id: paymentId || null })
        .eq('id', proyecto.id)

      // Si ya se estructuró cuando pagó los US$97 para verlo, NO se vuelve a empezar:
      // el proyecto sigue desde donde quedó (las convocatorias ya encontradas le aparecen al cliente).
      const origen = new URL(req.url).origin
      after(async () => {
        if (await yaEstructuradoEnVistaPrevia(supabaseAdmin, String(proyecto.id))) return
        await arrancarEstructuracion(String(proyecto.id), origen)
      })
    }
    return NextResponse.json({ recibido: true })
  }

  // 3) Membresías
  const { data: membresia } = await supabaseAdmin
    .from('membresias_clientes')
    .select('id, estado, ciclo')
    .or(`id.eq.${referencia},bold_order_id.eq.${referencia}`)
    .maybeSingle()

  if (membresia) {
    if (membresia.estado !== 'activa') {
      const ahora = new Date()
      const proximoPago = new Date(ahora)
      if (membresia.ciclo === 'anual') {
        proximoPago.setFullYear(proximoPago.getFullYear() + 1)
      } else {
        proximoPago.setDate(proximoPago.getDate() + 30)
      }
      await supabaseAdmin
        .from('membresias_clientes')
        .update({
          estado: 'activa',
          fecha_inicio: ahora.toISOString(),
          fecha_proximo_pago: proximoPago.toISOString(),
          bold_payment_id: paymentId || null,
        })
        .eq('id', membresia.id)
    }
    return NextResponse.json({ recibido: true })
  }

  // 4) Abanico — apenas el pago queda aprobado, la plataforma arma sola las convocatorias
  // (en segundo plano, por tandas) y al terminar le avisa al cliente para que escoja.
  const { data: abanico } = await supabaseAdmin
    .from('abanicos')
    .select('id, estado')
    .or(`id.eq.${referencia},bold_order_id.eq.${referencia}`)
    .maybeSingle()

  if (abanico) {
    if (abanico.estado === 'pendiente_pago') {
      await supabaseAdmin
        .from('abanicos')
        .update({ estado: 'pagado', pagado_en: new Date().toISOString(), bold_payment_id: paymentId || null })
        .eq('id', abanico.id)

      const origen = new URL(req.url).origin
      after(async () => {
        try {
          await fetch(`${origen}/api/abanico/preparar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...cabecerasInternas() },
            body: JSON.stringify({ abanicoId: abanico.id }),
          })
        } catch (e) {
          console.error('Error arrancando la preparación del abanico:', e)
        }
      })
    }
    return NextResponse.json({ recibido: true })
  }

  // 5) Plan mensual del Camino A (Sencillo / Completo): cada pago aprobado suma 30 días de acceso.
  // La orden nueva dice cuál plan se pagó, aunque después la persona haya mirado el otro.
  const idCompleto = idDeOrden(referencia, 'planCompleto')
  const idPlanA = idCompleto ?? idDeOrden(referencia, 'planSencillo')
  const { data: planCaminoA } = await supabaseAdmin
    .from('sfpe_membresias')
    .select('id, plan_pendiente, acceso_hasta')
    .eq(idPlanA ? 'id' : 'bold_order_id', idPlanA ?? referencia)
    .maybeSingle()

  if (planCaminoA) {
    const planPagado = idPlanA ? (idCompleto ? 'completo' : 'sencillo') : planCaminoA.plan_pendiente
    if (planPagado) {
      await supabaseAdmin
        .from('sfpe_membresias')
        .update({
          plan: planPagado,
          plan_pendiente: null,
          acceso_hasta: vencimientoTrasPago(planCaminoA.acceso_hasta as string).toISOString(),
          bold_payment_id: paymentId || null,
        })
        .eq('id', planCaminoA.id)
    }
    return NextResponse.json({ recibido: true })
  }

  // 6) Pago único de la formulación del proyecto (Camino A, "Que la IA formule mi proyecto").
  // Solo se marca como pagado; el documento lo arma /api/empresarial/proyecto-hecho/formular cuando la persona vuelve.
  const idHecho = idDeOrden(referencia, 'proyectoHecho')
  const formulacion = await supabaseAdmin
    .from('sfpe_entrada')
    .select('id, estado_pago')
    .eq(idHecho ? 'id' : 'bold_order_id', idHecho ?? referencia)
    .maybeSingle()

  if (formulacion.data) {
    if (formulacion.data.estado_pago !== 'pagado') {
      await supabaseAdmin
        .from('sfpe_entrada')
        .update({ estado_pago: 'pagado', pagado_en: new Date().toISOString(), bold_payment_id: paymentId || null })
        .eq('id', formulacion.data.id)
    }
    return NextResponse.json({ recibido: true })
  }

  // 7) Ayuda después de ganar: cada pago mensual tiene su propio número de orden.
  if (await registrarPagoPostGane(supabaseAdmin, referencia, paymentId || null)) {
    return NextResponse.json({ recibido: true })
  }

  console.error('Webhook de Bold aprobado pero no se encontró ninguna compra con esa referencia.', {
    referencia,
    paymentId,
  })
  return NextResponse.json({ recibido: true, compraNoEncontrada: true })
}
