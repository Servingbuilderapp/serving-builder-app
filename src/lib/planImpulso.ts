/**
 * PLAN IMPULSO — plan de un mes que se ofrece junto a la Estructuración
 * Estratégica y la Estructuración Élite.
 *
 * Decidido el 7 de diciembre de 2026. Todo lo que define este plan vive aquí,
 * en un solo sitio, para que lo vean igual el cliente y el equipo.
 *
 * - Identificador en la base de datos (plan_pago): 'impulso'.
 * - Valor: $6.000.000 + IVA, un solo pago. Es la mitad de la Estratégica.
 * - Duración: un mes. Sin mes de cortesía ni prórroga.
 * - Postulaciones: 1 por semana, con varias convocatorias.
 * - Es para emprendedores que empiezan de cero. Pide una prueba y Serving la aprueba ANTES del pago
 *   (dueño, 28 y 29 dic 2026), con el mismo mecanismo de los planes de $4M y $2M.
 * - Comisión de éxito: 7 % propio de este plan (decidido el 7 dic 2026), en
 *   lugar de la escala general de la Cláusula 11. Si el cliente llega con un
 *   código de aliado más bajo (Lorena, 3 %), se usa el del aliado (11 dic 2026).
 */

export const PLAN_IMPULSO = 'impulso'
export const NOMBRE_PLAN_IMPULSO = 'Plan Impulso'
export const MONTO_IMPULSO_COP = 6000000 // + IVA
export const MESES_IMPULSO = 1
export const COMISION_IMPULSO_PCT = 7

/**
 * Comisión de éxito de un plan con porcentaje propio (Impulso, Reconstruir, Emprendedor):
 * la del plan, o la del aliado si es más baja. Así, quien llega con el código de Lorena
 * paga 3 % en TODOS los planes, también en el Impulso (Gonzalo, 11 dic 2026).
 */
export function comisionConAliado(comisionDelPlan: number, porcentajeAliado?: number | null): number {
  return porcentajeAliado != null ? Math.min(comisionDelPlan, porcentajeAliado) : comisionDelPlan
}

export const DECLARACION_IMPULSO =
  'Declaro que soy un emprendedor que está empezando, que todavía no tengo empresa registrada o que la registré hace menos de 1 año, y que la información que entrego es verdadera. Entiendo que Serving revisa esta solicitud y puede no aprobarla.'

/** Quien no se ha registrado sube el RUT; si no lo tiene, basta la declaración que ya firmó (Gonzalo, 29 dic 2026). */
export const PRUEBAS_IMPULSO = [
  'Si ya registraste tu negocio: el certificado de matrícula mercantil, con menos de 1 año.',
  'Si todavía no lo registras: tu RUT.',
  'Si no lo has registrado y tampoco tienes RUT: no subas nada. Basta con la declaración que ya aceptaste.',
]

export const INCLUYE_IMPULSO = [
  'Formulación completa de tu proyecto',
  'Un mes de búsqueda de convocatorias',
  'Una postulación por semana, con varias convocatorias',
  'Encaje con los términos de referencia',
  'Pago en un solo contado',
  `Comisión de éxito del ${COMISION_IMPULSO_PCT} % solo si tu proyecto gana`,
]

/**
 * Anexo del contrato que SOLO se muestra y se firma con el Plan Impulso.
 * Reemplaza lo que dice la Cláusula 7 del contrato general (condiciones del
 * servicio, duración y forma de pago) y la Cláusula 11 (comisión de éxito)
 * únicamente para este plan. Conviene que un abogado lo revise.
 */
export const ANEXO_IMPULSO = `ANEXO 3 — CONDICIONES ESPECÍFICAS DEL PLAN IMPULSO

Para quien contrata el Plan Impulso aplican las siguientes condiciones, que
reemplazan lo establecido en la Cláusula 7 (condiciones del servicio,
duración y forma de pago) y en la Cláusula 11 (comisión de éxito general)
únicamente para este plan:

1. Quién puede contratarlo: emprendedores que están empezando, con matrícula
   mercantil de menos de un (1) año o sin matrícula todavía. El cliente declara
   que cumple este perfil. Si tiene matrícula, entrega el certificado; si no la
   tiene, entrega su RUT; y si tampoco tiene RUT, basta con su declaración. Los
   documentos se usan solo para decidir esta solicitud y después se borran. SERVING puede no aprobarla; mientras no
   sea aprobada no hay pago ni servicio en marcha.

2. Alcance: formulación técnica del proyecto y un (1) mes de búsqueda, encaje
   y acompañamiento para la postulación a convocatorias, con una (1)
   postulación por semana. Cada semana se puede postular a varias
   convocatorias que encajen con el proyecto.

3. Duración: un (1) mes contado desde el pago. Este plan no tiene período
   adicional de cortesía ni prórroga: al terminar el mes, el plan se cierra.

4. Valor y forma de pago: $6.000.000 COP + IVA (19 %), es decir $7.140.000
   COP en total, pagados en un solo contado, una vez aprobada la solicitud.

5. Comisión de éxito: en caso de que el proyecto sea aprobado y reciba
   desembolso, el cliente reconocerá una comisión de éxito del
   ${COMISION_IMPULSO_PCT} % sobre el monto efectivamente desembolsado, exigible y pagadera
   bajo las mismas condiciones de plazo de la Cláusula 11. Si el cliente llegó
   con un código de aliado de porcentaje más bajo, se aplica ese porcentaje.

6. Todo lo demás del contrato (tratamiento de datos personales, alcance y
   límite de la responsabilidad, veracidad de la información) sigue igual.`

/** Mismo anexo del Plan Impulso, con la comisión que de verdad le queda al cliente. */
export function anexoImpulsoConComision(porcentaje: number): string {
  return ANEXO_IMPULSO.replace(`${COMISION_IMPULSO_PCT} %`, `${porcentaje} %`)
}
