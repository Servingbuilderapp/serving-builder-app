/**
 * Cláusula del contrato sobre la VISTA PREVIA ANTES DE PAGAR y el borrado de lo que
 * el cliente envía si no agenda o no decide a tiempo (decidido el 7 dic 2026).
 *
 * Los plazos salen de las mismas reglas que usa el reloj (src/lib/vistaPrevia.ts):
 * 48 horas desde que termina la reunión; reunión agendada dentro de la misma semana.
 * Conviene que un abogado revise este texto.
 */
import { HORAS_PARA_DECIDIR } from '@/lib/vistaPrevia'

export const TITULO_CLAUSULA_VISTA_PREVIA = 'Vista previa antes de pagar y borrado de su información'

export const TEXTO_CLAUSULA_VISTA_PREVIA = `Si usted pide ver su proyecto estructurado antes de pagar, aplican estas reglas:

  a) Qué es: SERVING estructura su proyecto con la información y el documento
     que usted envía, lo deja listo con las convocatorias que encajan con él y
     se lo muestra en una reunión de 15 minutos, antes de que usted pague.
     Aceptar esta opción no lo obliga a comprar.

  b) Su parte: hacer el diagnóstico, enviar su documento y asistir a la reunión.

  c) Plazo para agendar: la reunión debe quedar agendada dentro de la misma
     semana en que usted dice que sí. Si lo dice un jueves o un viernes, tiene
     3 días hábiles.

  d) Plazo para decidir: la decisión se toma en la reunión. Si necesita
     pensarlo, tiene ${HORAS_PARA_DECIDIR} horas contadas desde que termina la reunión. Este plazo
     no se amplía.

  e) Borrado de su información: si no agenda a tiempo o no decide dentro de ese
     plazo, SERVING cierra su caso y borra de sus archivos todo lo que usted
     envió, incluido su documento y el proyecto elaborado con él. No lo usa ni
     lo conserva. Solo guarda un registro, sin datos personales, de que el caso
     se cerró. El borrado puede completarse hasta 24 horas después de vencido
     el plazo.

  f) Si usted paga dentro del plazo, el proyecto sigue su curso y estos plazos
     dejan de aplicar.

  g) Mientras dure la vista previa, usted ve su proyecto en la reunión. Los
     documentos completos se entregan al pagar.`
