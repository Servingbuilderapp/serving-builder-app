/**
 * Cláusula del contrato sobre VER EL PROYECTO ESTRUCTURADO ANTES DE PAGAR
 * (decidido el 10 dic 2026; reemplaza la versión gratis del 7 dic).
 *
 * Los valores salen de src/lib/vistaPrevia.ts para que nunca se desacomoden.
 * Conviene que un abogado revise este texto.
 */
import { PRECIO_VISTA_PREVIA_USD, DIAS_PARA_ABONAR, DIAS_GUARDADO } from '@/lib/vistaPrevia'

export const TITULO_CLAUSULA_VISTA_PREVIA = 'Ver su proyecto estructurado antes de pagar el plan'

export const TEXTO_CLAUSULA_VISTA_PREVIA = `Si usted pide ver su proyecto estructurado antes de pagar su plan, aplican estas reglas:

  a) Qué es: por un valor único de US$${PRECIO_VISTA_PREVIA_USD} (en Colombia, su equivalente
     en pesos con la TRM del día del pago, más IVA), SERVING estructura su proyecto
     con la información y el documento que usted envía y busca las convocatorias
     que encajan con él. Usted ve su proyecto estructurado y cuántas convocatorias
     tienen un encaje de 60 % o más. El diagnóstico sigue siendo gratuito.

  b) Lo que no incluye: no se postula a ninguna convocatoria y los documentos
     completos no se entregan. Para seguir, usted elige y paga un plan.

  c) Abono al plan: si contrata la estructuración completa (para 1, 2 o 4
     convocatorias, Estratégica, Élite o VIP) o el plan de un mes que SERVING le ofrezca directamente, dentro de los ${DIAS_PARA_ABONAR} días calendario siguientes
     a que su proyecto quede estructurado, los US$${PRECIO_VISTA_PREVIA_USD} se descuentan del
     valor del plan. Pasado ese plazo, o en otros planes, no se descuentan. Este
     valor no se devuelve en dinero.

  d) Cuánto tiempo se guarda: su proyecto se guarda hasta ${DIAS_GUARDADO} días contados desde
     que queda estructurado. Si en ese tiempo contrata, sigue con su proyecto ya
     listo. Si no contrata, SERVING borra de sus archivos todo lo que usted envió,
     incluido su documento y el proyecto elaborado con él, salvo que exista un
     acuerdo verbal o escrito con usted. Solo queda un registro, sin datos
     personales, de que el caso se cerró. Su cuenta en la plataforma no se borra.`
