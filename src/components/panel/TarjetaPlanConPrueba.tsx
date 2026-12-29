import { BotonPagoBold } from '@/components/pagos/BotonPagoBold'
import { SubirPruebasAval } from '@/components/estructuracion/SubirPruebasAval'
import { formatoCOP, desglosarPrecio } from '@/lib/mediosDePago'
import { planAvalado } from '@/lib/planesAvalados'

type Proyecto = {
  id: string
  estado_actual?: string | null
  plan_pago?: string | null
  correo_cliente?: string | null
  pasarela_pago?: string | null
  monto_solicitado_usd?: number | string | null
  vista_previa_abono_aplicado?: boolean | null
}

/** Planes que Serving aprueba antes del pago ($2M, $4M y $6M): subir la prueba, esperar y pagar. */
export function TarjetaPlanConPrueba({ proyecto, soloLectura }: { proyecto: Proyecto; soloLectura?: boolean }) {
  const plan = planAvalado(proyecto.plan_pago)
  const estado = proyecto.estado_actual
  if (!plan || !['pendiente_aval', 'pendiente_pago', 'aval_rechazado'].includes(String(estado))) return null
  const caja = 'p-6 md:p-8 rounded-3xl border border-[#B08D57]/40 bg-[#1E5A7A] text-[#F3E7DC] space-y-4 mx-6 md:mx-8 mt-6'

  if (estado === 'aval_rechazado') {
    return (
      <div className={caja}>
        <h3 className="text-2xl font-extrabold">Tu solicitud no fue aprobada para este plan</h3>
        <p className="text-base">{plan.paraQuien} Escríbenos por WhatsApp y vemos qué otro camino te sirve.</p>
      </div>
    )
  }
  if (estado === 'pendiente_aval') {
    return (
      <div className={caja}>
        <h3 className="text-2xl font-extrabold">Estamos revisando tu solicitud</h3>
        <p className="text-base">Todavía no pagas nada. Si la aprobamos, aquí mismo aparece el botón de pago.</p>
        {soloLectura ? (
          <p className="text-base font-bold">Aquí el cliente sube su prueba.</p>
        ) : (
          <SubirPruebasAval
            proyectoId={String(proyecto.id)}
            correo={String(proyecto.correo_cliente || '')}
            passwordTemporal={null}
            titulo={plan.tituloPruebas}
            lista={plan.pruebas}
          />
        )}
      </div>
    )
  }
  const enDolares = proyecto.pasarela_pago === 'Bold USD'
  return (
    <div className={caja}>
      <h3 className="text-2xl font-extrabold">Ya puedes pagar tu plan</h3>
      <p className="text-3xl font-extrabold">
        {enDolares ? `US$${Number(proyecto.monto_solicitado_usd || 0).toLocaleString('es-CO')}` : formatoCOP(desglosarPrecio(plan.montoCop).total)}
      </p>
      <p className="text-base">
        {plan.nombre}. {enDolares ? 'Sin IVA.' : 'IVA incluido.'} Un solo pago.
        {proyecto.vista_previa_abono_aplicado ? ' El botón ya descuenta los US$97 que pagaste.' : ''}
      </p>
      {soloLectura ? (
        <p className="text-base font-bold">Aquí el cliente ve el botón para pagar.</p>
      ) : (
        <div className="max-w-sm">
          <BotonPagoBold endpoint="/api/proyectos/bold/iniciar" campoId="proyectoId" id={String(proyecto.id)} texto="Pagar mi plan" />
        </div>
      )}
    </div>
  )
}
