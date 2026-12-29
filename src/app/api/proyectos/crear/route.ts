import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { PLAN_EMPRENDEDOR, MONTO_EMPRENDEDOR_COP, ESTADO_PENDIENTE_AVAL, comisionEmprendedor } from '@/lib/planEmprendedor'
import { PLAN_RECONSTRUIR, MONTO_RECONSTRUIR_COP, COMISION_RECONSTRUIR_PCT } from '@/lib/planReconstruir'
import { PLAN_IMPULSO, MONTO_IMPULSO_COP, COMISION_IMPULSO_PCT, comisionConAliado } from '@/lib/planImpulso'
import { COBRO_EXTERIOR } from '@/lib/mediosDePago'
import { buscarAliado } from '@/lib/aliados'
import { BONO_CITA, OFERTA_CITA, bonoVigente, planServing } from '@/lib/ofertaServing'
import { fechaEnDias } from '@/lib/diagnosticoCita'
import { PRODUCTO_MINIMA } from '@/lib/estructuracionMinima'
import { PLAN_VISTA_PREVIA, PRECIO_VISTA_PREVIA_USD, abonoVigente } from '@/lib/vistaPrevia'

function generarPasswordTemporal() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let pass = ''
  for (let i = 0; i < 10; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return pass
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const {
      nombreCliente,
      correoCliente,
      whatsapp,
      nombreIniciativa,
      planPago,
      montoCop,
      montoUsd,
      pais,
      verticalDiagnostico,
    } = body

    if (!nombreCliente || !correoCliente || !whatsapp || !planPago) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 })
    }

    // Sin la autorización de datos personales (habeas data) no se firma nada.
    if (body.autorizaDatos !== true) {
      return NextResponse.json({ error: 'Debes autorizar el tratamiento de tus datos personales.' }, { status: 400 })
    }

    // Emprendedor, Reconstruir e Impulso: son avalados. Se exige la declaración y el proyecto queda
    // en 'pendiente_aval' hasta que Serving lo apruebe. El monto lo fija el
    // servidor, no lo que mande el navegador.
    const esEmprendedor = planPago === PLAN_EMPRENDEDOR
    const esReconstruir = planPago === PLAN_RECONSTRUIR
    const esImpulso = planPago === PLAN_IMPULSO
    const esVistaPrevia = planPago === PLAN_VISTA_PREVIA
    const esAvalado = esEmprendedor || esReconstruir || esImpulso
    // Planes de la oferta de la cita: el valor lo pone el servidor, no lo que mande el navegador.
    const planOferta = planServing(planPago)
    if (planOferta && pais !== 'colombia' && !COBRO_EXTERIOR.precioUsdFijo[planPago]) {
      return NextResponse.json({ error: 'Escríbenos por WhatsApp para darte el valor de este plan en dólares.' }, { status: 400 })
    }
    // Impulso y Reconstruir tienen comisión de éxito propia y fija, aunque haya
    // código de aliado. Los demás planes usan la del aliado o la escala general.
    const comisionFija = esImpulso ? COMISION_IMPULSO_PCT : esReconstruir ? COMISION_RECONSTRUIR_PCT : null
    if (esAvalado && body.declaracionBajosRecursos !== true) {
      return NextResponse.json({ error: 'Debes aceptar la declaración para solicitar este plan' }, { status: 400 })
    }

    const forwardedFor = req.headers.get('x-forwarded-for')
    const ip = forwardedFor ? forwardedFor.split(',')[0].trim() : 'desconocida'

    // Código de aliado: se vuelve a validar aquí; el porcentaje sale de la tabla,
    // nunca de lo que mande el navegador. Aplica a todos los planes, incluido Emprendedor.
    const aliado = body.codigoAliado ? await buscarAliado(body.codigoAliado) : null
    if (body.codigoAliado && !aliado) {
      return NextResponse.json({ error: 'El código de aliado no es válido. Revísalo o déjalo en blanco.' }, { status: 400 })
    }

    // Comisión de éxito propia del plan: Impulso y Reconstruir fija; Emprendedor 5 %
    // o la del aliado si es más baja; los demás, la del aliado.
    const comisionPlan = comisionFija !== null ? comisionConAliado(comisionFija, aliado?.porcentaje) : esEmprendedor ? comisionEmprendedor(aliado?.porcentaje) : null

    const firmaDigital = {
      nombre: nombreCliente,
      aceptado: true,
      fecha: new Date().toISOString(),
      ip,
      ...(aliado ? { codigo_aliado: aliado.codigo, porcentaje_exito_pactado: comisionPlan ?? aliado.porcentaje } : {}),
      ...(comisionPlan !== null ? { porcentaje_exito_pactado: comisionPlan } : {}),
      autoriza_datos_personales: true,
      ...(planOferta ? { oferta: OFERTA_CITA } : {}),
      // Bono de la cita: solo si escogió pagar el 100 % (desde otro país siempre es así) y es el mismo día.
      ...(planOferta && (pais !== 'colombia' || body.pagoCompleto === true) && bonoVigente(body.cita, fechaEnDias(0)) ? { bono: BONO_CITA } : {}),
      // Compró la estructuración mínima viable: el documento se queda con el cliente.
      ...(esVistaPrevia ? { producto: PRODUCTO_MINIMA } : {}),
      ...(esEmprendedor ? { declaracion_bajos_recursos: true } : {}),
      ...(esReconstruir ? { declaracion_crisis: true } : {}),
      ...(esImpulso ? { declaracion_emprendedor_nuevo: true } : {}),
    }

    // Cliente con permisos de administrador, solo para crear la cuenta de acceso
    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    let passwordTemporal: string | null = null
    let esUsuarioNuevo = false

    // Verificar si ya existe una cuenta con este correo
    const { data: usuariosExistentes } = await supabaseAdmin.auth.admin.listUsers()
    const yaExiste = usuariosExistentes?.users?.some(
      (u) => u.email?.toLowerCase() === correoCliente.toLowerCase()
    )

    if (!yaExiste) {
      passwordTemporal = generarPasswordTemporal()
      const { error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: correoCliente,
        password: passwordTemporal,
        email_confirm: true,
        user_metadata: { first_name: nombreCliente.split(' ')[0] },
      })
      if (authError) {
        console.error('No se pudo crear la cuenta de acceso:', authError)
      } else {
        esUsuarioNuevo = true
      }
    }

    const supabase = await createClient()

    // ¿Ya pagó los US$97 para ver su proyecto estructurado? Entonces el plan que firma ahora
    // se pone sobre ESE proyecto (ya está estructurado: no se empieza de cero) y, si está
    // dentro de los 7 días y el plan tiene abono (PLANES_CON_ABONO), se le descuentan los US$97.
    if (!esVistaPrevia) {
      const { data: previa } = await supabaseAdmin
        .from('proyectos_clientes_serving')
        .select('id, vista_previa_estado, vista_previa_pagada_en, vista_previa_abono_hasta')
        .ilike('correo_cliente', String(correoCliente).trim())
        .eq('plan_pago', PLAN_VISTA_PREVIA)
        .eq('estado_actual', 'pendiente_pago')
        .in('vista_previa_estado', ['pagada', 'lista', 'conservar'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle<{ id: string; vista_previa_estado: string; vista_previa_pagada_en: string | null; vista_previa_abono_hasta: string | null }>()

      if (previa) {
        // Solo el dueño de la cuenta puede contratar sobre su propio proyecto.
        const { data: { user } } = await supabase.auth.getUser()
        if ((user?.email || '').toLowerCase().trim() !== String(correoCliente).toLowerCase().trim()) {
          return NextResponse.json(
            { error: 'Ya tienes un proyecto estructurado con este correo. Inicia sesión con tu cuenta y vuelve a esta página para contratar sobre ese proyecto.' },
            { status: 409 },
          )
        }
        const conAbono = abonoVigente(previa, planPago)
        const { error: errorPrevia } = await supabaseAdmin
          .from('proyectos_clientes_serving')
          .update({
            telefono_whatsapp: whatsapp,
            ...(nombreIniciativa ? { nombre_iniciativa: nombreIniciativa } : {}),
            plan_pago: planPago,
            monto_solicitado_cop: esEmprendedor ? MONTO_EMPRENDEDOR_COP : esReconstruir ? MONTO_RECONSTRUIR_COP : esImpulso ? MONTO_IMPULSO_COP : planOferta?.montoCop ?? (montoCop || null),
            monto_solicitado_usd: COBRO_EXTERIOR.precioUsdFijo[planPago] ?? montoUsd ?? null,
            estado_actual: esAvalado ? ESTADO_PENDIENTE_AVAL : 'pendiente_pago',
            contrato_firmado: true,
            firma_digital: firmaDigital,
            pasarela_pago: pais === 'colombia' ? 'Manual' : 'Bold USD',
            vista_previa_estado: 'contratada',
            vista_previa_abono_aplicado: conAbono,
            ...(aliado ? { codigo_aliado: aliado.codigo, porcentaje_exito_pactado: comisionPlan ?? aliado.porcentaje } : {}),
            ...(comisionPlan !== null ? { porcentaje_exito_pactado: comisionPlan } : {}),
          })
          .eq('id', previa.id)
        if (errorPrevia) throw errorPrevia
        return NextResponse.json({
          success: true,
          proyectoId: previa.id,
          esUsuarioNuevo: false,
          passwordTemporal: null,
          desdeVistaPrevia: true,
          abonoUsd: conAbono ? PRECIO_VISTA_PREVIA_USD : 0,
        })
      }
    }

    const { data, error } = await supabase
      .from('proyectos_clientes_serving')
      .insert({
        nombre_cliente: nombreCliente,
        correo_cliente: correoCliente,
        telefono_whatsapp: whatsapp,
        nombre_iniciativa: nombreIniciativa || nombreCliente,
        vertical_asignada: verticalDiagnostico || 'sin_clasificar',
        plan_pago: planPago,
        monto_solicitado_cop: esEmprendedor
          ? MONTO_EMPRENDEDOR_COP
          : esReconstruir
            ? MONTO_RECONSTRUIR_COP
            : esImpulso
              ? MONTO_IMPULSO_COP
            : esVistaPrevia
              ? null
              : planOferta?.montoCop ?? (montoCop || null),
        // Para las dos modalidades normales el precio en USD lo fija el servidor.
        // Ver el proyecto antes de pagar: US$97, precio único para todos.
        monto_solicitado_usd: esVistaPrevia
          ? PRECIO_VISTA_PREVIA_USD
          : COBRO_EXTERIOR.precioUsdFijo[planPago] ?? montoUsd ?? null,
        estado_actual: esAvalado ? ESTADO_PENDIENTE_AVAL : 'pendiente_pago',
        estado_comercial: 'nuevo',
        contrato_firmado: true,
        firma_digital: firmaDigital,
        pasarela_pago: pais === 'colombia' ? 'Manual' : 'Bold USD',
        ...(esVistaPrevia ? { vista_previa_estado: 'por_pagar' } : {}),
        ...(aliado ? { codigo_aliado: aliado.codigo, porcentaje_exito_pactado: comisionPlan ?? aliado.porcentaje } : {}),
        ...(comisionPlan !== null ? { porcentaje_exito_pactado: comisionPlan } : {}),
      })
      .select('id')
      .single()

    if (error) throw error

    return NextResponse.json({
      success: true,
      proyectoId: data.id,
      esUsuarioNuevo,
      passwordTemporal,
    })
  } catch (error: any) {
    console.error('Error creando proyecto:', error)
    return NextResponse.json({ error: error.message || 'Error al crear el proyecto' }, { status: 500 })
  }
}
