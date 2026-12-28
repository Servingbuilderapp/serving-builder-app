/**
 * Código de corredor que trajo a la persona. Llega en el enlace (?aliado=CODIGO), en la portada
 * o en el diagnóstico, y se recuerda en este navegador para anotar
 * en su diagnóstico quién lo trajo.
 */
const CLAVE = 'aliado_codigo'

export function recordarAliadoDelEnlace() {
  try {
    const codigo = new URLSearchParams(window.location.search).get('aliado')?.trim()
    if (codigo) window.localStorage.setItem(CLAVE, codigo.slice(0, 40))
  } catch {
    /* sin almacenamiento local: el diagnóstico queda sin corredor anotado */
  }
}

export function leerAliado(): string {
  try {
    return (
      new URLSearchParams(window.location.search).get('aliado')?.trim() || window.localStorage.getItem(CLAVE) || ''
    ).slice(0, 40)
  } catch {
    return ''
  }
}
