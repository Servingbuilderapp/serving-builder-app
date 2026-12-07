import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { PLAN_EMPRENDEDOR, MONTO_EMPRENDEDOR_COP, ESTADO_PENDIENTE_AVAL } from '@/lib/planEmprendedor'
import { PLAN_RECONSTRUIR, MONTO_RECONSTRUIR_COP, COMISION_RECONSTRUIR_PCT } from '@/lib/planReconstruir'
import { PLAN_IMPULSO, COMISION_IMPULSO_PCT } from '@/lib/planImpulso'
import { COBRO_EXTERIOR } from '@/lib/mediosDePago'
import { buscarAliado } from '@/lib/aliados'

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

    // Plan Emprendedor: es avalado. Se exige la declaración y el proyecto queda
    // en 'pendiente_aval' hasta que Serving lo apruebe. El monto lo fija el
    // servidor, no lo que mande el navegador.
    const esEmprendedor = planPago === PLAN_EMPRENDEDOR
    const esReconstruir = planPago === PLAN_RECONSTRUIR
    const esImpulso = planPago === PLAN_IMPULSO
    const esAvalado = esEmprendedor || esReconstruir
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

    const firmaDigital = {
      nombre: nombreCliente,
      aceptado: true,
      fecha: new Date().toISOString(),
      ip,
      ...(aliado ? { codigo_aliado: aliado.codigo, porcentaje_exito_pactado: comisionFija ?? aliado.porcentaje } : {}),
      ...(comisionFija !== null ? { porcentaje_exito_pactado: comisionFija } : {}),
      autoriza_datos_personales: true,
      ...(esEmprendedor ? { declaracion_bajos_recursos: true } : {}),
      ...(esReconstruir ? { declaracion_crisis: true } : {}),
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
            : montoCop || null,
        // Para las dos modalidades normales el precio en USD lo fija el servidor.
        monto_solicitado_usd: COBRO_EXTERIOR.precioUsdFijo[planPago] ?? montoUsd ?? null,
        estado_actual: esAvalado ? ESTADO_PENDIENTE_AVAL : 'pendiente_pago',
        estado_comercial: 'nuevo',
        contrato_firmado: true,
        firma_digital: firmaDigital,
        pasarela_pago: pais === 'colombia' ? 'Manual' : 'Bold USD',
        ...(aliado ? { codigo_aliado: aliado.codigo, porcentaje_exito_pactado: comisionFija ?? aliado.porcentaje } : {}),
        ...(comisionFija !== null ? { porcentaje_exito_pactado: comisionFija } : {}),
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
