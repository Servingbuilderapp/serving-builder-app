/**
 * CUPO DE POSTULACIONES POR SEMANA según la modalidad (decisión del dueño, 30 oct 2026):
 * Impulso ($6.000.000) = 1, Estratégica ($12.000.000) = 1, Élite ($17.000.000) = 3. Cualquier otra = 1.
 * Pasado el cupo, el cliente puede pedir permiso y el equipo lo aprueba.
 *
 * Es el único sitio donde vive este número: lo usan «Quiero postular» y el informe semanal.
 */
export const CUPO_SEMANAL: Record<string, number> = { esencial: 1, completo: 3, impulso: 1, reconstruir: 1 }
export const CUPO_POR_DEFECTO = 1

export function cupoSemanalDelPlan(planPago: string | null | undefined): number {
  return CUPO_SEMANAL[planPago || ''] ?? CUPO_POR_DEFECTO
}
