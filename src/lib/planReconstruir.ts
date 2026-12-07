/**
 * PLAN RECONSTRUIR — ayuda para quien vivió una crisis (un terremoto, una
 * pérdida, un incendio u otra situación parecida).
 *
 * Decidido el 7 de diciembre de 2026. Todo lo que define este plan vive aquí,
 * en un solo sitio, para que lo vean igual el cliente y el equipo.
 *
 * - Identificador en la base de datos (plan_pago): 'reconstruir'.
 * - Es avalado: la persona declara su situación, sube UNA prueba y Serving la
 *   aprueba ANTES de dejarla pagar. Mientras tanto queda en 'pendiente_aval'.
 * - No se muestra en la pantalla pública: se entrega por link.
 * - Valor: $2.000.000 + IVA, un solo pago. Duración: un mes, sin prórroga.
 * - Después de aprobar o rechazar se BORRA la prueba (son datos sensibles);
 *   solo queda el registro de la decisión.
 * - Comisión de éxito: solo 3 % (decidido el 7 dic 2026, por justicia con quien
 *   vivió una crisis). Aplica aunque el cliente llegue con código de aliado.
 */

export const PLAN_RECONSTRUIR = 'reconstruir'
export const NOMBRE_PLAN_RECONSTRUIR = 'Plan Reconstruir'
export const MONTO_RECONSTRUIR_COP = 2000000 // + IVA
export const MESES_RECONSTRUIR = 1
export const COMISION_RECONSTRUIR_PCT = 3

export const INCLUYE_RECONSTRUIR = [
  'Formulación completa de tu proyecto',
  'Un mes de búsqueda de convocatorias',
  'Una postulación por semana, con varias convocatorias',
  'Pago en un solo contado',
  'Solo para quien vivió una crisis y la puede demostrar',
]

/** Pruebas que se aceptan: basta UNA de estas. */
export const PRUEBAS_RECONSTRUIR = [
  'La constancia de inscripción en el Registro Único de Damnificados (RUD), que se pide gratis en la alcaldía.',
  'Un informe de Bomberos o de la Cruz Roja, o una constancia de la alcaldía.',
  'El reporte de la aseguradora o la denuncia, si fue un robo o un siniestro asegurado.',
  'Opcional: fotos del daño.',
]

export const DECLARACION_RECONSTRUIR =
  'Declaro que viví una crisis (como un terremoto, una pérdida o un incendio), que la información y la prueba que entrego son verdaderas, y que cuento con los recursos limitados que esa situación me dejó. Entiendo que Serving revisa esta solicitud y puede no aprobarla.'

export const ANEXO_RECONSTRUIR = `ANEXO 4 — CONDICIONES ESPECÍFICAS DEL PLAN RECONSTRUIR

Para quien contrata el Plan Reconstruir aplican las siguientes condiciones,
que reemplazan lo establecido en la Cláusula 7 (condiciones del servicio,
duración y forma de pago) y en la Cláusula 11 (comisión de éxito general)
únicamente para este plan:

1. Quién puede contratarlo: personas que vivieron una crisis, como un
   terremoto, una pérdida o un incendio, y que pueden demostrarlo con una
   prueba. El cliente declara que cumple este perfil. SERVING revisa cada
   solicitud y puede no aprobarla; mientras no sea aprobada no hay pago ni
   servicio en marcha.

2. Tratamiento de la prueba: la prueba que el cliente sube se usa solo para
   decidir esta solicitud. Una vez SERVING aprueba o rechaza, la prueba se
   borra de nuestros archivos y solo queda el registro de la decisión.

3. Alcance y duración: formulación técnica del proyecto y un (1) mes de
   búsqueda, encaje y acompañamiento para la postulación a convocatorias, con
   una (1) postulación por semana. Este plan no tiene período adicional de
   cortesía ni prórroga: al terminar el mes, el plan se cierra.

4. Valor y forma de pago: $2.000.000 COP + IVA (19 %), es decir $2.380.000
   COP en total, pagados en un solo contado, una vez aprobada la solicitud.

5. Comisión de éxito: en caso de que el proyecto sea aprobado y reciba
   desembolso, el cliente reconocerá una comisión de éxito de solo el
   ${COMISION_RECONSTRUIR_PCT} % sobre el monto efectivamente desembolsado, exigible y pagadera
   bajo las mismas condiciones de plazo de la Cláusula 11. Este porcentaje
   aplica aunque el cliente haya llegado con un código de aliado.

6. Todo lo demás del contrato (tratamiento de datos personales, alcance y
   límite de la responsabilidad, veracidad de la información) sigue igual.`
