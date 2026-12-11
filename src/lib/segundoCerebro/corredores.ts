import { createHash } from 'crypto'

/**
 * Corredores que pueden entrar al asistente en modo corredor.
 *
 * Cada corredor tiene un enlace privado: /asistente?k=CLAVE. Aqui solo se
 * guarda la huella (SHA-256) de cada clave, nunca la clave, porque este codigo
 * se puede leer en GitHub. Las claves las tiene Gonzalo y se las da a cada uno.
 *
 * Para dar de baja a un corredor: se borra su linea y se sube el cambio.
 * Para uno nuevo: se genera una clave, se pone aqui su huella y su nombre.
 *
 * NO se usa el codigo de aliado (LORENA-..., etc.) porque ese codigo tambien lo
 * conocen los clientes: lo escriben al contratar.
 */
const CORREDORES: { huella: string; nombre: string }[] = [
  { nombre: 'Alfonso', huella: '3a8385b43a144e1c33091537907a820216432d594be23f0d303636c8212624e6' },
  { nombre: 'Lorena', huella: '205cd56b3f167e610d679c0d2cfcf4c30d5b2631e530f43a1d1978b0c5d97e86' },
  { nombre: 'William', huella: 'b6ae548493a8052d5b45c08336220bad9c05267d53a1028488ecd510b4204965' },
]

/** Devuelve el nombre del corredor si la clave es valida; si no, null (= cliente). */
export function corredorDeClave(clave: unknown): string | null {
  if (typeof clave !== 'string' || clave.length < 10 || clave.length > 100) return null
  const huella = createHash('sha256').update(clave).digest('hex')
  return CORREDORES.find((c) => c.huella === huella)?.nombre ?? null
}
