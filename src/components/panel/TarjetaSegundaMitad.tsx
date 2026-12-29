import { BotonPagoBold } from '@/components/pagos/BotonPagoBold'
import { formatoCOP } from '@/lib/mediosDePago'
import { firmoOfertaCita } from '@/lib/ofertaServing'

type ProyectoConSaldo = {
  id: string
  estado_actual?: string | null
  pago_en_dos_partes?: boolean | null
  saldo_cop?: number | string | null
  saldo_pagado_en?: string | null
  listo_para_encaje?: boolean | null
  firma_digital?: unknown
}

const WHATSAPP = 'https://wa.me/573123335966?text=' + encodeURIComponent('Hola, hice el pago de la segunda mitad y quiero saber si ya quedó confirmado.')

/** Quien pagó el 50 % ve el resto desde el inicio (oferta de la cita) o cuando su proyecto queda estructurado (planes anteriores). */
export function debeSegundaMitad(p: ProyectoConSaldo): boolean {
  return (
    p.pago_en_dos_partes === true &&
    !p.saldo_pagado_en &&
    Number(p.saldo_cop) > 0 &&
    !['pendiente_pago', 'pendiente_aval', 'aval_rechazado'].includes(String(p.estado_actual)) &&
    (firmoOfertaCita(p.firma_digital) || p.listo_para_encaje === true)
  )
}

export function TarjetaSegundaMitad({ proyecto, pagoEnCamino, soloLectura }: { proyecto: ProyectoConSaldo; pagoEnCamino?: boolean; soloLectura?: boolean }) {
  if (!debeSegundaMitad(proyecto)) return null
  const caja = 'p-6 md:p-8 rounded-3xl border border-[#B08D57]/40 bg-[#1E5A7A] text-[#F3E7DC] space-y-3 mx-6 md:mx-8 mt-6'

  if (pagoEnCamino) {
    return (
      <div className={caja}>
        <h3 className="text-2xl font-extrabold">Estamos confirmando tu pago</h3>
        <p className="text-base">Puede tardar unos minutos. No vuelvas a pagar. Recarga esta página para ver si ya quedó.</p>
        <p className="text-base">
          ¿No terminaste el pago, o ya pasó un rato?{' '}
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
            Escríbenos por WhatsApp
          </a>{' '}
          y lo revisamos.
        </p>
      </div>
    )
  }

  const deLaCita = firmoOfertaCita(proyecto.firma_digital)
  return (
    <div className={caja}>
      <h3 className="text-2xl font-extrabold">Te falta la segunda mitad de tu pago</h3>
      <p className="text-3xl font-extrabold">{formatoCOP(Number(proyecto.saldo_cop))}</p>
      <p className="text-base">
        {deLaCita
          ? 'IVA incluido. Tienes un mes desde tu primer pago. Al completarlo se liberan los aliados, la postulación y el acompañamiento.'
          : 'IVA incluido. Tu proyecto ya está estructurado. Al completar el pago empezamos a buscar tus convocatorias.'}
      </p>
      {soloLectura ? (
        <p className="text-base font-bold">Aquí el cliente ve el botón para pagar.</p>
      ) : (
        <div className="max-w-sm">
          <BotonPagoBold endpoint="/api/proyectos/bold/iniciar-saldo" campoId="proyectoId" id={String(proyecto.id)} texto="Pagar la segunda mitad" />
        </div>
      )}
    </div>
  )
}
